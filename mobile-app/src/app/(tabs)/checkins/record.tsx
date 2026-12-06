import { useCallback, useEffect, useRef, useState } from "react";
import {
  useFocusEffect,
  useLocalSearchParams,
  usePreventRemove,
  useRouter,
} from "expo-router";
import {
  Alert,
  Image,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { ReadAloudButton } from "../../../components/ReadAloudButton";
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
import { cs } from "../../../components/checkins/common";
import { Capture } from "../../../components/checkins/Capture";
import { SetupPhotoPicker } from "../../../components/checkins/SetupPhotoPicker";
import {
  ClipPlayer,
  type ClipHandle,
} from "../../../components/checkins/ClipPlayer";
import {
  listCheckIns,
  saveCheckIn,
  releaseCheckInMedia,
} from "../../../services/checkins/store";
import {
  emptySetup,
  checkInDateSummary,
  validRecordedOn,
  type CheckIn,
  type Setup,
} from "../../../services/checkins/types";
const INSTRUCTIONS =
  "Set down your phone for a stationary side view in a clear space. Keep your head and feet in frame. Use your usual walking aid. Turn normally outside the straight section, and stop whenever you want. The camera view is not checked automatically.";
export default function Record() {
  const { reference } = useLocalSearchParams<{ reference?: string }>(),
    router = useRouter();
  const [stage, setStage] = useState<1 | 2 | 3>(1),
    [editSetup, setEditSetup] = useState(!reference),
    [more, setMore] = useState(false),
    [tipsOpen, setTipsOpen] = useState(!reference),
    [nameOpen, setNameOpen] = useState(false),
    [setup, setSetup] = useState<Setup>({ ...emptySetup }),
    [base, setBase] = useState<CheckIn>(),
    [uri, setUri] = useState(""),
    [photo, setPhoto] = useState<string | null>(null),
    [duration, setDuration] = useState(0),
    [title, setTitle] = useState(""),
    [note, setNote] = useState(""),
    [recordedOn, setRecordedOn] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(!!reference),
    [leaving, setLeaving] = useState(false);
  const draftUrls = useRef<string[]>([]),
    inheritedMedia = useRef<CheckIn[]>([]),
    activeDraft = useRef({ video: "", photo: "" }),
    player = useRef<ClipHandle>(null),
    saveLock = useRef(false),
    scroll = useRef<import("react-native").ScrollViewInstance>(null),
    draftId = useRef(
      "clip-" + Date.now() + "-" + Math.random().toString(36).slice(2, 8),
    );
  useEffect(() => {
    let alive = true;
    if (reference)
      listCheckIns([reference])
        .then((rows) => {
          if (!alive) {
            releaseCheckInMedia(rows);
            return;
          }
          inheritedMedia.current.push(...rows);
          const r = rows.find((x) => x.id === reference);
          if (!r) {
            setError(
              "The reference was removed. Return and choose another recording.",
            );
            return;
          }
          setBase(r);
          setSetup({ ...r.setup });
          setPhoto(r.photoUri);
        })
        .catch(() => {
          if (alive) setError("Could not load the setup. Return and retry.");
        })
        .finally(() => {
          if (alive) setLoading(false);
        });
    return () => {
      alive = false;
    };
  }, [reference]);
  useEffect(
    () => () => {
      if (Platform.OS === "web")
        draftUrls.current.forEach((u) => URL.revokeObjectURL(u));
      releaseCheckInMedia(inheritedMedia.current);
    },
    [],
  );
  useFocusEffect(
    useCallback(
      () => () => {
        player.current?.pause();
      },
      [],
    ),
  );
  const hasDraft =
    !!uri ||
    !!activeDraft.current.photo ||
    JSON.stringify(setup) !== JSON.stringify(base?.setup ?? emptySetup) ||
    !!note ||
    !!title ||
    !!recordedOn;
  const disablePrevention = usePreventRemove(
    hasDraft && !leaving,
    ({ repeat }) => {
      if (saveLock.current) {
        setError("Saving your recording. Please wait before leaving.");
        return;
      }
      const discard = () => {
        setLeaving(true);
        repeat();
      };
      if (Platform.OS === "web") {
        if (window.confirm("Discard this unsaved check-in draft?")) discard();
      } else
        Alert.alert(
          "Discard this check-in draft?",
          "Your setup notes and recording have not been saved.",
          [
            { text: "Keep editing", style: "cancel" },
            { text: "Discard", style: "destructive", onPress: discard },
          ],
        );
    },
  );
  function go(next: 1 | 2 | 3) {
    if (saveLock.current) return;
    player.current?.pause();
    setStage(next);
    scroll.current?.scrollTo({ y: 0, animated: false });
  }
  function media(u: string, isPhoto = false, d = 0) {
    if (saveLock.current) {
      if (Platform.OS === "web") URL.revokeObjectURL(u);
      return;
    }
    const key = isPhoto ? "photo" : "video",
      old = activeDraft.current[key];
    if (Platform.OS === "web" && old) URL.revokeObjectURL(old);
    activeDraft.current[key] = u;
    draftUrls.current.push(u);
    setError("");
    if (isPhoto) setPhoto(u);
    else {
      setUri(u);
      setDuration(d);
      go(3);
    }
  }
  async function save() {
    if (!uri || !duration || saveLock.current) return;
    if (recordedOn && !validRecordedOn(recordedOn)) {
      setError("Enter a real date as YYYY-MM-DD, or leave it unknown.");
      return;
    }
    saveLock.current = true;
    setBusy(true);
    setError("");
    player.current?.pause();
    try {
      const now = new Date();
      await saveCheckIn({
        id: draftId.current,
        schemaVersion: 2,
        setupNotesConfirmed: true,
        recordedOn: recordedOn || null,
        title:
          title.trim() ||
          `${base ? "Repeat" : "Reference"} added ${now.toLocaleDateString()}`,
        createdAt: now.toISOString(),
        videoUri: uri,
        photoUri: photo,
        duration,
        start: 0,
        end: duration,
        referenceId: base?.id ?? null,
        setup,
        note: note.trim(),
        bookmark: null,
      });
      setLeaving(true);
      disablePrevention();
      router.replace("/checkins");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not save. Your draft is still here.",
      );
    } finally {
      saveLock.current = false;
      setBusy(false);
    }
  }
  return (
    <Screen>
      <ScrollView ref={scroll} contentContainerStyle={cs.content}>
        <PageIntro
          title={
            stage === 1
              ? base
                ? "Return to your setup."
                : "Set your reference."
              : stage === 2
                ? "Record or import."
                : "Keep this recording."
          }
          note={`Step ${stage} of 3 · ${["Setup", "Capture", "Review"][stage - 1]}`}
        />
        {error ? (
          <Text accessibilityRole="alert" style={cs.error}>
            {error}
          </Text>
        ) : null}
        {stage === 1 ? (
          <Card style={cs.card}>
            {base ? (
              <>
                <Text style={cs.body}>{base.title}</Text>
                <Text style={cs.small}>{checkInDateSummary(base)}</Text>
              </>
            ) : (
              <Text style={cs.small}>
                Add a placement reminder or photo so you can recreate this view.
                Other setup details are optional.
              </Text>
            )}
            {photo ? (
              <Image
                source={{ uri: photo }}
                style={cs.photo}
                resizeMode="contain"
                accessibilityLabel="Setup reference photo"
              />
            ) : null}
            {!editSetup ? (
              <>
                <Text style={cs.body}>
                  {setup.placement || "Phone placement not recorded"}
                </Text>
                <Text style={cs.small}>
                  Direction: {setup.direction || "Not recorded"} · Orientation:{" "}
                  {setup.orientation || "Not recorded"}
                </Text>
                {setup.context ? (
                  <Text style={cs.small}>{setup.context}</Text>
                ) : null}
                <TextButton
                  disabled={busy}
                  label="Edit setup"
                  onPress={() => setEditSetup(true)}
                />
              </>
            ) : (
              <>
                <Text style={cs.label}>
                  Phone placement and lens (optional)
                </Text>
                <Input
                  accessibilityLabel="Phone placement and lens"
                  placeholder="e.g. On the shelf, rear camera, 1× lens"
                  value={setup.placement}
                  onChangeText={(placement) =>
                    setSetup((s) => ({ ...s, placement }))
                  }
                  style={cs.input}
                />
                <SetupPhotoPicker
                  onPhoto={(u) => media(u, true)}
                  onError={setError}
                />
                <TextButton
                  disabled={busy}
                  label={
                    more
                      ? "Hide extra setup notes"
                      : "Direction, orientation, and context"
                  }
                  onPress={() => setMore(!more)}
                />
                {more ? (
                  <>
                    <Text style={cs.label}>Walking direction</Text>
                    <View style={cs.row}>
                      {([null, "Left to right", "Right to left"] as const).map(
                        (direction) => (
                          <Pressable
                            key={direction ?? "unknown"}
                            accessibilityRole="radio"
                            accessibilityState={{
                              checked: setup.direction === direction,
                            }}
                            aria-checked={setup.direction === direction}
                            onPress={() =>
                              setSetup((s) => ({ ...s, direction }))
                            }
                            style={[
                              cs.pill,
                              setup.direction === direction && cs.selected,
                            ]}
                          >
                            <Text>{direction ?? "Not recorded"}</Text>
                          </Pressable>
                        ),
                      )}
                    </View>
                    <Text style={cs.label}>Phone orientation</Text>
                    <View style={cs.row}>
                      {([null, "Landscape", "Portrait"] as const).map(
                        (orientation) => (
                          <Pressable
                            key={orientation ?? "unknown"}
                            accessibilityRole="radio"
                            accessibilityState={{
                              checked: setup.orientation === orientation,
                            }}
                            aria-checked={setup.orientation === orientation}
                            onPress={() =>
                              setSetup((s) => ({ ...s, orientation }))
                            }
                            style={[
                              cs.pill,
                              setup.orientation === orientation && cs.selected,
                            ]}
                          >
                            <Text>{orientation ?? "Not recorded"}</Text>
                          </Pressable>
                        ),
                      )}
                    </View>
                    <Text style={cs.label}>
                      Footwear, aid, or other context
                    </Text>
                    <Input
                      accessibilityLabel="Recording context"
                      style={cs.input}
                      value={setup.context}
                      onChangeText={(context) =>
                        setSetup((s) => ({ ...s, context }))
                      }
                    />
                  </>
                ) : null}
              </>
            )}
            {base && !base.setupNotesConfirmed ? (
              <Text style={cs.small}>
                Previously saved choices may include defaults from an earlier
                version. Review them here before confirming; you can choose Not
                recorded for anything unknown.
              </Text>
            ) : null}
            <Text style={cs.small}>
              These are your setup notes. The physical arrangement has not been
              verified.
            </Text>
            <PrimaryButton
              label={
                base
                  ? base.setupNotesConfirmed
                    ? "Use these setup notes"
                    : "Confirm these saved notes"
                  : "Continue to recording"
              }
              disabled={busy || loading || (!!reference && !base)}
              onPress={() => go(2)}
            />
            <TextButton
              disabled={busy}
              label={tipsOpen ? "Hide setup tips" : "Setup tips"}
              onPress={() => setTipsOpen(!tipsOpen)}
            />
            {tipsOpen ? (
              <>
                <Text style={cs.small}>{INSTRUCTIONS}</Text>
                <ReadAloudButton
                  text={INSTRUCTIONS}
                  label="Read setup instructions"
                />
              </>
            ) : null}
          </Card>
        ) : null}
        {stage === 2 ? (
          <Card style={cs.card}>
            <Text style={cs.small}>
              Keep your head and feet in view. Record at your usual pace; stop
              whenever you want. Framing is not checked automatically.
            </Text>
            <Capture
              showPhoto={false}
              onVideo={(u, d) => media(u, false, d)}
              onPhoto={(u) => media(u, true)}
              onError={setError}
            />
            {uri ? (
              <SecondaryButton
                disabled={busy}
                label="Keep reviewing existing clip"
                onPress={() => go(3)}
              />
            ) : null}
            <SecondaryButton
              disabled={busy}
              label="Back to setup"
              onPress={() => go(1)}
            />
          </Card>
        ) : null}
        {stage === 3 ? (
          <Card style={cs.card}>
            {uri ? (
              <ClipPlayer
                ref={player}
                key={uri}
                uri={uri}
                onDuration={(d) => {
                  if (Number.isFinite(d) && d > 0) setDuration(d);
                  else if (!duration)
                    setError(
                      "The duration is unavailable. Choose another clip.",
                    );
                }}
                onError={() => {
                  setDuration(0);
                  setError("This video cannot be played. Choose another clip.");
                }}
              />
            ) : null}
            <Text style={cs.small}>
              {duration
                ? `${Math.round(duration)} seconds · Review your original clip.`
                : "Reading video…"}
            </Text>
            <Text style={cs.label}>What I noticed (optional)</Text>
            <Input
              accessibilityLabel="How walking felt"
              editable={!busy}
              value={note}
              onChangeText={(value) => {
                if (!saveLock.current) setNote(value);
              }}
              style={cs.input}
              multiline
              maxLength={2000}
            />
            <Text style={cs.label}>
              Recorded on (optional, confirmed by you)
            </Text>
            <Input
              accessibilityLabel="Recorded on date"
              editable={!busy}
              placeholder="YYYY-MM-DD · unknown if left blank"
              value={recordedOn}
              onChangeText={(value) => {
                if (!saveLock.current) setRecordedOn(value);
              }}
              style={cs.input}
              autoCapitalize="none"
              maxLength={10}
            />
            <Text style={cs.small}>
              Adding or importing this clip does not establish when it was
              recorded.
            </Text>
            <TextButton
              disabled={busy}
              label={
                nameOpen
                  ? "Hide recording name"
                  : "Name this recording (optional)"
              }
              onPress={() => setNameOpen(!nameOpen)}
            />
            {nameOpen ? (
              <Input
                accessibilityLabel="Recording name"
                editable={!busy}
                placeholder={base ? "Repeat recording" : "Reference recording"}
                style={cs.input}
                value={title}
                onChangeText={(value) => {
                  if (!saveLock.current) setTitle(value);
                }}
                maxLength={100}
              />
            ) : null}
            <PrimaryButton
              label={
                busy ? "Saving recording…" : "Save recording on this device"
              }
              busy={busy}
              disabled={busy || !uri || !duration}
              onPress={save}
            />
            <SecondaryButton
              label="Back to recording options"
              disabled={busy}
              onPress={() => go(2)}
            />
          </Card>
        ) : null}
        <SecondaryButton
          label="Cancel recording"
          disabled={busy}
          onPress={() =>
            router.canGoBack() ? router.back() : router.replace("/checkins")
          }
        />
      </ScrollView>
    </Screen>
  );
}
