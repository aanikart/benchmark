import { skipToken, useQuery } from "@tanstack/react-query";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import type { Comparison } from "../../shared/contracts";
import { HISTORY_TURNS, type ConversationTurn } from "../../shared/guideConversation";
import { quickQuestion } from "../../shared/walkGuide";
import { usePlanner } from "../features/planner/PlannerContext";
import { comparisonKey, useCatalog } from "../features/planner/queries";
import { answerWalkQuestion, conversationContext } from "../features/voice/answers";
import { askConversation } from "../features/voice/voiceApi";
import { colors, space, type } from "../theme/tokens";
import { LiveGuide } from "./LiveGuide";
import { TaskSheet } from "./TaskSheet";
import { AppText, AppTextInput } from "./Typography";
import { SecondaryButton, TextButton } from "./ui";

export function WalkGuide() {
  const [open, setOpen] = useState(false);
  const [fallback, setFallback] = useState(false);
  useFocusEffect(useCallback(() => () => setOpen(false), []));
  return <>
    <SecondaryButton label="Ask the walk guide" icon="mic-outline" onPress={() => { setFallback(false); setOpen(true); }} />
    {open ? fallback ? <TypedGuide onClose={() => setOpen(false)} onVoice={() => setFallback(false)} />
      : <LiveGuide onClose={() => setOpen(false)} onFallback={() => setFallback(true)} /> : null}
  </>;
}
const questions = [
  { topic: "nearest_bench", label: "Where’s the nearest bench?" },
  { topic: "compare_routes", label: "Which route fits my rests?" },
  { topic: "rest_settings", label: "What are my rest settings?" },
] as const;
function TypedGuide({ onClose, onVoice }: { onClose: () => void; onVoice: () => void }) {
  const { state } = usePlanner();
  const { placesById, catalog, placeContext } = useCatalog();
  const { data: comparison } = useQuery<Comparison>({ queryKey: comparisonKey(state.submitted), queryFn: skipToken });
  const facts = useRef({ state, places: catalog?.places ?? [], placesById, placeContext, comparison });
  facts.current = { state, places: catalog?.places ?? [], placesById, placeContext, comparison };
  const [turns, setTurns] = useState<ConversationTurn[]>([]);
  const history = useRef<ConversationTurn[]>([]);
  const [text, setText] = useState("");
  const [issue, setIssue] = useState("");
  const [busy, setBusy] = useState(false);
  const request = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  function stop() { request.current?.abort(); request.current = null; clearTimeout(timer.current); setBusy(false); }
  useEffect(() => () => { request.current?.abort(); clearTimeout(timer.current); }, []);
  function append(user: string, assistant: string) {
    history.current = [...history.current, { user, assistant }].slice(-HISTORY_TURNS); setTurns(history.current);
  }
  async function send() {
    const value = text.trim(); if (!value || request.current) return;
    const controller = new AbortController(); request.current = controller;
    const context = conversationContext(facts.current);
    setBusy(true); setIssue("");
    timer.current = setTimeout(() => {
      if (request.current === controller) { stop(); setIssue("The guide took too long. Your message is still here; try again."); }
    }, 24_000);
    try {
      const reply = await askConversation({ text: value, history: history.current, context }, controller.signal);
      if (controller.signal.aborted) return;
      if (context !== conversationContext(facts.current)) throw new Error("Your plan changed. Please ask again.");
      const answer = reply.topic === "conversation" ? reply.reply : answerWalkQuestion({ ...reply, topic: reply.topic }, facts.current).text;
      append(value, answer); setText("");
    } catch { if (!controller.signal.aborted) setIssue("The guide could not answer. Try again or choose an offline suggestion."); }
    finally { if (request.current === controller) stop(); }
  }
  return <TaskSheet title="Walk guide" onClose={() => { stop(); onClose(); }} footer={<>
    <View style={styles.composer}><AppTextInput accessibilityLabel="Message the walk guide" placeholder="Type a follow-up…" value={text}
      onChangeText={setText} editable={!busy} maxLength={500} style={styles.input} onSubmitEditing={() => void send()} returnKeyType="send" />
      <SecondaryButton label={busy ? "Thinking…" : "Send"} disabled={busy || !text.trim()} onPress={() => void send()} /></View>
    {busy ? <SecondaryButton label="Cancel reply" onPress={stop} /> : null}
  </>}>
    <AppText style={styles.detail}>Typed messages, recent dialogue and planning facts go to OpenAI. Suggestions work offline. No microphone is active here.</AppText>
    <TextButton label="Open voice chat" onPress={() => { stop(); onVoice(); }} />
    {issue ? <AppText accessibilityRole="alert" style={styles.detail}>{issue}</AppText> : null}
    {turns.map((turn, i) => <View key={i} style={{ gap: space.sm }}>
      <AppText style={styles.detail}>You: {turn.user}</AppText><AppText selectable>{turn.assistant}</AppText>
    </View>)}
    <AppText style={styles.detail}>Suggestions · also work offline</AppText>
    {questions.map(q => <SecondaryButton key={q.topic} label={q.label} onPress={() => {
      stop(); setIssue(""); append(q.label, answerWalkQuestion(quickQuestion(q.topic), facts.current).text);
    }} />)}
    {turns.length ? <TextButton label="New conversation" onPress={() => { stop(); history.current = []; setTurns([]); setText(""); setIssue(""); }} /> : null}
  </TaskSheet>;
}
const styles = StyleSheet.create({
  detail: { fontSize: type.support, color: colors.secondary }, composer: { flexDirection: "row", alignItems: "center", gap: space.sm },
  input: { flex: 1, minWidth: 0, minHeight: 48, borderWidth: 1, borderColor: colors.border, paddingHorizontal: space.sm, borderRadius: 12, color: colors.text },
});
