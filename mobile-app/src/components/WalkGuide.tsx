import { speakableDistances } from "../services/units";
import { skipToken, useQuery } from "@tanstack/react-query";
import { useFocusEffect, useRouter } from "expo-router";
import * as Speech from "expo-speech";
import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Pressable, StyleSheet, View } from "react-native";
import type { Comparison } from "../../shared/contracts";
import { quickQuestion, VOICE_SECONDS, type GuideIntent } from "../../shared/walkGuide";
import { usePlanner } from "../features/planner/PlannerContext";
import { comparisonKey, useCatalog } from "../features/planner/queries";
import { answerWalkQuestion, type GuideAnswer } from "../features/voice/answers";
import { startQuestion } from "../features/voice/capture";
import type { QuestionRecording } from "../features/voice/pcm";
import { askByVoice, checkVoice } from "../features/voice/voiceApi";
import { colors, space, type } from "../theme/tokens";
import { TaskSheet } from "./TaskSheet";
import { AppText } from "./Typography";
import { Icon, PrimaryButton, SecondaryButton } from "./ui";

export function WalkGuide() {
  const [open, setOpen] = useState(false);
  useFocusEffect(useCallback(() => () => setOpen(false), []));
  return <>
    <SecondaryButton label="Ask the walk guide" icon="mic-outline" onPress={() => setOpen(true)} />
    {open ? <GuideSheet onClose={() => setOpen(false)} /> : null}
  </>;
}

const questions = [
  { topic: "nearest_bench", label: "Where’s the nearest bench?", icon: "location-outline" },
  { topic: "compare_routes", label: "Which route fits my rests?", icon: "git-compare-outline" },
  { topic: "rest_settings", label: "What are my rest settings?", icon: "options-outline" },
] as const;

type Phase = "idle" | "connecting" | "microphone" | "recording" | "sending";

