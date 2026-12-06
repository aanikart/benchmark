import { useCallback, useEffect, useRef, useState } from "react";
import { AppState, Modal, Pressable, ScrollView, View } from "react-native";
import { Stack, useRouter } from "expo-router";
import type { Session } from "@supabase/supabase-js";
import { Screen } from "../components/Glass";
import {
  AppText as Text,
  AppTextInput as Input,
} from "../components/Typography";
import {
  Card,
  Icon,
  PageIntro,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "../components/ui";
import {
  cloudClient,
  cloudConfigured,
  transportFor,
} from "../services/cloud/client";
import { authenticate } from "../services/cloud/auth";
import {
  emptyCloudState,
  entrySyncLabel,
  type CloudState,
  type RemoteEntry,
} from "../services/cloud/model";
import { readCloudState } from "../services/cloud/storage";
import {
  enqueue,
  syncNow,
  restoreRemote,
  keepLocal,
  discardPending,
  removeCloudCopy,
} from "../services/cloud/actions";
import {
  readJournalSnapshot,
  subscribeJournal,
} from "../services/journal/repository";
import type { JournalSnapshot, WalkEntry } from "../services/journal/types";
import { colors, space, type } from "../theme/tokens";
type Confirmation = {
  remote: RemoteEntry;
  expected: JournalSnapshot;
  removeCloud: boolean;
};
export default function Account() {
  const router = useRouter();
  const [session, setSession] = useState<Session | null>(null),
    [email, setEmail] = useState(""),
    [password, setPassword] = useState(""),
    [creating, setCreating] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [message, setMessage] = useState(""),
    [cloud, setCloud] = useState<CloudState>(emptyCloudState),
    [journal, setJournal] = useState<JournalSnapshot>({
      schemaVersion: 1,
      entries: [],
    }),
    [remote, setRemote] = useState<RemoteEntry[]>([]),
    [details, setDetails] = useState(false),
    [confirmation, setConfirmation] = useState<Confirmation | null>(null);
  const running = useRef(false);
  const owner = session?.user.id;
  const currentOwner = useRef(owner);
  currentOwner.current = owner;
  const refresh = useCallback(async () => {
    const captured = owner;
    const [c, j] = await Promise.all([readCloudState(), readJournalSnapshot()]);
    if (currentOwner.current === captured) {
      setCloud(c);
      setJournal(j);
    }
  }, [owner]);
  useEffect(() => {
    const c = cloudClient();
    if (!c) return;
    let alive = true;
    let authEvents = 0;
    c.auth.getSession().then(({ data, error: e }) => {
      if (alive && authEvents === 0) {
        setSession(data.session);
        if (e) setError("Could not restore sign-in. Sign in again.");
      }
    });
    const auth = c.auth.onAuthStateChange((_event, s) => {
      authEvents++;
      if (alive) setSession(s);
    });
    const app = AppState.addEventListener("change", (state) => {
      if (state === "active") c.auth.startAutoRefresh();
      else c.auth.stopAutoRefresh();
    });
    return () => {
      alive = false;
      auth.data.subscription.unsubscribe();
      app.remove();
      c.auth.stopAutoRefresh();
    };
  }, []);
  useEffect(() => {
    setRemote([]);
    setCloud(emptyCloudState());
    setJournal({ schemaVersion: 1, entries: [] });
    setConfirmation(null);
    setError("");
    setPassword("");
    void refresh().catch((e) => setError(e.message));
    return subscribeJournal(() => {
      void refresh().catch((e) => setError(e.message));
    });
  }, [refresh]);
  async function run(fn: () => Promise<void>) {
    if (running.current) return;
    running.current = true;
    const captured = owner;
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await fn();
    } catch (e) {
      if (currentOwner.current === captured)
        setError(
          e instanceof Error
            ? e.message
            : "Backup failed. Your notes remain on this device.",
        );
    } finally {
      // A request can fail after saving a durable queue or acknowledgement.
      // Show that state immediately so Retry remains available without reopening.
      if (currentOwner.current === captured) {
        try {
          await refresh();
        } catch (e) {
          setError(
            (previous) =>
              previous ||
              (e instanceof Error
                ? e.message
                : "Could not refresh backup status. Your notes remain on this device."),
          );
        }
      }
      running.current = false;
      setBusy(false);
    }
  }
  async function pull() {
    if (!owner) return;
    const rows = await transportFor(owner).pull();
    if (currentOwner.current === owner) setRemote(rows);
  }
  async function backUp(entry: WalkEntry) {
    await enqueue(owner!, entry);
    await syncNow(owner!, [entry.id]);
    await pull();
  }
  const account = owner ? cloud.accounts[owner] : undefined;
  const eligible = owner
    ? journal.entries.filter(
        (e) =>
          (!cloud.ownership[e.id] || cloud.ownership[e.id] === owner) &&
          (!e.deletedAt || account?.bindings[e.id] || account?.pending[e.id]),
      )
    : [];
  const text = { fontSize: type.support, color: colors.secondary };
  const input = {
    fontSize: type.body,
    color: colors.text,
    backgroundColor: colors.surfaceTint,
    borderRadius: 12,
    padding: space.md,
    minHeight: 48,
  };
  const status = (entry: WalkEntry) => {
    const binding = account?.bindings[entry.id];
    const other = remote.find((r) => r.id === entry.id);
    if (binding?.deleted)
      return entry.deletedAt
        ? "Removed from device and cloud"
        : "Cloud copy removed · saved on this device";
    if (
      !account?.pending[entry.id] &&
      other &&
      binding &&
      other.version !== binding.version
    )
      return "Cloud note changed — review before replacing";
    return entrySyncLabel(cloud, owner!, entry)
      .replace("Saved locally", "Saved on this device")
      .replace("Synced", "Backed up")
      .replace("Local changes — not queued", "Changed here · not backed up")
      .replace("Pending sync", "Waiting to back up");
  };
  return (
    <Screen tabs={false}>
      <Stack.Screen
        options={{
          headerShown: true,
          title: "Back up walk notes",
          headerLeft: () => (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Back"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace("/saved")
              }
              style={({ pressed }) => ({
                width: 48,
                minHeight: 48,
                alignItems: "center",
                justifyContent: "center",
                opacity: pressed ? 0.65 : 1,
              })}
            >
              <Icon name="arrow-back" size={24} color={colors.accent} />
            </Pressable>
          ),
        }}
      />
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          padding: space.lg,
          gap: space.lg,
          maxWidth: 760,
          width: "100%",
          alignSelf: "center",
        }}
      >
        <PageIntro
          title="Keep your notes close."
          note="Choose the walk notes you want to recover on another device."
        />
        <Text style={text}>
          Only notes and walk details you select are backed up. Your videos and
          photos stay on this device.
        </Text>
        <TextButton
          label={details ? "Hide backup details" : "What is included?"}
          onPress={() => setDetails(!details)}
        />
        {details ? (
          <Card style={{ gap: space.sm }}>
            <Text style={text}>
              Backup includes the walk title, date, feeling, note, and whether
              the walk differed from its plan. It does not include videos,
              photos, pose data, route plans, or links to local sources. A small
              marker remembers that local sources existed.
            </Text>
            <Text style={text}>
              Nothing uploads automatically. If a backup fails, that selected
              change waits on this device for Retry backup. New edits need
              another explicit backup. Local journal copies remain after
              sign-out; signing out is not a device-data wipe.
            </Text>
            <Text style={text}>
              Backups are private to your Supabase account. Conflicting edits
              are kept for review. Removing a cloud copy cannot be undone for
              that entry; a new journal entry can be backed up separately.
            </Text>
          </Card>
        ) : null}
        {!cloudConfigured() ? (
          <Card>
            <Text style={text}>
              Cloud backup is not available in this build. You can keep using
              your journal on this device.
            </Text>
          </Card>
        ) : !session ? (
          <Card style={{ gap: space.md }}>
            <Text style={{ fontSize: type.cardTitle, color: colors.text }}>
              {creating ? "Create an account" : "Sign in to your backup"}
            </Text>
            <Text style={text}>
              Your journal works without an account. Signing in never uploads
              your notes.
            </Text>
            <Input
              accessibilityLabel="Email address"
              placeholder="Email address"
              autoCapitalize="none"
              keyboardType="email-address"
              value={email}
              onChangeText={setEmail}
              style={input}
            />
            <Input
              accessibilityLabel="Password"
              placeholder={
                creating ? "Password (at least 8 characters)" : "Password"
              }
              secureTextEntry
              value={password}
              onChangeText={setPassword}
              style={input}
            />
            <PrimaryButton
              label={creating ? "Create account" : "Sign in"}
              busy={busy}
              disabled={!email.trim() || !password}
              onPress={() =>
                run(async () => {
                  const notice = await authenticate(email, password, creating);
                  setPassword("");
                  setMessage(notice);
                  if (creating) setCreating(false);
                })
              }
            />
            <SecondaryButton
              label={
                creating ? "I already have an account" : "Create an account"
              }
              disabled={busy}
              onPress={() => {
                setCreating(!creating);
                setPassword("");
                setError("");
              }}
            />
            {creating ? (
              <Text style={text}>
                Creating an account may send you a confirmation email. No walk
                notes will be uploaded.
              </Text>
            ) : null}
          </Card>
        ) : (
          <>
            <Card style={{ gap: space.md }}>
              <Text style={{ fontSize: type.body, color: colors.text }}>
                Signed in as {session.user.email ?? "your account"}
              </Text>
              <SecondaryButton
                label="Check cloud backup"
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    await pull();
                    setMessage(
                      "Cloud list refreshed. Choose a note below to restore it.",
                    );
                  })
                }
              />
              {Object.keys(account?.pending ?? {}).length ? (
                <PrimaryButton
                  label={`Retry backup (${Object.keys(account!.pending).length} waiting)`}
                  busy={busy}
                  onPress={() =>
                    run(async () => {
                      await syncNow(owner!);
                      await pull();
                    })
                  }
                />
              ) : null}
              {account?.lastError ? (
                <Text style={text}>{account.lastError}</Text>
              ) : null}
              <SecondaryButton
                label="Sign out on this device"
                disabled={busy}
                onPress={() =>
                  run(async () => {
                    const { error: e } = await cloudClient()!.auth.signOut({
                      scope: "local",
                    });
                    if (e) throw new Error("Sign-out failed. Please retry.");
                    setRemote([]);
                    setSession(null);
                    setMessage(
                      "Signed out. Local notes and recordings remain on this device.",
                    );
                  })
                }
              />
            </Card>
            <Text
              accessibilityRole="header"
              style={{ fontSize: type.cardTitle, color: colors.text }}
            >
              On this device
            </Text>
            {!eligible.length ? (
              <Text style={text}>
                Add a walk to your journal to back up its notes. Saved plans and
                recordings remain separate.
              </Text>
            ) : null}
            {eligible.map((entry) => {
              const conflict = account?.conflicts[entry.id];
              const pending = account?.pending[entry.id];
              return (
                <Card key={entry.id} style={{ gap: space.sm }}>
                  <Text style={{ fontSize: type.body, color: colors.text }}>
                    {entry.title}
                  </Text>
                  <Text style={text}>
                    {entry.walkDate} · {status(entry)}
                  </Text>
                  <Text style={text}>
                    {entry.deletedAt
                      ? "Removed here. Its cloud copy may still need removal."
                      : entry.note || "No personal note."}
                  </Text>
                  {entry.checkInIds.length || entry.planId ? (
                    <Text style={text}>
                      Linked recordings and plan stay on this device.
                    </Text>
                  ) : null}
                  <SecondaryButton
                    label={
                      entry.deletedAt
                        ? "Remove cloud copy"
                        : "Back up these notes"
                    }
                    disabled={
                      busy ||
                      !!conflict ||
                      !!account?.bindings[entry.id]?.deleted
                    }
                    onPress={() => run(() => backUp(entry))}
                  />
                  {pending ? (
                    <TextButton
                      label="Cancel this pending backup"
                      onPress={() =>
                        run(() => discardPending(owner!, entry.id))
                      }
                    />
                  ) : null}
                  {conflict ? (
                    <View style={{ gap: space.sm }}>
                      <Text style={text}>
                        There is a different cloud version. Both notes are kept
                        until you choose.
                      </Text>
                      <Text style={text}>
                        Cloud:{" "}
                        {conflict.deleted_at
                          ? "Removed"
                          : conflict.payload?.note || "No note."}
                      </Text>
                      {!conflict.deleted_at ? (
                        <SecondaryButton
                          label={
                            entry.deletedAt
                              ? "Confirm cloud removal"
                              : "Keep this device’s note"
                          }
                          disabled={busy}
                          onPress={() =>
                            run(async () => {
                              await keepLocal(owner!, entry, conflict);
                              await syncNow(owner!, [entry.id]);
                              await pull();
                            })
                          }
                        />
                      ) : null}
                      <SecondaryButton
                        label={
                          conflict.deleted_at
                            ? "Review cloud removal"
                            : "Use cloud note"
                        }
                        disabled={busy}
                        onPress={() =>
                          setConfirmation({
                            remote: conflict,
                            expected: journal,
                            removeCloud: false,
                          })
                        }
                      />
                    </View>
                  ) : null}
                </Card>
              );
            })}
            <Text
              accessibilityRole="header"
              style={{ fontSize: type.cardTitle, color: colors.text }}
            >
              In your cloud backup
            </Text>
            <Text style={text}>
              Check your backup above to see saved notes. Restoring a note never
              downloads a video or photo.
            </Text>
            {remote.map((r) => (
              <Card key={r.id} style={{ gap: space.sm }}>
                <Text style={{ fontSize: type.body, color: colors.text }}>
                  {r.deleted_at ? "Removed cloud copy" : r.payload?.title}
                </Text>
                <Text style={text}>
                  {r.payload?.walkDate ??
                    "Kept as a removal marker so older devices cannot bring it back."}
                </Text>
                {r.payload ? (
                  <Text style={text}>{r.payload.note || "No note."}</Text>
                ) : null}
                {r.payload?.hasLocalSources ? (
                  <Text style={text}>
                    Original recordings and plan are not included.
                  </Text>
                ) : null}
                {!r.deleted_at ||
                journal.entries.some((e) => e.id === r.id && !e.deletedAt) ? (
                  <SecondaryButton
                    label={
                      r.deleted_at
                        ? "Review removal on this device"
                        : "Restore this note"
                    }
                    disabled={busy}
                    onPress={() =>
                      setConfirmation({
                        remote: r,
                        expected: journal,
                        removeCloud: false,
                      })
                    }
                  />
                ) : null}
                {!r.deleted_at ? (
                  <TextButton
                    label="Remove cloud copy"
                    onPress={() =>
                      setConfirmation({
                        remote: r,
                        expected: journal,
                        removeCloud: true,
                      })
                    }
                  />
                ) : null}
              </Card>
            ))}
          </>
        )}
        {confirmation ? (
          <Modal
            visible
            transparent
            animationType="fade"
            onRequestClose={() => {
              if (!busy) setConfirmation(null);
            }}
          >
            <View
              style={{
                flex: 1,
                backgroundColor: "rgba(30,45,35,0.45)",
                padding: space.lg,
                justifyContent: "center",
              }}
            >
              <ScrollView
                contentContainerStyle={{
                  flexGrow: 1,
                  justifyContent: "center",
                  maxWidth: 620,
                  width: "100%",
                  alignSelf: "center",
                }}
              >
                <Card style={{ gap: space.md }}>
                  <Text
                    accessibilityRole="header"
                    style={{ fontSize: type.cardTitle, color: colors.text }}
                  >
                    {confirmation.removeCloud
                      ? "Remove this cloud copy?"
                      : confirmation.remote.deleted_at
                        ? "Remove this device’s copy too?"
                        : "Use this cloud note?"}
                  </Text>
                  <Text style={text}>
                    {confirmation.removeCloud
                      ? "This removes the backed-up note permanently. The journal entry on this device stays."
                      : confirmation.remote.deleted_at
                        ? "The walk entry will be removed here. Separate videos, photos, and saved plans remain."
                        : "This replaces the matching local walk title, date, feeling, and note. Existing local source links remain. A newer edit made since this preview will be protected."}
                  </Text>
                  <Text style={text}>
                    Here:{" "}
                    {confirmation.expected.entries.find(
                      (e) => e.id === confirmation.remote.id,
                    )?.note ?? "No matching local note"}
                  </Text>
                  <Text style={text}>
                    Cloud: {confirmation.remote.payload?.note ?? "Removed"}
                  </Text>
                  <PrimaryButton
                    label={
                      confirmation.removeCloud
                        ? "Remove cloud copy"
                        : confirmation.remote.deleted_at
                          ? "Remove local walk entry"
                          : "Restore note on this device"
                    }
                    busy={busy}
                    onPress={() =>
                      run(async () => {
                        if (confirmation.removeCloud) {
                          await removeCloudCopy(owner!, confirmation.remote);
                          await syncNow(owner!, [confirmation.remote.id]);
                          await pull();
                        } else
                          await restoreRemote(
                            owner!,
                            confirmation.remote,
                            confirmation.expected,
                          );
                        setConfirmation(null);
                        setMessage(
                          confirmation.removeCloud
                            ? "Removal requested. Check its backup status; if offline it will wait for Retry backup."
                            : "Cloud note restored on this device. Local recordings remain unchanged.",
                        );
                      })
                    }
                  />
                  <SecondaryButton
                    label="Keep things as they are"
                    disabled={busy}
                    onPress={() => setConfirmation(null)}
                  />
                  {error ? (
                    <Text
                      accessibilityRole="alert"
                      style={{ ...text, color: colors.cautionText }}
                    >
                      {error}
                    </Text>
                  ) : null}
                </Card>
              </ScrollView>
            </View>
          </Modal>
        ) : null}
        {error ? (
          <Text
            accessibilityRole="alert"
            style={{ ...text, color: colors.cautionText }}
          >
            {error}
          </Text>
        ) : null}
        {message ? (
          <Text accessibilityLiveRegion="polite" style={text}>
            {message}
          </Text>
        ) : null}
      </ScrollView>
    </Screen>
  );
}
