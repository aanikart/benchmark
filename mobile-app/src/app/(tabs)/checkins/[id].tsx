import { LinkedWalks } from "../../../components/journal/LinkedWalks";
import { Scrubber } from "../../../components/checkins/Scrubber";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  useFocusEffect,
  useLocalSearchParams,
  usePreventRemove,
  useRouter,
} from "expo-router";
import {
  Alert,
  Modal,
  Platform,
  ScrollView,
  Share,
  View,
  useWindowDimensions,
} from "react-native";
import { Screen } from "../../../components/Glass";
import {
  AppText as Text,
  AppTextInput as Input,
} from "../../../components/Typography";
import {
  Card,
  PageIntro,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "../../../components/ui";
import {
  ClipPlayer,
  type ClipHandle,
} from "../../../components/checkins/ClipPlayer";
import { cs } from "../../../components/checkins/common";
import {
  listCheckIns,
  updateCheckIn,
  deleteCheckIn,
  releaseCheckInMedia,
} from "../../../services/checkins/store";
import {
  comparisonExport,
  comparisonMessage,
  checkInDateSummary,
  formatRecordedOn,
  setupDifferences,
  rememberedMoment,
  validRecordedOn,
  sourceTimeAtElapsed,
  segmentBounds,
  type CheckIn,
} from "../../../services/checkins/types";
import { colors } from "../../../theme/tokens";
import { useSafeAreaInsets } from "react-native-safe-area-context";
export default function Review() {
  const { id, replay, remember } = useLocalSearchParams<{
    id: string;
    replay?: string;
    remember?: string;
  }>();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const narrow = width < 700;
  const router = useRouter();
  const [rows, setRows] = useState<CheckIn[]>([]),
    [current, setCurrent] = useState<CheckIn>(),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [saved, setSaved] = useState(""),
    [exporting, setExporting] = useState(false),
    [deleting, setDeleting] = useState(false),
    [choosing, setChoosing] = useState(false),
    [at, setAt] = useState(0),
    [playing, setPlaying] = useState(false),
    [start, setStart] = useState("0"),
    [end, setEnd] = useState("0"),
    [editSegment, setEditSegment] = useState(false),
    [editNote, setEditNote] = useState(false),
    [showSetup, setShowSetup] = useState(false),
    [discarding, setDiscarding] = useState(false),
    [mode, setMode] = useState<"current" | "reference" | "both">("current"),
    [referenceAt, setReferenceAt] = useState(0),
    [originalMode, setOriginalMode] = useState(false),
    [replaceMoment, setReplaceMoment] = useState<number | null>(null),
    [differencesOpen, setDifferencesOpen] = useState(false);
  const scroll = useRef<import("react-native").ScrollViewInstance>(null),
    noteY = useRef(0),
    jumpToNote = useRef(false);
  const replayed = useRef(false),
    remembered = useRef(false),
    loadGeneration = useRef(0);
  const media = useRef<CheckIn[]>([]),
    alive = useRef(true),
    storageLock = useRef(false);
  const a = useRef<ClipHandle>(null),
    b = useRef<ClipHandle>(null);
  const reference = rows.find((r) => r.id === current?.referenceId);
  const latest = useRef({ current, rows, start, end });
  latest.current = { current, rows, start, end };
  const loadedId = useRef<string | undefined>(undefined);
  function load() {
    if (storageLock.current) return;
    const ticket = ++loadGeneration.current;
    replayed.current = false;
    if (loadedId.current !== id) {
      remembered.current = false;
      loadedId.current = id;
    }
    const snapshot = latest.current;
    const draft = snapshot.current?.id === id ? snapshot.current : undefined;
    const keepDraft =
      !!draft &&
      (JSON.stringify(draft) !==
        JSON.stringify(snapshot.rows.find((r) => r.id === id)) ||
        Number(snapshot.start) !== draft.start ||
        Number(snapshot.end) !== draft.end);
    setOriginalMode(false);
    setLoading(true);
    setError("");
    listCheckIns()
      .then(async (meta) => {
        const c = meta.find((x) => x.id === id);
        const referenceId = keepDraft ? draft?.referenceId : c?.referenceId;
        return listCheckIns([id, ...(referenceId ? [referenceId] : [])]);
      })
      .then((r) => {
        if (!alive.current || ticket !== loadGeneration.current) {
          releaseCheckInMedia(r);
          return;
        }
        const previousMedia = media.current;
        media.current = r;
        setRows(r);
        const c = r.find((x) => x.id === id);
        setCurrent(
          c && keepDraft
            ? { ...draft!, videoUri: c.videoUri, photoUri: c.photoUri }
            : c,
        );
        if (c) {
          if (!keepDraft) {
            setStart(String(c.start));
            setEnd(String(c.end));
          }
          setAt(keepDraft ? draft!.start : c.start);
        } else setError("This recording is no longer on this device.");
        // Replacement players commit before releasing the former hydrated URLs.
        setTimeout(() => releaseCheckInMedia(previousMedia), 100);
      })
      .catch(() => {
        if (alive.current && ticket === loadGeneration.current)
          setError("Could not load the recording. Please retry.");
      })
      .finally(() => {
        if (alive.current && ticket === loadGeneration.current)
          setLoading(false);
      });
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      loadGeneration.current++;
    };
  }, []);
  function pause() {
    a.current?.pause();
    b.current?.pause();
    setPlaying(false);
  }
  useEffect(
    () => () => {
      a.current?.pause();
      b.current?.pause();
      releaseCheckInMedia(media.current);
    },
    [],
  );
  useFocusEffect(
    useCallback(() => {
      load();
      return () => {
        loadGeneration.current++;
        a.current?.pause();
        b.current?.pause();
        setPlaying(false);
      };
    }, [id]),
  );
  function seek(t: number) {
    if (!current) return;
    pause();
    const max = reference
      ? Math.min(current.end, current.start + reference.end - reference.start)
      : current.end;
    const x = Math.max(current.start, Math.min(max, t));
    a.current?.seek(x);
    if (reference) b.current?.seek(reference.start + x - current.start);
    setAt(x);
    setOriginalMode(false);
  }
  function step(delta: number) {
    if (!current) return;
    if (originalMode) {
      pause();
      const t = Math.max(0, Math.min(current.duration, at + delta));
      a.current?.seek(t);
      setAt(t);
    } else seek(at + delta);
  }
  function play() {
    if (!current) return;
    if (playing) {
      pause();
      return;
    }
    if (originalMode) {
      setPlaying(true);
      a.current?.play();
      return;
    }
    seek(current.start);
    setPlaying(true);
    a.current?.play();
    b.current?.play();
  }
  async function save() {
    if (!current || storageLock.current) return;
    storageLock.current = true;
    pause();
    setBusy(true);
    setError("");
    try {
      const s = Number(start),
        e = Number(end);
      if (
        !Number.isFinite(s) ||
        !Number.isFinite(e) ||
        s < 0 ||
        e > current.duration ||
        e <= s
      )
        throw new Error(
          "Choose a start and end within the clip, with end after start.",
        );
      if (current.recordedOn && !validRecordedOn(current.recordedOn))
        throw new Error(
          "Enter a real recorded-on date as YYYY-MM-DD, or leave it unknown.",
        );
      const next = {
        ...current,
        schemaVersion: 2 as const,
        ...segmentBounds(s, e, current.duration),
      };
      await updateCheckIn(next);
      setCurrent(next);
      setRows((r) => r.map((x) => (x.id === next.id ? next : x)));
      setSaved("Changes saved on this device.");
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your changes.");
    } finally {
      storageLock.current = false;
      setBusy(false);
    }
  }
  async function remove() {
    if (!current || storageLock.current) return;
    storageLock.current = true;
    pause();
    setBusy(true);
    try {
      await deleteCheckIn(current.id);
      setDiscarding(true);
      disablePrevention();
      router.replace("/checkins");
    } catch {
      setError("Could not remove this recording. Please retry.");
    } finally {
      storageLock.current = false;
      setBusy(false);
    }
  }
  async function share() {
    if (!current) return;
    const text = comparisonExport(current, reference);
    try {
      if (Platform.OS === "web") {
        const url = URL.createObjectURL(
          new Blob([text], { type: "text/plain;charset=utf-8" }),
        );
        const link = document.createElement("a");
        link.href = url;
        link.download = "benchmark-comparison-notes.txt";
        link.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else
        await Share.share({
          message: text,
          title: "Benchmark personal observations",
        });
    } catch {
      setError("Could not export these notes. Try again.");
    }
  }
  function replayMoment() {
    if (!current) return;
    const moment = rememberedMoment(current);
    if (!moment) {
      setError("This remembered moment is unavailable.");
      return;
    }
    pause();
    setMode("current");
    setOriginalMode(true);
    a.current?.seek(moment.time);
    setAt(moment.time);
    setPlaying(true);
    a.current?.play();
  }
  function openObservation() {
    setEditNote(true);
    jumpToNote.current = true;
    requestAnimationFrame(() => {
      if (noteY.current > 0) {
        scroll.current?.scrollTo({ y: noteY.current, animated: true });
        jumpToNote.current = false;
      }
    });
  }
  function rememberMoment(time: number) {
    if (
      storageLock.current ||
      !current ||
      !Number.isFinite(time) ||
      time < 0 ||
      time > current.duration
    )
      return;
    pause();
    if (current.bookmark !== null && Math.abs(current.bookmark - time) > 0.05) {
      setReplaceMoment(time);
      return;
    }
    setCurrent((c) => (c ? { ...c, bookmark: time } : c));
    openObservation();
  }
  useEffect(() => {
    if (current && remember !== undefined && !remembered.current) {
      remembered.current = true;
      rememberMoment(Number(remember));
    }
  }, [current?.id, remember]);
  const dirty =
    !!current &&
    (JSON.stringify(current) !==
      JSON.stringify(rows.find((r) => r.id === current.id)) ||
      Number(start) !== current.start ||
      Number(end) !== current.end);
  const disablePrevention = usePreventRemove(
    (dirty || busy) && !discarding,
    ({ repeat }) => {
      if (storageLock.current) {
        setError("Finishing your storage change. Please wait before leaving.");
        return;
      }
      const discard = () => {
        setDiscarding(true);
        repeat();
      };
      if (Platform.OS === "web") {
        if (
          window.confirm(
            "Leave without saving your changes? Your last saved recording will remain.",
          )
        )
          discard();
      } else
        Alert.alert(
          "Leave without saving?",
          "Your last saved recording will remain.",
          [
            { text: "Keep editing", style: "cancel" },
            { text: "Discard changes", style: "destructive", onPress: discard },
          ],
        );
    },
  );
  if (loading || !current)
    return (
      <Screen>
        <ScrollView contentContainerStyle={cs.content}>
          <Text style={cs.body}>
            {loading ? "Loading your recording…" : error}
          </Text>
          {!loading ? (
            <>
              <SecondaryButton
                disabled={busy}
                label="Retry recording"
                onPress={load}
              />
              <SecondaryButton
                disabled={busy}
                label="Back to check-ins"
                onPress={() => router.replace("/checkins")}
              />
            </>
          ) : null}
        </ScrollView>
      </Screen>
    );
  const max = reference
    ? Math.min(current.end, current.start + reference.end - reference.start)
    : current.end;

  return (
    <Screen>
      <ScrollView ref={scroll} contentContainerStyle={cs.content}>
        <PageIntro title={current.title} note={checkInDateSummary(current)} />
        <Card style={cs.card}>
          <Text style={cs.body}>
            {reference
              ? "This check-in and your reference"
              : current.referenceId
                ? "This check-in"
                : "Your reference recording"}
          </Text>
          <Text style={cs.small}>
            Actual speed · 1× · Personal video comparison
          </Text>
          {reference && narrow ? (
            <View style={cs.row}>
              {(
                [
                  ["current", "This check-in"],
                  ["reference", "Reference"],
                  ["both", "Show both"],
                ] as const
              ).map(([value, label]) => (
                <SecondaryButton
                  disabled={busy}
                  key={value}
                  label={`${label}${mode === value ? " · selected" : ""}`}
                  onPress={() => {
                    if (storageLock.current) return;
                    pause();
                    const elapsed =
                      mode === "reference"
                        ? referenceAt - reference.start
                        : at - current.start;
                    seek(
                      sourceTimeAtElapsed(
                        current,
                        elapsed,
                        max - current.start,
                      ),
                    );
                    setMode(value);
                  }}
                />
              ))}
            </View>
          ) : null}
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
            {reference ? (
              <View
                style={{
                  flex: 1,
                  minWidth: narrow ? 0 : 240,
                  gap: 8,
                  display: narrow && mode === "current" ? "none" : "flex",
                }}
              >
                <Text style={cs.label}>
                  Reference · {formatRecordedOn(reference)} (recorded)
                </Text>
                <ClipPlayer
                  ref={b}
                  key={reference.id}
                  uri={reference.videoUri}
                  onDuration={() => b.current?.seek(reference.start)}
                  onTime={setReferenceAt}
                  onEnd={() => {
                    if (playing) pause();
                  }}
                  onError={() =>
                    setError(
                      "The reference clip cannot be played. Try another comparison.",
                    )
                  }
                />
                <Text style={cs.small}>
                  Position {referenceAt.toFixed(1)}s · {reference.title} ·
                  segment {reference.start.toFixed(1)}–
                  {reference.end.toFixed(1)}s
                </Text>
                {!narrow || mode === "both" ? (
                  <TextButton
                    disabled={busy}
                    label="Remember this moment in reference"
                    onPress={() => {
                      if (storageLock.current) return;
                      pause();
                      router.push({
                        pathname: "/checkins/[id]",
                        params: {
                          id: reference.id,
                          remember: String(referenceAt),
                        },
                      });
                    }}
                  />
                ) : null}
              </View>
            ) : null}
            <View
              style={{
                flex: 1,
                minWidth: narrow ? 0 : 240,
                gap: 8,
                display:
                  narrow && reference && mode === "reference" ? "none" : "flex",
              }}
            >
              <Text style={cs.label}>
                {reference ? "This check-in" : "Original clip"}
              </Text>
              <ClipPlayer
                ref={a}
                uri={current.videoUri}
                onDuration={() => {
                  if (replay === "moment" && !replayed.current) {
                    replayed.current = true;
                    replayMoment();
                  } else if (!replayed.current) {
                    replayed.current = true;
                    a.current?.seek(current.start);
                  }
                }}
                onEnd={() => {
                  if (playing) pause();
                }}
                onTime={(t) => {
                  setAt(t);
                  if (playing && !originalMode && t >= max) pause();
                }}
                onError={() =>
                  setError(
                    "This clip cannot be played. It may have been removed or use an unsupported format.",
                  )
                }
              />
              <Text style={cs.small}>
                Position {at.toFixed(1)}s · selected {current.start.toFixed(1)}–
                {current.end.toFixed(1)}s
              </Text>
            </View>
          </View>
          <PrimaryButton
            disabled={busy}
            label={
              playing
                ? originalMode
                  ? "Pause original playback"
                  : "Pause comparison"
                : originalMode
                  ? "Play original clip from this moment"
                  : reference
                    ? "Play both selected segments"
                    : "Play selected segment"
            }
            onPress={play}
          />
          {originalMode ? (
            <>
              <Text style={cs.small}>
                Original playback · {at.toFixed(1)}s. The remembered moment is
                kept at its source timestamp, even outside the selected section.
              </Text>
              <Scrubber
                value={at}
                min={0}
                max={current.duration}
                onChange={(t) => {
                  pause();
                  a.current?.seek(t);
                  setAt(t);
                }}
              />
              <SecondaryButton
                disabled={busy}
                label="Return to selected segments"
                onPress={() => seek(current.start)}
              />
            </>
          ) : (
            <Scrubber
              value={at}
              min={current.start}
              max={max}
              onChange={seek}
            />
          )}
          {dirty && current.bookmark !== null ? (
            <Text accessibilityLiveRegion="polite" style={cs.small}>
              Unsaved moment in {current.title} at {current.bookmark.toFixed(1)}
              s. Save changes below to keep it.
            </Text>
          ) : null}
          <SecondaryButton
            disabled={busy}
            label={`Remember this moment · ${narrow && mode === "reference" && reference ? "Reference" : "This check-in"}`}
            onPress={() => {
              if (storageLock.current) return;
              pause();
              if (narrow && mode === "reference" && reference) {
                router.push({
                  pathname: "/checkins/[id]",
                  params: { id: reference.id, remember: String(referenceAt) },
                });
              } else rememberMoment(at);
            }}
          />
          {replaceMoment !== null ? (
            <Card style={cs.card}>
              <Text style={cs.small}>
                Replace this recording's remembered moment at{" "}
                {current.bookmark?.toFixed(1)}s with {replaceMoment.toFixed(1)}
                s? Your observation stays attached to this recording.
              </Text>
              <SecondaryButton
                disabled={busy}
                label="Keep existing moment"
                onPress={() => setReplaceMoment(null)}
              />
              <SecondaryButton
                disabled={busy}
                label="Replace remembered moment"
                onPress={() => {
                  if (storageLock.current) return;
                  setCurrent((c) =>
                    c ? { ...c, bookmark: replaceMoment } : c,
                  );
                  setReplaceMoment(null);
                  setEditNote(true);
                }}
              />
            </Card>
          ) : null}
          <View style={cs.row}>
            <SecondaryButton
              disabled={busy}
              label="Back 0.25 seconds"
              onPress={() => step(-0.25)}
            />
            <SecondaryButton
              disabled={busy}
              label="Forward 0.25 seconds"
              onPress={() => step(0.25)}
            />
            <SecondaryButton
              disabled={busy}
              label="Back to segment start"
              onPress={() => seek(current.start)}
            />
          </View>
          <Text style={cs.small}>
            Use either video's controls to inspect the unaltered original clip.
            Shared playback stops at the shorter segment.
          </Text>
          {reference ? (
            <>
              <TextButton
                disabled={busy}
                label={
                  differencesOpen
                    ? "Hide recorded setup differences"
                    : "Recorded setup differences"
                }
                onPress={() => setDifferencesOpen(!differencesOpen)}
              />
              {differencesOpen ? (
                <>
                  <Text style={cs.small}>
                    {comparisonMessage(current, reference)}
                  </Text>
                  {setupDifferences(current, reference).map((f) => (
                    <View key={f.key} style={{ gap: 4 }}>
                      <Text style={cs.label}>
                        {f.label} ·{" "}
                        {f.status === "unknown"
                          ? "Not fully recorded"
                          : f.status === "unconfirmed"
                            ? "Previously saved; confirm before reuse"
                            : f.status === "same"
                              ? "Same recorded value"
                              : "Different recorded values"}
                      </Text>
                      <Text style={cs.small}>
                        This check-in: {f.current}
                        {"\n"}Reference: {f.reference}
                      </Text>
                    </View>
                  ))}
                  <Text style={cs.small}>
                    Text notes are compared literally. Matching fields do not
                    verify camera geometry.
                  </Text>
                </>
              ) : null}
            </>
          ) : (
            <Text style={cs.small}>
              {current.referenceId
                ? "The original reference was removed. Choose another clip below to compare."
                : "Keep this recording to compare with a later check-in."}
            </Text>
          )}
          <Text style={cs.small}>
            Segment starts are paired, not strides. No gait measurements are
            calculated.
          </Text>
          <TextButton
            disabled={busy}
            label={
              choosing ? "Hide reference choices" : "Choose a reference clip"
            }
            onPress={() => {
              if (storageLock.current) return;
              pause();
              setChoosing(!choosing);
            }}
          />
          {choosing
            ? rows
                .filter((x) => x.id !== current.id)
                .map((r) => (
                  <SecondaryButton
                    disabled={busy}
                    key={r.id}
                    label={`${r.title}${r.id === current.referenceId ? " · selected" : ""}`}
                    onPress={async () => {
                      if (storageLock.current) return;
                      try {
                        const loaded = await listCheckIns([r.id]);
                        if (!alive.current || storageLock.current) {
                          releaseCheckInMedia(loaded);
                          return;
                        }
                        const selected = loaded.find((v) => v.id === r.id);
                        if (!selected) {
                          releaseCheckInMedia(loaded);
                          setError(
                            "That reference was removed. Choose another recording.",
                          );
                          return;
                        }
                        media.current.push(...loaded);
                        setRows((old) =>
                          old.map((x) => (x.id === r.id ? selected : x)),
                        );
                        setCurrent((c) =>
                          c ? { ...c, referenceId: r.id } : c,
                        );
                        setChoosing(false);
                        setSaved("Reference changed. Save changes to keep it.");
                      } catch {
                        setError(
                          "Could not load that reference. Please retry.",
                        );
                      }
                    }}
                  />
                ))
            : null}
          {choosing && rows.length < 2 ? (
            <Text style={cs.small}>
              Record or import a second clip to compare.
            </Text>
          ) : null}
          <SecondaryButton
            label={dirty ? "Save and repeat this setup" : "Repeat this setup"}
            disabled={busy}
            onPress={async () => {
              if (storageLock.current) return;
              pause();
              if (dirty && !(await save())) return;
              router.push({
                pathname: "/checkins/record",
                params: { reference: current.id },
              });
            }}
          />
        </Card>
        <LinkedWalks checkInId={current.id} />
        <Card style={cs.card}>
          <TextButton
            disabled={busy}
            label={
              editSegment ? "Close segment editor" : "Edit selected segment"
            }
            onPress={() => setEditSegment(!editSegment)}
          />
          <Text style={cs.small}>
            Selected {current.start.toFixed(1)}–{current.end.toFixed(1)}s of{" "}
            {current.duration.toFixed(1)}s
          </Text>
          {editSegment ? (
            <>
              <Text style={cs.small}>
                Exclude starts, turns, stops, or hidden feet. Selection is
                manual; no model has verified this segment.
              </Text>
              <View style={cs.row}>
                <View style={{ flex: 1, minWidth: 100, gap: 6 }}>
                  <Text style={cs.label}>Start (seconds)</Text>
                  <Input
                    accessibilityLabel="Segment start seconds"
                    editable={!busy}
                    keyboardType="decimal-pad"
                    value={start}
                    onChangeText={(value) => {
                      if (!storageLock.current) setStart(value);
                    }}
                    style={cs.input}
                  />
                  <TextButton
                    disabled={busy}
                    label="Use current position as start"
                    onPress={() => {
                      if (!storageLock.current) setStart(at.toFixed(2));
                    }}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 100, gap: 6 }}>
                  <Text style={cs.label}>End (seconds)</Text>
                  <Input
                    accessibilityLabel="Segment end seconds"
                    editable={!busy}
                    keyboardType="decimal-pad"
                    value={end}
                    onChangeText={(value) => {
                      if (!storageLock.current) setEnd(value);
                    }}
                    style={cs.input}
                  />
                  <TextButton
                    disabled={busy}
                    label="Use current position as end"
                    onPress={() => {
                      if (!storageLock.current) setEnd(at.toFixed(2));
                    }}
                  />
                </View>
              </View>
              <Text style={cs.small}>
                Clip length: {current.duration.toFixed(1)} seconds. Save changes
                before playing the new selection.
              </Text>
            </>
          ) : null}
        </Card>
        <View
          onLayout={(e) => {
            noteY.current = e.nativeEvent.layout.y;
            if (jumpToNote.current) {
              scroll.current?.scrollTo({ y: noteY.current, animated: true });
              jumpToNote.current = false;
            }
          }}
        >
          <Card style={cs.card}>
            <TextButton
              disabled={busy}
              label={
                editNote
                  ? "Close observation editor"
                  : "Add or edit an observation"
              }
              onPress={() => setEditNote(!editNote)}
            />
            {!editNote ? (
              <Text style={cs.small}>
                {current.note ||
                  "Keep a question or a moment worth revisiting."}
                {current.bookmark !== null
                  ? ` · Bookmark ${current.bookmark.toFixed(1)}s`
                  : ""}
              </Text>
            ) : null}
            {editNote ? (
              <>
                <Text style={cs.label}>What I noticed or want to ask</Text>
                <Input
                  accessibilityLabel="Personal observation"
                  editable={!busy}
                  style={[cs.input, { minHeight: 96 }]}
                  value={current.note}
                  onChangeText={(note) => {
                    if (storageLock.current) return;
                    setCurrent((c) => (c ? { ...c, note } : c));
                    setSaved("");
                  }}
                  multiline
                  maxLength={2000}
                />
                <Text style={cs.small}>
                  Observation belongs to: {current.title}
                  {current.bookmark !== null
                    ? ` · source time ${current.bookmark.toFixed(1)}s`
                    : ""}
                </Text>
                {current.bookmark !== null ? (
                  <>
                    <Text style={cs.small}>
                      Bookmarked at {current.bookmark.toFixed(1)} seconds
                    </Text>
                    <View style={cs.row}>
                      <SecondaryButton
                        disabled={busy}
                        label="Replay moment"
                        onPress={replayMoment}
                      />
                      <SecondaryButton
                        disabled={busy}
                        label="Remove bookmark"
                        onPress={() => {
                          if (!storageLock.current)
                            setCurrent((c) =>
                              c ? { ...c, bookmark: null } : c,
                            );
                        }}
                      />
                    </View>
                  </>
                ) : null}
                <Text style={cs.small}>
                  Your observation is personal context, not a measurement or
                  diagnosis.
                </Text>
              </>
            ) : null}
            {dirty ? (
              <Text accessibilityLiveRegion="polite" style={cs.small}>
                Unsaved changes. Save before leaving this page.
              </Text>
            ) : null}
            {error ? (
              <Text accessibilityRole="alert" style={cs.error}>
                {error}
              </Text>
            ) : null}
            {saved && !dirty ? (
              <Text accessibilityLiveRegion="polite" style={cs.small}>
                {saved}
              </Text>
            ) : null}
            <PrimaryButton
              label={
                busy
                  ? deleting
                    ? "Removing recording…"
                    : "Saving changes…"
                  : dirty
                    ? "Save changes"
                    : "Changes saved"
              }
              disabled={busy || !dirty}
              busy={busy}
              onPress={save}
            />
            <SecondaryButton
              label="Preview notes export"
              disabled={busy || dirty}
              onPress={() => {
                if (storageLock.current) return;
                pause();
                setExporting(true);
              }}
            />
          </Card>
        </View>
        <Card style={cs.card}>
          <TextButton
            disabled={busy}
            label={
              showSetup ? "Hide recording setup" : "Recording setup and storage"
            }
            onPress={() => setShowSetup(!showSetup)}
          />
          {showSetup ? (
            <>
              <Text style={cs.small}>
                {current.setup.placement || "Phone placement not noted"}
                {"\n"}
                {current.setup.orientation || "Orientation not recorded"} ·{" "}
                {current.setup.direction || "Direction not recorded"}
                {"\n"}
                {current.setup.context || "No additional context"}
              </Text>
              {!current.setupNotesConfirmed ? (
                <>
                  <Text style={cs.small}>
                    These previously saved values may include earlier defaults.
                    Confirm only after reviewing your original recording and
                    notes.
                  </Text>
                  <SecondaryButton
                    disabled={busy}
                    label="Confirm these setup notes"
                    onPress={() => {
                      if (!storageLock.current)
                        setCurrent((c) =>
                          c ? { ...c, setupNotesConfirmed: true } : c,
                        );
                    }}
                  />
                </>
              ) : null}
              <Text style={cs.label}>
                Recorded on (confirmed by you; optional)
              </Text>
              <Input
                accessibilityLabel="Recorded on date"
                editable={!busy}
                placeholder="YYYY-MM-DD or unknown"
                style={cs.input}
                value={current.recordedOn || ""}
                onChangeText={(recordedOn) => {
                  if (!storageLock.current)
                    setCurrent((c) =>
                      c ? { ...c, recordedOn: recordedOn || null } : c,
                    );
                }}
                maxLength={10}
              />
              <SecondaryButton
                disabled={busy}
                label="Delete recording"
                tone="danger"
                onPress={() => {
                  if (storageLock.current) return;
                  pause();
                  setDeleting(true);
                }}
              />
              {deleting ? (
                <>
                  <Text style={cs.error}>
                    Delete this video, setup photo, and its notes from this
                    device? Other recordings remain; comparisons using this
                    reference will need a new reference.
                  </Text>
                  <SecondaryButton
                    disabled={busy}
                    label="Keep recording"
                    onPress={() => setDeleting(false)}
                  />
                  <SecondaryButton
                    label="Permanently delete recording"
                    tone="danger"
                    disabled={busy}
                    onPress={remove}
                  />
                </>
              ) : null}
            </>
          ) : null}
        </Card>
      </ScrollView>
      <Modal
        visible={exporting}
        animationType="slide"
        onRequestClose={() => setExporting(false)}
      >
        <Screen tabs={false}>
          <View
            style={{
              paddingHorizontal: 20,
              paddingTop: Math.max(12, insets.top + 8),
              paddingBottom: 12,
              maxWidth: 920,
              width: "100%",
              alignSelf: "center",
            }}
          >
            <SecondaryButton
              label="Close export preview"
              onPress={() => setExporting(false)}
            />
          </View>
          <ScrollView contentContainerStyle={cs.content}>
            <PageIntro
              title="Preview your notes"
              note="Only the text below will be exported. Videos are not included."
            />
            <Text selectable style={{ fontSize: 17, color: colors.text }}>
              {comparisonExport(current, reference)}
            </Text>
            <PrimaryButton
              disabled={busy}
              label={
                Platform.OS === "web" ? "Download notes file" : "Share notes"
              }
              onPress={share}
            />
          </ScrollView>
        </Screen>
      </Modal>
    </Screen>
  );
}