function GuideSheet({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const { state } = usePlanner();
  const { placesById, catalog, placeContext } = useCatalog();
  // Reading the guide never starts a new route search.
  const { data: comparison } = useQuery<Comparison>({ queryKey: comparisonKey(state.submitted), queryFn: skipToken });
  const facts = { state, places: catalog?.places ?? [], placesById, placeContext, comparison };
  const [answer, setAnswer] = useState<GuideAnswer | null>(null);
  const [phase, setPhase] = useState<Phase>("idle");
  const [issue, setIssue] = useState("");
  const [speaking, setSpeaking] = useState(false);
  const latest = useRef(facts);
  latest.current = facts;

  const request = useRef<AbortController | null>(null);
  const recording = useRef<QuestionRecording | null>(null);
  const permissionDialog = useRef<AbortController | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const spoken = useRef(0);
  const ownsSpeech = useRef(false);

  const stopSpeech = useCallback(() => {
    spoken.current++;
    if (ownsSpeech.current) void Speech.stop().catch(() => {});
    ownsSpeech.current = false;
    setSpeaking(false);
  }, []);
  const stopAll = useCallback(() => {
    request.current?.abort();
    request.current = null;
    permissionDialog.current = null;
    clearTimeout(timer.current);
    recording.current?.cancel();
    recording.current = null;
    stopSpeech();
    setPhase("idle");
  }, [stopSpeech]);

  useEffect(() => {
    const sub = AppState.addEventListener("change", next => {
      if (next === "background" && !permissionDialog.current) stopAll();
    });
    return () => { sub.remove(); stopAll(); };
  }, [stopAll]);

  function read(text: string) {
    stopSpeech();
    const id = spoken.current;
    ownsSpeech.current = true;
    setSpeaking(true);
    const finish = () => {
      if (id !== spoken.current) return;
      ownsSpeech.current = false;
      setSpeaking(false);
    };
    try {
      Speech.speak(speakableDistances(text), {
        useApplicationAudioSession: false,
        onDone: finish, onStopped: finish,
        onError: () => {
          if (id !== spoken.current) return;
          finish();
          setIssue("Audio playback is unavailable. Your answer is shown here.");
        },
      });
    } catch { finish(); setIssue("Read the answer below. Audio playback is unavailable."); }
  }

  function showAnswer(intent: GuideIntent, aloud: boolean) {
    const result = answerWalkQuestion(intent, latest.current);
    setAnswer(result);
    if (aloud) read(result.text);
  }
  function presentIssue(error: unknown) {
    const message = error instanceof Error ? error.message : "";
    // Only app-authored errors are useful here. Browser and provider internals can be lengthy.
    setIssue(/^(Voice |The (microphone|question) |Microphone access |Please record |Read the answer)/.test(message) ?
      message : "Voice could not connect. Check your connection or choose a question below.");
  }

  async function send() {
    const mic = recording.current;
    const controller = request.current;
    if (!mic || !controller) return;
    recording.current = null;
    clearTimeout(timer.current);
    setPhase("sending");
    timer.current = setTimeout(() => {
      if (request.current !== controller) return;
      stopAll();
      setIssue("Voice took too long. Try again or choose a question below.");
    }, 27_000);
    try {
      const audio = await mic.finish();
      if (controller.signal.aborted) return;
      const intent = await askByVoice(audio, controller.signal);
      if (!controller.signal.aborted) showAnswer(intent, true);
    } catch (error) { if (!controller.signal.aborted) presentIssue(error); }
    finally {
      mic.cancel();
      if (request.current === controller) {
        clearTimeout(timer.current);
        request.current = null;
        setPhase("idle");
      }
    }
  }

  async function begin() {
    if (request.current) return;
    stopSpeech();
    setIssue("");
    const controller = new AbortController();
    request.current = controller;
    setPhase("connecting");
    // Check the backend before asking for the microphone.
    timer.current = setTimeout(() => {
      if (request.current !== controller) return;
      stopAll();
      setIssue("Voice is unavailable. Choose a question below.");
    }, 6500);
    try {
      await checkVoice(controller.signal);
      if (controller.signal.aborted) return;
      clearTimeout(timer.current);
      setPhase("microphone");
      const mic = await startQuestion(controller.signal, visible => {
        if (request.current === controller) permissionDialog.current = visible ? controller : null;
      });
      if (controller.signal.aborted) { mic.cancel(); return; }
      recording.current = mic;
      setPhase("recording");
      timer.current = setTimeout(() => { void send(); }, VOICE_SECONDS * 1000);
    } catch (error) {
      if (request.current === controller) { stopAll(); presentIssue(error); }
    }
  }

  function follow(action: NonNullable<GuideAnswer["action"]>) {
    stopAll();
    onClose();
    if (action.screen === "place") router.push({ pathname: "/places/[id]", params: { id: action.id, anchorId: action.anchorId, pick: "bench" } });
    else if (action.screen === "plan") router.navigate("/plan");
    else router.navigate(`/plan/${action.screen}`);
  }
  function close() { stopAll(); onClose(); }

  return <TaskSheet title="Walk guide" onClose={close}>
    {issue ? <AppText accessibilityRole="alert" style={styles.issue}>{issue}</AppText> : null}
    {answer ? <View style={styles.answer}>
      <AppText accessibilityRole="header" style={styles.status}>{answer.title}</AppText>
      <AppText accessibilityLiveRegion="polite" style={styles.body}>{answer.text}</AppText>
      {answer.action ? <SecondaryButton label={answer.action.label} icon="arrow-forward-outline" onPress={() => follow(answer.action!)} /> : null}
      <SecondaryButton label={speaking ? "Stop reading" : "Read answer"} icon={speaking ? "stop-circle-outline" : "volume-medium-outline"}
        disabled={phase !== "idle"} onPress={speaking ? stopSpeech : () => read(answer.text)} />
      <SecondaryButton label="Ask another question" icon="chatbubble-outline" onPress={() => {
        stopAll(); setAnswer(null); setIssue("");
      }} />
    </View> : <>
    <View style={styles.voice}>
      <AppText accessibilityLiveRegion="polite" style={styles.status}>
        {phase === "recording" ? "Listening to your question…" : phase === "sending" ? "Looking up your question…" :
          phase === "connecting" ? "Connecting to voice…" : phase === "microphone" ? "Waiting for microphone access…" : "Ask by voice"}
      </AppText>
      <AppText style={styles.detail}>
        {phase === "recording" ? "Tap Send when you finish. Your question sends automatically at 15 seconds." :
          "Ask about a bench, a route, or your rest settings. Your question goes to OpenAI when you tap Send or reach 15 seconds."}
      </AppText>
      <PrimaryButton label={phase === "recording" ? "Send question" : "Record a question"}
        icon={phase === "recording" ? "send-outline" : "mic-outline"} busy={phase !== "recording" && phase !== "idle"}
        onPress={phase === "recording" ? send : begin} />
      {phase !== "idle" ? <SecondaryButton label="Cancel voice" onPress={stopAll} /> : null}
    </View>
    <View style={{ gap: space.sm }}>
      <AppText style={styles.status} accessibilityRole="header">Or tap a question</AppText>
      {questions.map(q => <Pressable key={q.topic} accessibilityRole="button" onPress={() => {
        stopAll(); setIssue(""); showAnswer(quickQuestion(q.topic), false);
      }} style={({ pressed }) => [styles.question, pressed && { backgroundColor: colors.accentSoft }]}>
        <Icon name={q.icon} color={colors.accentDark} />
        <AppText style={[styles.body, { flex: 1 }]}>{q.label}</AppText>
        <Icon name="chevron-forward" size={16} color={colors.accentDark} />
      </Pressable>)}
    </View>
    </>}
  </TaskSheet>;
}

const styles = StyleSheet.create({
  body: { fontSize: type.body, color: colors.text },
  detail: { fontSize: type.support, color: colors.secondary },
  status: { fontSize: type.body, fontWeight: "700", color: colors.text },
  voice: { backgroundColor: colors.accentSoft, padding: space.lg, borderRadius: 18, gap: space.sm },
  answer: { borderLeftColor: colors.accent, borderLeftWidth: 3, paddingLeft: space.md, gap: space.sm },
  issue: { color: colors.cautionText, fontSize: type.support },
  question: { minHeight: 48, flexDirection: "row", gap: space.sm, alignItems: "center", paddingVertical: space.sm, borderBottomWidth: 1, borderColor: colors.hairline },
});
