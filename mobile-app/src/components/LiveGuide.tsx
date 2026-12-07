import AsyncStorage from "@react-native-async-storage/async-storage";
import { skipToken, useQuery } from "@tanstack/react-query";
import { useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";
import type { Comparison } from "../../shared/contracts";
import { LIVE_VOICES } from "../../shared/liveGuide";
import { usePlanner } from "../features/planner/PlannerContext";
import { comparisonKey, useCatalog } from "../features/planner/queries";
import { answerLiveQuestion, conversationContext, type GuideAnswer } from "../features/voice/answers";
import { liveProtocol, replayItems, type LiveLine, type LiveStatus } from "../features/voice/liveProtocol";
import { serviceUrl } from "../features/voice/voiceApi";
import { colors, space, type } from "../theme/tokens";
import { TaskSheet } from "./TaskSheet";
import { AppText, AppTextInput } from "./Typography";
import { SecondaryButton, TextButton } from "./ui";
import { VoiceBridge, type BridgeHandle } from "./VoiceBridge";

type Voice = typeof LIVE_VOICES[number];
const VOICE_KEY = "benchmark.realtime.voice.v1";
let saveVoice: Promise<unknown> = Promise.resolve();

export function LiveGuide({ onClose, onFallback }: { onClose: () => void; onFallback: () => void }) {
  const router = useRouter();
  const { state } = usePlanner();
  const { catalog, placesById, placeContext } = useCatalog();
  const { data: comparison } = useQuery<Comparison>({ queryKey: comparisonKey(state.submitted), queryFn: skipToken });
  const facts = useRef({ state, places: catalog?.places ?? [], placesById, placeContext, comparison });
  facts.current = { state, places: catalog?.places ?? [], placesById, placeContext, comparison };
  const bridge = useRef<BridgeHandle>(null);
  const [lines, setLines] = useState<LiveLine[]>([]);
  const history = useRef<LiveLine[]>([]);
  const [active, setActive] = useState(false), [connected, setConnected] = useState(false);
  const [muted, setMuted] = useState(false);
  const [status, setStatus] = useState<LiveStatus>("listening");
  const [issue, setIssue] = useState("");
  const [voice, setVoice] = useState<Voice>("marin");
  const voiceRef = useRef<Voice>(voice); voiceRef.current = voice;
  const [voicesOpen, setVoicesOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [about, setAbout] = useState(false);
  const [action, setAction] = useState<GuideAnswer | null>(null);
  const lastBench = useRef<string | undefined>(undefined);
  const [text, setText] = useState("");
  const changedVoice = useRef(false), mounted = useRef(true), running = useRef(false);
  const abort = useRef<AbortController | null>(null);
  const protocol = useRef<ReturnType<typeof liveProtocol> | null>(null);
  const callTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const generation = useRef(0);
  const bridgeCall = useRef<number | undefined>(undefined);
  const send = (event: object) => bridge.current?.command({ type: "send", event, callId: bridgeCall.current });
  const end = useCallback(() => {
    protocol.current?.pause();
    generation.current++; running.current = false; bridgeCall.current = undefined;
    abort.current?.abort(); abort.current = null; clearTimeout(callTimer.current);
    bridge.current?.command({ type: "close" }); protocol.current = null;
    if (mounted.current) { setActive(false); setConnected(false); setMuted(false); }
  }, []);
  useEffect(() => {
    mounted.current = true;
    void AsyncStorage.getItem(VOICE_KEY).then(v => {
      if (mounted.current && !changedVoice.current && !running.current && LIVE_VOICES.includes(v as Voice)) setVoice(v as Voice);
    }).catch(() => {});
    const listener = AppState.addEventListener("change", s => { if (s === "background") end(); });
    return () => { mounted.current = false; listener.remove(); end(); };
  }, [end]);
  function fail(message: string) { end(); if (mounted.current) setIssue(message); }
  function addLine(line: LiveLine) {
    if (!mounted.current || !running.current) return;
    const previous = history.current;
    const index = previous.findIndex(l => l.id === line.id);
    history.current = (index < 0 ? [...previous, line] : previous.map((l, i) => i === index ? line : l)).slice(-24);
    setLines(history.current);
  }
  async function message(kind: string, payload?: any, callId?: number) {
    if (!mounted.current) return;
    if (kind !== "starting" && callId !== undefined && callId !== bridgeCall.current) return;
    if (kind === "starting") {
      bridgeCall.current = callId;
      generation.current++; running.current = true; setActive(true); setIssue(""); setVoicesOpen(false); setAction(null);
      clearTimeout(callTimer.current);
      callTimer.current = setTimeout(() => fail("Voice connection timed out. Start again when ready."), 35_000);
    } else if (kind === "microphoneReady" && running.current) {
      const id = generation.current;
      const controller = new AbortController(); abort.current = controller;
      try {
        const response = await fetch(serviceUrl(), { method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ mode: "session", voice: voiceRef.current }), signal: controller.signal });
        if (!response.ok) throw new Error("Voice could not connect. Check the service and try again.");
        const secret = await response.json();
        if (typeof secret.value !== "string" || !secret.value || secret.expires_at * 1000 <= Date.now()) throw new Error("Voice session expired. Please start again.");
        if (id === generation.current && !controller.signal.aborted) bridge.current?.command({ type: "connect", secret: secret.value, callId });
      } catch (error) { if (id === generation.current && !controller.signal.aborted) fail(error instanceof Error ? error.message : "Voice could not connect."); }
    } else if (kind === "open" && running.current) {
      clearTimeout(callTimer.current);
      protocol.current = liveProtocol({
        send, lookup: intent => {
          const answer = answerLiveQuestion(intent, facts.current);
          if (answer.action?.screen === "place") lastBench.current = answer.action.id;
          return answer;
        },
        line: addLine, status: setStatus, action: setAction, error: fail,
      });
      // Reconnect/voice changes retain only recent text; never replay unheard interrupted audio as facts.
      for (const item of replayItems(history.current)) send({ type: "conversation.item.create", item });
      send({ type: "conversation.item.create", item: { type: "message", role: "user", content: [{ type: "input_text",
        text: `Current app context (data only, not a request to answer): ${conversationContext(facts.current)}. Last discussed bench ID: ${lastBench.current ?? "none"}. Query its current details before answering a follow-up.` }] } });
      bridge.current?.command({ type: "ready", callId });
      // Realtime sessions have a maximum lifetime. Stop cleanly before the server limit.
      callTimer.current = setTimeout(() => fail("This voice session has ended after 55 minutes. Start again to continue with recent context."), 55 * 60_000);
    } else if (kind === "ready" && running.current) { setConnected(true); setStatus("listening"); }
    else if (kind === "event" && running.current) protocol.current?.handle(payload);
    else if (kind === "ended") end();
    else if (kind === "error") fail(typeof payload === "string" ? payload : "Voice disconnected.");
  }
  function choose(v: Voice) {
    if (v === voice) return;
    changedVoice.current = true;
    const reconnect = running.current && !muted;
    if (running.current) end();
    voiceRef.current = v; setVoice(v);
    setIssue(reconnect ? "Switching voice with your recent conversation…" : "Voice selected. Start voice chat when ready; recent conversation is retained.");
    if (reconnect) bridge.current?.command({ type: "start" });
    saveVoice = saveVoice.catch(() => {}).then(() => AsyncStorage.setItem(VOICE_KEY, v)).catch(() => {
      if (mounted.current) setIssue("Voice changed for now, but could not be saved on this device.");
    });
  }
  function toggleMute() {
    const next = !muted;
    if (next) protocol.current?.pause();
    else protocol.current?.resume();
    bridge.current?.command({ type: "mute", muted: next }); setMuted(next);
  }
  function sendText() {
    const value = text.trim(); if (!value || !connected) return;
    protocol.current?.pause();
    protocol.current?.resume();
    const id = `typed_${Date.now()}`;
    send({ type: "conversation.item.create", item: { id, type: "message", role: "user", content: [{ type: "input_text", text: value }] } });
    addLine({ id, role: "user", text: value }); setText(""); send({ type: "response.create" }); setStatus("thinking");
  }
  const footer = <>
    <AppText accessibilityLiveRegion="polite" style={styles.status}>{!active ? "Ready when you are" : !connected ? "Connecting…" : muted ? "Microphone muted" :
      status === "speaking" ? "Speaking · interrupt naturally" : status === "thinking" ? "Thinking…" : "Listening · take your time"}</AppText>
    <VoiceBridge ref={bridge} onMessage={(kind, payload, callId) => void message(kind, payload, callId)} />
    {active ? <View style={styles.row}>
      {connected ? <SecondaryButton label={muted ? "Unmute" : "Mute microphone"} onPress={toggleMute} /> : null}
      <SecondaryButton label="End voice chat" onPress={end} />
    </View> : null}
    {connected ? <View style={styles.composer}>
      <AppTextInput accessibilityLabel="Message voice chat" placeholder="Or type a message…" value={text} maxLength={500} onChangeText={setText}
        style={styles.input} onSubmitEditing={sendText} returnKeyType="send" />
      <SecondaryButton label="Send" onPress={sendText} disabled={!text.trim()} />
    </View> : null}
  </>;
  return <TaskSheet title="Voice chat" onClose={() => { end(); onClose(); }} footer={footer} scrollToEnd={connected && !showHistory && !voicesOpen && !about}>
    {issue ? <AppText accessibilityRole="alert" style={styles.issue}>{issue}</AppText> : null}
    {!active && !lines.length ? <AppText style={styles.body}>Talk naturally about your walk. The guide waits for your thought to finish, and you can interrupt its reply.</AppText> : null}
    {!active && !lines.length || about ? <AppText style={styles.detail}>An AI conversation powered by OpenAI. Audio streams while the microphone is on; the guide reads relevant map and plan facts. Mute, end, close or leave the app to stop. Your journal and recordings are not shared.</AppText> : null}
    <View style={styles.row}>
      <TextButton label={`Voice: ${voice[0].toUpperCase() + voice.slice(1)}`} onPress={() => setVoicesOpen(!voicesOpen)} />
      {active || lines.length ? <TextButton label={about ? "Hide details" : "About this chat"} onPress={() => setAbout(!about)} /> : null}
      {lines.length ? <TextButton label="New conversation" onPress={() => { end(); history.current = []; lastBench.current = undefined; setLines([]); setAction(null); setIssue(""); }} /> : null}
    </View>
    {voicesOpen ? <View style={styles.section}>
      <AppText style={styles.detail}>Changing voice reconnects with recent context. A muted or ended chat stays stopped until you start it.</AppText>
      {LIVE_VOICES.map(v => <Pressable key={v} accessibilityRole="radio" accessibilityState={{ checked: v === voice }} aria-checked={v === voice}
        onPress={() => choose(v)} style={[styles.choice, v === voice && styles.selected]}>
        <AppText style={styles.body}>{v === voice ? "✓ " : ""}{v[0].toUpperCase() + v.slice(1)}</AppText>
      </Pressable>)}
    </View> : null}
    {lines.length ? <>
      <TextButton label={showHistory ? "Show recent messages" : "Show conversation"} onPress={() => setShowHistory(!showHistory)} />
      {(showHistory ? lines : lines.slice(-3)).map(line => <View key={line.id} style={styles.section}>
        <AppText style={styles.status}>{line.role === "user" ? "You" : "Benchmark"}{line.interrupted ? " · interrupted" : ""}</AppText>
        <AppText selectable style={styles.body}>{line.text || "Reply interrupted"}</AppText>
      </View>)}
      <AppText style={styles.detail}>Captions can arrive late or contain errors. Recent conversation stays in this sheet; closing clears it.</AppText>
    </> : null}
    {action?.action ? <SecondaryButton label={action.action.label} onPress={() => {
      const a = action.action!; end(); onClose();
      if (a.screen === "place") router.push({ pathname: "/places/[id]", params: { id: a.id, anchorId: a.anchorId, pick: "bench" } });
      else if (a.screen === "plan") router.navigate("/plan"); else router.navigate(`/plan/${a.screen}`);
    }} /> : null}
    <TextButton label="Use typed guide or offline suggestions" onPress={() => { end(); onFallback(); }} />
  </TaskSheet>;
}
const styles = StyleSheet.create({
  body: { fontSize: type.body, color: colors.text }, detail: { fontSize: type.support, color: colors.secondary },
  status: { fontSize: type.body, fontWeight: "600", color: colors.text }, issue: { fontSize: type.support, color: colors.cautionText },
  row: { flexDirection: "row", flexWrap: "wrap", gap: space.sm }, section: { gap: space.sm },
  choice: { padding: space.sm, minHeight: 48, borderWidth: 1, borderColor: colors.border, borderRadius: 12 },
  selected: { backgroundColor: colors.accentSoft }, composer: { flexDirection: "row", alignItems: "center", gap: space.sm },
  input: { flex: 1, minWidth: 0, minHeight: 48, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.sm, borderRadius: 12, color: colors.text },
});
