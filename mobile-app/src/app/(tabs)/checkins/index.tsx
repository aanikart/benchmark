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
} from "../../../components/ui";
import { cs } from "../../../components/checkins/common";
import { listCheckIns } from "../../../services/checkins/store";
import type { CheckIn } from "../../../services/checkins/types";
export default function CheckIns() {
  const router = useRouter();
  const [rows, setRows] = useState<CheckIn[]>([]),
    [busy, setBusy] = useState(true),
    [error, setError] = useState("");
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
  return (
    <Screen>
      <ScrollView contentContainerStyle={cs.content}>
        <PageIntro
          title="Your walking. Your reference point."
          note="Keep a recording, recreate your setup, and see two moments side by side."
        />
        <Card style={cs.card}>
          <Text style={cs.body}>A personal video journal</Text>
          <Text style={cs.small}>
            Record alone with a stationary phone, or import an existing clip.
            Your videos stay on this device or browser. Clearing site data
            removes browser recordings.
          </Text>
          <Text style={cs.small}>
            {Platform.OS === "web"
              ? "Compare your own clips with optional estimated joint dots on a paused frame."
              : "Compare your own clips. Estimated joint overlays are available in the browser version."}{" "}
            No gait scores, joint measurements, or medical assessment.
          </Text>
          <PrimaryButton
            label={rows.length ? "Repeat my benchmark" : "Record my benchmark"}
            onPress={() =>
              router.push({
                pathname: "/checkins/record",
                params: rows.length
                  ? {
                      reference:
                        rows[0].referenceId &&
                        rows.some((x) => x.id === rows[0].referenceId)
                          ? rows[0].referenceId
                          : rows[0].id,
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
              {new Date(c.createdAt).toLocaleDateString()} ·{" "}
              {c.referenceId ? "Repeat recording" : "Reference recording"} ·{" "}
              {Math.round(c.duration)} seconds
            </Text>
            {c.note ? <Text style={cs.small}>{c.note}</Text> : null}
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
