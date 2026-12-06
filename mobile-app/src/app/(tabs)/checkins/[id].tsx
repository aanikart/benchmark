import { Scrubber } from "../../../components/checkins/Scrubber";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  useFocusEffect,
  useLocalSearchParams,
  usePreventRemove,
  useRouter,
} from "expo-router";
import { Alert, Modal, Platform, ScrollView, Share, View } from "react-native";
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
  segmentBounds,
  type CheckIn,
} from "../../../services/checkins/types";
import { colors } from "../../../theme/tokens";
export default function Review() {
  const { id } = useLocalSearchParams<{ id: string }>();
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
    [discarding, setDiscarding] = useState(false);
  const media = useRef<CheckIn[]>([]),
    alive = useRef(true);
  const a = useRef<ClipHandle>(null),
    b = useRef<ClipHandle>(null);
  const reference = rows.find((r) => r.id === current?.referenceId);
  function load() {
    setLoading(true);
    setError("");
    listCheckIns()
      .then(async (meta) => {
        const c = meta.find((x) => x.id === id);
        return listCheckIns([id, ...(c?.referenceId ? [c.referenceId] : [])]);
      })
      .then((r) => {
        if (!alive.current) {
          releaseCheckInMedia(r);
          return;
        }
        media.current.push(...r);
        setRows(r);
        const c = r.find((x) => x.id === id);
        setCurrent(c);
        if (c) {
          setStart(String(c.start));
          setEnd(String(c.end));
          setAt(c.start);
        } else setError("This recording is no longer on this device.");
      })
      .catch(() => {
        if (alive.current)
          setError("Could not load the recording. Please retry.");
      })
      .finally(() => {
        if (alive.current) setLoading(false);
      });
  }
  useEffect(() => {
    alive.current = true;
    load();
    return () => {
      alive.current = false;
    };
  }, [id]);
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
    useCallback(
      () => () => {
        a.current?.pause();
        b.current?.pause();
        setPlaying(false);
      },
      [],
    ),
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
  }
  function play() {
    if (!current) return;
    if (playing) {
      pause();
      return;
    }
    seek(current.start);
    setPlaying(true);
    a.current?.play();
    b.current?.play();
  }
  async function save() {
    if (!current) return;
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
      const next = { ...current, ...segmentBounds(s, e, current.duration) };
      await updateCheckIn(next);
      setCurrent(next);
      setRows((r) => r.map((x) => (x.id === next.id ? next : x)));
      setSaved("Changes saved on this device.");
      return next;
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not save your changes.");
    } finally {
      setBusy(false);
    }
  }
  async function remove() {
    if (!current) return;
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
  const dirty =
    !!current &&
    (JSON.stringify(current) !==
      JSON.stringify(rows.find((r) => r.id === current.id)) ||
      Number(start) !== current.start ||
      Number(end) !== current.end);
  const disablePrevention = usePreventRemove(
    dirty && !discarding,
    ({ repeat }) => {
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
              <SecondaryButton label="Retry recording" onPress={load} />
              <SecondaryButton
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
      <ScrollView contentContainerStyle={cs.content}>
        <PageIntro
          title={current.title}
          note={`${new Date(current.createdAt).toLocaleDateString()} · Personal video journal`}
        />
        <Card style={cs.card}>
          <Text style={cs.body}>
            {reference
              ? "Today and your reference"
              : "Your reference recording"}
          </Text>
          <Text style={cs.small}>
            {reference
              ? comparisonMessage(current, reference)
              : current.referenceId
                ? "The original reference was removed. Choose another clip below to compare."
                : "Keep this recording to compare with a later check-in."}
          </Text>
          <Text style={cs.small}>
            Actual speed · 1×. Personal video comparison; no gait measurements.
            Segment starts are paired, not strides.
          </Text>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 16 }}>
            {reference ? (
              <View style={{ flex: 1, minWidth: 240, gap: 8 }}>
                <Text style={cs.label}>
                  Reference ·{" "}
                  {new Date(reference.createdAt).toLocaleDateString()}
                </Text>
                <ClipPlayer
                  allowPose
                  ref={b}
                  key={reference.id}
                  uri={reference.videoUri}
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
                  {reference.title} · segment {reference.start.toFixed(1)}–
                  {reference.end.toFixed(1)}s
                </Text>
              </View>
            ) : null}
            <View style={{ flex: 1, minWidth: 240, gap: 8 }}>
              <Text style={cs.label}>
                {reference ? "This check-in" : "Original clip"}
              </Text>
              <ClipPlayer
                allowPose
                ref={a}
                uri={current.videoUri}
                onEnd={() => {
                  if (playing) pause();
                }}
                onTime={(t) => {
                  setAt(t);
                  if (playing && t >= max) pause();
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
            label={
              playing
                ? "Pause comparison"
                : reference
                  ? "Play both selected segments"
                  : "Play selected segment"
            }
            onPress={play}
          />
          <Scrubber value={at} min={current.start} max={max} onChange={seek} />
          <View style={cs.row}>
            <SecondaryButton
              label="Back 0.25 seconds"
              onPress={() => seek(at - 0.25)}
            />
            <SecondaryButton
              label="Forward 0.25 seconds"
              onPress={() => seek(at + 0.25)}
            />
            <SecondaryButton
              label="Back to segment start"
              onPress={() => seek(current.start)}
            />
          </View>
          <Text style={cs.small}>
            Use either video's controls to inspect the unaltered original clip.
            Shared playback stops at the shorter segment.
          </Text>
          <TextButton
            label={
              choosing ? "Hide reference choices" : "Choose a reference clip"
            }
            onPress={() => {
              pause();
              setChoosing(!choosing);
            }}
          />
          {choosing
            ? rows
                .filter((x) => x.id !== current.id)
                .map((r) => (
                  <SecondaryButton
                    key={r.id}
                    label={`${r.title}${r.id === current.referenceId ? " · selected" : ""}`}
                    onPress={async () => {
                      try {
                        const loaded = await listCheckIns([r.id]);
                        if (!alive.current) {
                          releaseCheckInMedia(loaded);
                          return;
                        }
                        media.current.push(...loaded);
                        setRows((old) =>
                          old.map((x) =>
                            x.id === r.id
                              ? loaded.find((v) => v.id === r.id)!
                              : x,
                          ),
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
              pause();
              if (dirty && !(await save())) return;
              router.push({
                pathname: "/checkins/record",
                params: { reference: current.id },
              });
            }}
          />
        </Card>
        <Card style={cs.card}>
          <TextButton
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
                    keyboardType="decimal-pad"
                    value={start}
                    onChangeText={setStart}
                    style={cs.input}
                  />
                  <TextButton
                    label="Use current position as start"
                    onPress={() => setStart(at.toFixed(2))}
                  />
                </View>
                <View style={{ flex: 1, minWidth: 100, gap: 6 }}>
                  <Text style={cs.label}>End (seconds)</Text>
                  <Input
                    accessibilityLabel="Segment end seconds"
                    keyboardType="decimal-pad"
                    value={end}
                    onChangeText={setEnd}
                    style={cs.input}
                  />
                  <TextButton
                    label="Use current position as end"
                    onPress={() => setEnd(at.toFixed(2))}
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
        <Card style={cs.card}>
          <TextButton
            label={
              editNote
                ? "Close observation editor"
                : "Add or edit an observation"
            }
            onPress={() => setEditNote(!editNote)}
          />
          {!editNote ? (
            <Text style={cs.small}>
              {current.note || "Keep a question or a moment worth revisiting."}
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
                style={[cs.input, { minHeight: 96 }]}
                value={current.note}
                onChangeText={(note) => {
                  setCurrent((c) => (c ? { ...c, note } : c));
                  setSaved("");
                }}
                multiline
                maxLength={2000}
              />
              <SecondaryButton
                label={`Bookmark this moment (${at.toFixed(1)}s)`}
                onPress={() => {
                  setCurrent((c) => (c ? { ...c, bookmark: at } : c));
                  setSaved("Bookmark added. Save changes to keep it.");
                }}
              />
              {current.bookmark !== null ? (
                <>
                  <Text style={cs.small}>
                    Bookmarked at {current.bookmark.toFixed(1)} seconds
                  </Text>
                  <View style={cs.row}>
                    <SecondaryButton
                      label="Go to bookmark"
                      onPress={() => {
                        pause();
                        a.current?.seek(current.bookmark!);
                        setAt(current.bookmark!);
                      }}
                    />
                    <SecondaryButton
                      label="Remove bookmark"
                      onPress={() =>
                        setCurrent((c) => (c ? { ...c, bookmark: null } : c))
                      }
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
            label={dirty ? "Save changes" : "Changes saved"}
            disabled={!dirty}
            busy={busy}
            onPress={save}
          />
          <SecondaryButton
            label="Preview notes export"
            disabled={dirty}
            onPress={() => {
              pause();
              setExporting(true);
            }}
          />
        </Card>
        <Card style={cs.card}>
          <TextButton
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
                {current.setup.orientation} · {current.setup.direction}
                {"\n"}
                {current.setup.context || "No additional context"}
              </Text>
              <SecondaryButton
                label="Delete recording"
                tone="danger"
                onPress={() => {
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
          <ScrollView contentContainerStyle={cs.content}>
            <PageIntro
              title="Preview your notes"
              note="Only the text below will be exported. Videos are not included."
            />
            <Text selectable style={{ fontSize: 17, color: colors.text }}>
              {comparisonExport(current, reference)}
            </Text>
            <PrimaryButton
              label={
                Platform.OS === "web" ? "Download notes file" : "Share notes"
              }
              onPress={share}
            />
            <SecondaryButton
              label="Close export preview"
              onPress={() => setExporting(false)}
            />
          </ScrollView>
        </Screen>
      </Modal>
    </Screen>
  );
}
