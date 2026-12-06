import { useEffect, useState } from "react";
import { useLocalSearchParams, useRouter } from "expo-router";
import { ScrollView } from "react-native";
import { Screen } from "../../components/Glass";
import { AppText as Text } from "../../components/Typography";
import { Notice, PageIntro } from "../../components/ui";
import { cs } from "../../components/checkins/common";
import { WalkEntryForm } from "../../components/journal/WalkEntryForm";
import { getOuting, type SavedOutingRow } from "../../services/localStore";
import { listCheckIns } from "../../services/checkins/store";
import type { CheckIn } from "../../services/checkins/types";
import { journalUuid, saveWalkEntry } from "../../services/journal/repository";
export default function NewWalk() {
  const { planId, title } = useLocalSearchParams<{
    planId?: string;
    title?: string;
  }>();
  const router = useRouter();
  const [id] = useState(journalUuid),
    [plan, setPlan] = useState<SavedOutingRow | null>(null),
    [clips, setClips] = useState<CheckIn[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let alive = true;
    Promise.allSettled([
      planId ? getOuting(planId) : Promise.resolve(null),
      listCheckIns(),
    ]).then(([p, c]) => {
      if (!alive) return;
      setPlan(p.status === "fulfilled" ? p.value : null);
      if (c.status === "fulfilled") setClips(c.value);
      if (p.status === "rejected" || c.status === "rejected")
        setError(
          "Some optional sources could not be loaded. You can still keep an independent walk entry.",
        );
      setLoading(false);
    });
    return () => {
      alive = false;
    };
  }, [planId]);
  const cancel = () =>
    router.canGoBack() ? router.back() : router.replace("/saved");
  return (
    <Screen tabs={false}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={cs.content}
      >
        <PageIntro
          title="Keep what you noticed"
          note="A personal account of a walk you took. No route service or recording is required."
        />
        {error ? <Notice>{error}</Notice> : null}
        {planId && !plan && !loading ? (
          <Notice>
            Saved plan source unavailable. This entry will be kept
            independently.
          </Notice>
        ) : null}
        {loading ? (
          <Text style={cs.small}>Opening local sources…</Text>
        ) : (
          <WalkEntryForm
            id={id}
            plan={plan ? { id: plan.id, updatedAt: plan.updatedAt } : null}
            title={plan?.name ?? title}
            recordings={clips}
            onCancel={cancel}
            onSave={async (draft) => {
              await saveWalkEntry(draft);
            }}
            onSaved={() => {
              router.replace({
                pathname: "/walks/[id]",
                params: { id },
              });
            }}
          />
        )}
      </ScrollView>
    </Screen>
  );
}
