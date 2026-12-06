import { useCallback, useState } from "react";
import { useFocusEffect, useRouter } from "expo-router";
import { ActivityIndicator, Platform, ScrollView } from "react-native";
import { Screen } from "../../../components/Glass";
import { AppText as Text } from "../../../components/Typography";
import {
  Card,
  PageIntro,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "../../../components/ui";
import { cs } from "../../../components/checkins/common";
import { listCheckIns } from "../../../services/checkins/store";
import {
  checkInDateSummary,
  rememberedMoment,
  type CheckIn,
} from "../../../services/checkins/types";
export default function CheckIns() {
  const router = useRouter();
  const [rows, setRows] = useState<CheckIn[]>([]),
    [busy, setBusy] = useState(true),
    [error, setError] = useState(""),
    [about, setAbout] = useState(false);
  const load = useCallback(() => {
    let alive = true;
    setBusy(true);
    listCheckIns()
      .then((r) => {
        if (alive) {
          setRows(r);
          setError("");
        }
      })
      .catch(() => {
        if (alive) setError("Could not read your recordings. Please retry.");
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, []);
  useFocusEffect(load);
  const latest = rows[0];
  const referenceMissing =
    !!latest?.referenceId && !rows.some((row) => row.id === latest.referenceId);
  return (
    <Screen>
      <ScrollView contentContainerStyle={cs.content}>
        <PageIntro
          title={
            rows.length
              ? "Return to your reference."
              : "Your walking. Your reference point."
          }
          note={
            rows.length
              ? "Record again, or replay something you noticed."
              : "Keep a recording and recreate a useful view."
          }
        />
        <Card style={cs.card}>
          {rows.length ? (
            <Text style={cs.body}>Latest: {rows[0].title}</Text>
          ) : null}
          {referenceMissing ? (
            <Text style={cs.small}>
              This comparison's reference was removed. Review the recording to
              choose a reference, or start a new one.
            </Text>
          ) : null}
          {!rows.length || about ? (
            <>
              <Text style={cs.body}>A personal video journal</Text>
              <Text style={cs.small}>
                Record alone with a stationary phone, or import an existing
                clip. Your videos stay on this device or browser. Clearing site
                data removes browser recordings.
              </Text>
              <Text style={cs.small}>
                {Platform.OS === "web"
                  ? "Compare your own clips with optional estimated joint dots on a paused frame."
                  : "Compare your own clips. Estimated joint overlays are available in the browser version."}{" "}
                No gait scores, joint measurements, or medical assessment.
              </Text>
            </>
          ) : null}
          <PrimaryButton
            label={
              referenceMissing
                ? "Review latest recording"
                : rows.length
                  ? "Repeat my benchmark"
                  : "Record my benchmark"
            }
            onPress={() =>
              referenceMissing
                ? router.push({
                    pathname: "/checkins/[id]",
                    params: { id: latest.id },
                  })
                : router.push({
                    pathname: "/checkins/record",
                    params: rows.length
                      ? {
                          reference: latest.referenceId || latest.id,
                        }
                      : {},
                  })
            }
          />
          {rows.length ? (
            <SecondaryButton
              label="Start a new reference"
              onPress={() => router.push("/checkins/record")}
            />
          ) : null}
          {rows.length ? (
            <TextButton
              label={
                about
                  ? "Hide privacy and preview details"
                  : "About this journal"
              }
              onPress={() => setAbout(!about)}
            />
          ) : null}
        </Card>
        {busy ? (
          <ActivityIndicator accessibilityLabel="Loading recordings" />
        ) : null}
        {error ? (
          <Card style={cs.card}>
            <Text style={cs.error}>{error}</Text>
            <SecondaryButton label="Retry recordings" onPress={load} />
          </Card>
        ) : null}
        {rows.map((c) => (
          <Card key={c.id} style={cs.card}>
            <Text style={cs.body}>{c.title}</Text>
            <Text style={cs.small}>
              {checkInDateSummary(c)}
              {"\n"}
              {c.referenceId
                ? "Repeat recording"
                : "Reference recording"} · {Math.round(c.duration)} seconds
            </Text>
            {c.note ? <Text style={cs.small}>{c.note}</Text> : null}
            {rememberedMoment(c) ? (
              <SecondaryButton
                label={`Replay moment · ${c.bookmark!.toFixed(1)}s`}
                onPress={() =>
                  router.push({
                    pathname: "/checkins/[id]",
                    params: { id: c.id, replay: "moment" },
                  })
                }
              />
            ) : null}
            <SecondaryButton
              label={c.referenceId ? "Open comparison" : "Review recording"}
              onPress={() =>
                router.push({
                  pathname: "/checkins/[id]",
                  params: { id: c.id },
                })
              }
            />
          </Card>
        ))}
      </ScrollView>
    </Screen>
  );
}
