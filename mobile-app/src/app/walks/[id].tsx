import { useCallback, useRef, useState } from "react";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { Platform, ScrollView, Share, View } from "react-native";
import { TaskSheet } from "../../components/TaskSheet";
import { Screen } from "../../components/Glass";
import { AppText as Text } from "../../components/Typography";
import {
  Card,
  Notice,
  PageIntro,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "../../components/ui";
import { cs } from "../../components/checkins/common";
import { Choice, WalkEntryForm } from "../../components/journal/WalkEntryForm";
import {
  dateLabel,
  feelings,
  type WalkEntry,
} from "../../services/journal/types";
import {
  deleteWalkEntry,
  getWalkEntry,
  saveWalkEntry,
} from "../../services/journal/repository";
import { walkEntryExport } from "../../services/journal/export";
import { getOuting, type SavedOutingRow } from "../../services/localStore";
import { listCheckIns } from "../../services/checkins/store";
import {
  checkInDateSummary,
  type CheckIn,
} from "../../services/checkins/types";
export default function WalkDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const [entry, setEntry] = useState<WalkEntry | null>(null),
    [plan, setPlan] = useState<SavedOutingRow | null>(null),
    [clips, setClips] = useState<CheckIn[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [editing, setEditing] = useState(false),
    [confirming, setConfirming] = useState(false),
    [busy, setBusy] = useState(false),
    [preparingExport, setPreparingExport] = useState(false),
    [exporting, setExporting] = useState(false),
    [selected, setSelected] = useState<string[]>([]);
  const generation = useRef(0),
    focused = useRef(false),
    editingRef = useRef(false),
    exportLock = useRef(false),
    loadedId = useRef(id);
  const refresh = useCallback(async () => {
    const ticket = ++generation.current;
    const active = () => focused.current && ticket === generation.current;
    if (editingRef.current) return;
    setLoading(true);
    setError("");
    try {
      const e = await getWalkEntry(id);
      if (!active()) return;
      const [p, c] = await Promise.allSettled([
        e?.planId ? getOuting(e.planId) : Promise.resolve(null),
        listCheckIns(),
      ]);
      if (!active()) return;
      setEntry(e);
      setPlan(p.status === "fulfilled" ? p.value : null);
      setClips(c.status === "fulfilled" ? c.value : []);
      if (p.status === "rejected" || c.status === "rejected")
        setError(
          "Some optional sources are currently unavailable. Your entry is still here.",
        );
    } catch (e) {
      if (active())
        setError(e instanceof Error ? e.message : "Could not read this entry.");
    } finally {
      if (active()) setLoading(false);
    }
  }, [id]);
  useFocusEffect(
    useCallback(() => {
      focused.current = true;
      setPreparingExport(false);
      if (loadedId.current !== id) {
        loadedId.current = id;
        editingRef.current = false;
        setEditing(false);
        setEntry(null);
        setExporting(false);
        setConfirming(false);
      }
      if (!editingRef.current) void refresh();
      return () => {
        focused.current = false;
        generation.current++;
      };
    }, [id, refresh]),
  );
  function finishEditing() {
    editingRef.current = false;
    setEditing(false);
    void refresh();
  }
  const returnToWalks = () => router.replace("/saved");
  const remove = async () => {
    if (!entry || busy) return;
    setBusy(true);
    try {
      await deleteWalkEntry(entry.id, entry.mutationId);
      returnToWalks();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not delete this entry.");
      setBusy(false);
    }
  };
  const exportText = entry
    ? walkEntryExport(entry, selected, clips, !!plan)
    : "";
  async function previewExport() {
    if (!entry || busy || exportLock.current) return;
    exportLock.current = true;
    setPreparingExport(true);
    const ticket = ++generation.current;
    const active = () =>
      focused.current && ticket === generation.current && !editingRef.current;
    try {
      const current = await getWalkEntry(entry.id);
      if (!active()) return;
      if (!current) {
        setEntry(null);
        setError("This walk entry was removed. No export was prepared.");
        return;
      }
      const [currentPlan, currentClips] = await Promise.all([
        current.planId ? getOuting(current.planId) : Promise.resolve(null),
        current.checkInIds.length ? listCheckIns() : Promise.resolve([]),
      ]);
      if (!active()) return;
      setEntry(current);
      setPlan(currentPlan);
      if (current.checkInIds.length) setClips(currentClips);
      setSelected([]);
      setError("");
      setExporting(true);
    } catch {
      if (active())
        setError("Sources could not be refreshed for export. Please retry.");
    } finally {
      exportLock.current = false;
      if (active()) setPreparingExport(false);
    }
  }
  const share = async () => {
    try {
      if (Platform.OS === "web") {
        const blob = new Blob([exportText], {
          type: "text/plain;charset=utf-8",
        });
        const url = URL.createObjectURL(blob),
          a = document.createElement("a");
        a.href = url;
        a.download = "benchmark-walk-entry.txt";
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
      } else await Share.share({ message: exportText });
    } catch {
      setError("Could not export. Your entry remains saved.");
    }
  };
  return (
    <Screen tabs={false}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={cs.content}
      >
        {loading ? (
          <Text style={cs.small}>Opening your entry…</Text>
        ) : !entry ? (
          <>
            <Notice>
              {error ||
                "This walk entry is no longer available. Its source may have been removed."}
            </Notice>
            <SecondaryButton label="Retry entry" onPress={refresh} />
            <SecondaryButton label="My walks" onPress={returnToWalks} />
          </>
        ) : editing ? (
          <>
            <PageIntro title="Edit your walk entry" />
            <WalkEntryForm
              initial={entry}
              id={entry.id}
              plan={plan ? { id: plan.id, updatedAt: plan.updatedAt } : null}
              recordings={clips}
              onCancel={finishEditing}
              onSave={async (draft) => {
                await saveWalkEntry(draft, entry.mutationId);
              }}
              onSaved={finishEditing}
            />
          </>
        ) : (
          <>
            <PageIntro
              title={entry.title}
              note={`Walk date · ${dateLabel(entry.walkDate)} · confirmed by you`}
            />
            <Text style={cs.small}>
              Entry added {new Date(entry.createdAt).toLocaleDateString()}. A
              personal report, not tracked activity.
            </Text>
            {!entry.planId ? (
              <Text style={cs.small}>No saved plan linked on this device.</Text>
            ) : null}
            {error ? <Notice>{error}</Notice> : null}
            <Card style={cs.card}>
              <Text style={cs.body}>
                {entry.feeling ? feelings[entry.feeling] : "Your observation"}
              </Text>
              <Text selectable style={cs.body}>
                {entry.note || "No observation added."}
              </Text>
              {entry.routeChanged ? (
                <Notice>
                  You reported changing the route. The saved plan is context,
                  not the path you took.
                </Notice>
              ) : null}
              <SecondaryButton
                label="Edit entry or linked recordings"
                disabled={busy || preparingExport}
                onPress={() => {
                  editingRef.current = true;
                  setEditing(true);
                }}
              />
            </Card>
            {entry.planId ? (
              <Card style={cs.card}>
                <Text style={cs.body}>Plan context</Text>
                {plan ? (
                  <>
                    <Text style={cs.small}>
                      {plan.name}
                      {entry.planUpdatedAt !== plan.updatedAt
                        ? " · plan edited since this entry was linked"
                        : ""}
                    </Text>
                    <SecondaryButton
                      label="Open linked saved plan"
                      onPress={() =>
                        router.push({
                          pathname: "/saved/[id]",
                          params: { id: plan.id },
                        })
                      }
                    />
                  </>
                ) : (
                  <Text style={cs.small}>
                    Saved plan source unavailable. Your observation has been
                    preserved.
                  </Text>
                )}
              </Card>
            ) : null}
            <Card style={cs.card}>
              <Text style={cs.body}>Recordings linked by you</Text>
              {!entry.checkInIds.length ? (
                <Text style={cs.small}>
                  No recording linked. You can add one later from Edit entry.
                </Text>
              ) : (
                entry.checkInIds.map((link) => {
                  const c = clips.find((c) => c.id === link);
                  return (
                    <View key={link} style={{ gap: 6 }}>
                      {c ? (
                        <>
                          <SecondaryButton
                            label={c.title}
                            onPress={() =>
                              router.push({
                                pathname: "/checkins/[id]",
                                params: { id: c.id },
                              })
                            }
                          />
                          <Text style={cs.small}>{checkInDateSummary(c)}</Text>
                        </>
                      ) : (
                        <Text style={cs.small}>
                          Recording source unavailable. Remove this link in Edit
                          entry if you wish.
                        </Text>
                      )}
                    </View>
                  );
                })
              )}
              {entry.checkInIds.length ? (
                <Text style={cs.small}>
                  A link is personal context. Different dates or conditions do
                  not establish a cause for any visible difference.
                </Text>
              ) : null}
            </Card>
            <SecondaryButton
              label={
                preparingExport
                  ? "Preparing your preview…"
                  : "Preview selected observations export"
              }
              disabled={busy || preparingExport}
              onPress={previewExport}
            />
            <SecondaryButton label="My walks" onPress={returnToWalks} />
            {confirming ? (
              <Card style={cs.card}>
                <Text style={cs.body}>Delete this walk entry?</Text>
                <Text style={cs.small}>
                  The observation will be removed. Saved plans and recordings
                  remain. If you use optional sync, sync again to send its
                  removal to that account.
                </Text>
                <SecondaryButton
                  label="Keep entry"
                  disabled={busy}
                  onPress={() => setConfirming(false)}
                />
                <SecondaryButton
                  label={busy ? "Deleting…" : "Delete entry permanently"}
                  disabled={busy}
                  tone="danger"
                  onPress={remove}
                />
              </Card>
            ) : (
              <TextButton
                label="Delete walk entry"
                onPress={() => setConfirming(true)}
              />
            )}
          </>
        )}
      </ScrollView>
      {exporting ? (
        <TaskSheet
          title="Choose what to include"
          onClose={() => setExporting(false)}
        >
          <Text style={cs.small}>
            Your walk observation is included. Choose any recording notes to
            include. Only the text below will be shared.
          </Text>
          {entry?.checkInIds.map((link) => (
            <Choice
              key={link}
              label={
                clips.find((c) => c.id === link)?.title ??
                "Unavailable recording source"
              }
              selected={selected.includes(link)}
              onPress={() =>
                setSelected((ids) =>
                  ids.includes(link)
                    ? ids.filter((x) => x !== link)
                    : [...ids, link],
                )
              }
            />
          ))}
          <Card>
            <Text selectable style={cs.small}>
              {exportText}
            </Text>
          </Card>
          {error ? <Notice>{error}</Notice> : null}
          <PrimaryButton
            label={
              Platform.OS === "web"
                ? "Download this text summary"
                : "Share this text summary"
            }
            onPress={share}
          />
        </TaskSheet>
      ) : null}
    </Screen>
  );
}
