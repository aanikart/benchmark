import { useCallback, useEffect, useRef, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Image, Platform, Pressable, ScrollView, View } from "react-native";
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
} from "../../../components/ui";
import { cs } from "../../../components/checkins/common";
import { Capture } from "../../../components/checkins/Capture";
import { ClipPlayer } from "../../../components/checkins/ClipPlayer";
import {
  listCheckIns,
  saveCheckIn,
  releaseCheckInMedia,
} from "../../../services/checkins/store";
import {
  emptySetup,
  type CheckIn,
  type Setup,
} from "../../../services/checkins/types";
export default function Record() {
  const { reference } = useLocalSearchParams<{ reference?: string }>();
  const router = useRouter();
  const [setup, setSetup] = useState<Setup>({ ...emptySetup }),
    [base, setBase] = useState<CheckIn>(),
    [uri, setUri] = useState(""),
    [photo, setPhoto] = useState<string | null>(null),
    [duration, setDuration] = useState(0),
    [title, setTitle] = useState(""),
    [note, setNote] = useState(""),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [loading, setLoading] = useState(!!reference);
  const draftUrls = useRef<string[]>([]),
    inheritedMedia = useRef<CheckIn[]>([]),
    activeDraft = useRef({ video: "", photo: "" });
  const player =
    useRef<import("../../../components/checkins/ClipPlayer").ClipHandle>(null);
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
          if (alive)
            setError("Could not load the reference setup. Return and retry.");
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
  useFocusEffect(useCallback(() => () => player.current?.pause(), []));
  function media(u: string, isPhoto = false, recordedDuration = 0) {
    const key = isPhoto ? "photo" : "video";
    const old = activeDraft.current[key];
    if (Platform.OS === "web" && old) URL.revokeObjectURL(old);
    activeDraft.current[key] = u;
    draftUrls.current.push(u);
    setError("");
    if (isPhoto) setPhoto(u);
    else {
      setUri(u);
      setDuration(recordedDuration);
    }
  }
  async function save() {
    if (!uri || !duration || busy) return;
    player.current?.pause();
    setBusy(true);
    setError("");
    try {
      const now = new Date();
      await saveCheckIn({
        id:
          "clip-" +
          now.getTime() +
          "-" +
          Math.random().toString(36).slice(2, 8),
        title:
          title.trim() ||
          `${base ? "Repeat" : "Reference"} · ${now.toLocaleDateString()}`,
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
      router.replace("/checkins");
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not save. Your draft is still here.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Screen>
      <ScrollView contentContainerStyle={cs.content}>
        <PageIntro
          title={base ? "Recreate your reference." : "Set your reference."}
          note="A short, clear view of your usual walking is enough to begin a video journal."
        />
        <Card style={cs.card}>
          <Text style={cs.body}>1. Set down your phone</Text>
          <Text style={cs.small}>
            Use a stationary side view in a clear space. Keep your head and feet
            in frame. Use your usual walking aid, turn normally outside the
            straight section, and stop whenever you want.
          </Text>
          {base ? (
            <Text style={cs.small}>
              Reference: {base.title}. Match the placement and direction below
              where possible. These notes do not verify camera geometry.
            </Text>
          ) : null}
          {photo ? (
            <Image
              source={{ uri: photo }}
              style={cs.photo}
              accessibilityLabel="Saved setup reference"
              resizeMode="contain"
            />
          ) : null}
          <Text style={cs.label}>Phone placement and lens</Text>
          <Input
            accessibilityLabel="Phone placement and lens"
            placeholder="e.g. Rear camera, 1× lens, on the shelf by the window"
            value={setup.placement}
            onChangeText={(placement) => setSetup((s) => ({ ...s, placement }))}
            style={cs.input}
          />
          <Text style={cs.label}>Walking direction in the video</Text>
          <View style={cs.row}>
            {(["Left to right", "Right to left"] as const).map((direction) => (
              <Pressable
                key={direction}
                accessibilityRole="radio"
                accessibilityState={{ checked: setup.direction === direction }}
                onPress={() => setSetup((s) => ({ ...s, direction }))}
                style={[cs.pill, setup.direction === direction && cs.selected]}
              >
                <Text>{direction}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={cs.label}>Phone orientation</Text>
          <View style={cs.row}>
            {(["Landscape", "Portrait"] as const).map((orientation) => (
              <Pressable
                key={orientation}
                accessibilityRole="radio"
                accessibilityState={{
                  checked: setup.orientation === orientation,
                }}
                onPress={() => setSetup((s) => ({ ...s, orientation }))}
                style={[
                  cs.pill,
                  setup.orientation === orientation && cs.selected,
                ]}
              >
                <Text>{orientation}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={cs.label}>
            Footwear, walking aid, or other context (optional)
          </Text>
          <Input
            accessibilityLabel="Recording context"
            style={cs.input}
            value={setup.context}
            onChangeText={(context) => setSetup((s) => ({ ...s, context }))}
          />
        </Card>
        <Card style={cs.card}>
          <Text style={cs.body}>2. Record or import</Text>
          <Text style={cs.small}>
            Preview your framing before walking. Capture several comfortable
            straight passes. Nothing is uploaded. You can also choose a setup
            photo to help next time.
          </Text>
          <Capture
            onVideo={(u, d) => media(u, false, d)}
            onPhoto={(u) => media(u, true)}
            onError={setError}
          />
          {uri ? (
            <>
              <ClipPlayer
                ref={player}
                key={uri}
                uri={uri}
                onDuration={(d) => {
                  if (Number.isFinite(d) && d > 0) setDuration(d);
                  else if (!duration)
                    setError(
                      "This clip has no readable duration. Try a different recording.",
                    );
                }}
                onError={() => {
                  setDuration(0);
                  setError(
                    "This video could not be played. Please choose a supported video file.",
                  );
                }}
              />
              <Text style={cs.small}>
                {duration
                  ? `${Math.round(duration)} seconds · Review the clip before saving.`
                  : "Reading video…"}
              </Text>
            </>
          ) : null}
        </Card>
        <Card style={cs.card}>
          <Text style={cs.body}>3. Keep the context</Text>
          <Text style={cs.label}>Recording name (optional)</Text>
          <Input
            accessibilityLabel="Recording name"
            style={cs.input}
            value={title}
            onChangeText={setTitle}
            maxLength={100}
          />
          <Text style={cs.label}>How did walking feel today? (optional)</Text>
          <Input
            accessibilityLabel="How walking felt"
            style={cs.input}
            value={note}
            onChangeText={setNote}
            multiline
            maxLength={2000}
          />
          <Text style={cs.small}>
            Recording saves your clip locally. No automatic measurements are
            generated.
          </Text>
          {error ? (
            <Text accessibilityRole="alert" style={cs.error}>
              {error}
            </Text>
          ) : null}
          <PrimaryButton
            label="Save recording on this device"
            busy={busy}
            disabled={!uri || !duration || loading || (!!reference && !base)}
            onPress={save}
          />
          <SecondaryButton
            label="Cancel recording"
            disabled={busy}
            onPress={() => router.back()}
          />
        </Card>
      </ScrollView>
    </Screen>
  );
}
