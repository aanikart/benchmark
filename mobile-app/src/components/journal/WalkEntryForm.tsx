import { useRef, useState } from "react";
import { usePreventRemove } from "expo-router";
import { Alert, Platform, View, Pressable } from "react-native";
import { AppText as Text, AppTextInput as Input } from "../Typography";
import {
  Card,
  Notice,
  PrimaryButton,
  SecondaryButton,
  TextButton,
} from "../ui";
import { cs } from "../checkins/common";
import {
  checkInDateSummary,
  type CheckIn,
} from "../../services/checkins/types";
import {
  feelings,
  localDate,
  validWalkDate,
  type WalkEntry,
  type WalkEntryDraft,
} from "../../services/journal/types";
export function WalkEntryForm({
  initial,
  id,
  plan,
  title,
  onSave,
  onSaved,
  onCancel,
  recordings,
}: {
  initial?: WalkEntry;
  id: string;
  plan: { id: string; updatedAt: string } | null;
  title?: string;
  onSave: (entry: WalkEntryDraft) => Promise<void>;
  onSaved: () => void;
  onCancel: () => void;
  recordings: CheckIn[];
}) {
  const [name, setName] = useState(initial?.title ?? title ?? ""),
    [date, setDate] = useState(initial?.walkDate ?? localDate()),
    [taken, setTaken] = useState<"same" | "changed" | null>(
      initial ? (initial.routeChanged ? "changed" : "same") : null,
    ),
    [feeling, setFeeling] = useState<WalkEntry["feeling"]>(
      initial?.feeling ?? null,
    ),
    [note, setNote] = useState(initial?.note ?? ""),
    [links, setLinks] = useState(initial?.checkInIds ?? []),
    [choose, setChoose] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [leaving, setLeaving] = useState(false);
  const saveLock = useRef(false);
  const baseline = useRef(
    JSON.stringify({ name, date, taken, feeling, note, links }),
  );
  const dirty =
    JSON.stringify({ name, date, taken, feeling, note, links }) !==
    baseline.current;
  function confirmDiscard(discard: () => void) {
    if (saveLock.current) return;
    if (!dirty) {
      discard();
      return;
    }
    if (Platform.OS === "web") {
      if (
        window.confirm(
          "Discard your unsaved walk entry changes? Your last saved entry will remain.",
        )
      )
        discard();
    } else {
      Alert.alert(
        "Discard unsaved changes?",
        "Your last saved entry will remain.",
        [
          { text: "Keep editing", style: "cancel" },
          { text: "Discard changes", style: "destructive", onPress: discard },
        ],
      );
    }
  }
  const disablePrevention = usePreventRemove(
    (dirty || busy) && !leaving,
    ({ repeat }) => {
      confirmDiscard(() => {
        setLeaving(true);
        repeat();
      });
    },
  );
  function cancel() {
    confirmDiscard(() => {
      setLeaving(true);
      disablePrevention();
      onCancel();
    });
  }
  const valid =
    !!taken &&
    name.trim().length > 0 &&
    name.trim().length <= 120 &&
    validWalkDate(date);
  const save = async () => {
    if (!valid || saveLock.current) return;
    saveLock.current = true;
    setBusy(true);
    setError("");
    try {
      await onSave({
        id,
        title: name.trim(),
        walkDate: date,
        confirmedTaken: true,
        planId: initial?.planId ?? plan?.id ?? null,
        planUpdatedAt: initial?.planUpdatedAt ?? plan?.updatedAt ?? null,
        routeChanged: taken === "changed",
        feeling,
        note,
        checkInIds: links,
      });
      setLeaving(true);
      disablePrevention();
      onSaved();
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "Could not save this entry. Your draft is still here.",
      );
    } finally {
      saveLock.current = false;
      setBusy(false);
    }
  };
  return (
    <View style={{ gap: 18 }} pointerEvents={busy ? "none" : "auto"}>
      <Card style={cs.card}>
        <Text style={cs.body}>A walk you took</Text>
        <Text style={cs.small}>
          Saving a plan or finishing the guide does not record activity. Please
          confirm what happened.
        </Text>
        <View
          accessibilityRole="radiogroup"
          accessibilityLabel="Confirm the walk you took"
          style={{ gap: 12 }}
        >
          <Choice
            role="radio"
            label="I took this walk"
            selected={taken === "same"}
            onPress={() => setTaken("same")}
          />
          <Choice
            role="radio"
            label="I took it, but changed the route"
            selected={taken === "changed"}
            onPress={() => setTaken("changed")}
          />
        </View>
        <TextButton label="I didn't take it — cancel entry" onPress={cancel} />
      </Card>
      <Card style={cs.card}>
        <Text style={cs.label}>Title</Text>
        <Input
          editable={!busy}
          accessibilityLabel="Walk entry title"
          value={name}
          onChangeText={setName}
          maxLength={120}
          style={cs.input}
        />
        <Text style={cs.label}>Walk date · confirmed by you</Text>
        <Input
          editable={!busy}
          accessibilityLabel="Walk date YYYY-MM-DD"
          placeholder="YYYY-MM-DD"
          value={date}
          onChangeText={setDate}
          style={cs.input}
        />
        {!validWalkDate(date) ? (
          <Text accessibilityRole="alert" style={cs.error}>
            Enter a real date on or before today, in YYYY-MM-DD format.
          </Text>
        ) : null}
        <Text style={cs.small}>
          The date describes the walk, not when you add this note.
        </Text>
      </Card>
      <Card style={cs.card}>
        <Text style={cs.body}>How did this walk feel?</Text>
        <Text style={cs.small}>
          Optional, in your own experience. No score is calculated.
        </Text>
        <View style={cs.row}>
          {Object.entries(feelings).map(([key, label]) => (
            <Choice
              key={key}
              label={label}
              selected={feeling === key}
              onPress={() =>
                setFeeling(
                  feeling === key ? null : (key as WalkEntry["feeling"]),
                )
              }
            />
          ))}
        </View>
        <Text style={cs.label}>What I noticed (optional)</Text>
        <Input
          editable={!busy}
          accessibilityLabel="Walk observation"
          value={note}
          onChangeText={setNote}
          multiline
          maxLength={3000}
          style={[cs.input, { minHeight: 100 }]}
        />
      </Card>
      <Card style={cs.card}>
        <Text style={cs.body}>Recording context (optional)</Text>
        <Text style={cs.small}>
          Link an existing recording only if it is useful to you. The dates may
          differ; a link does not imply cause or matching conditions.
        </Text>
        {links.length ? (
          <Text style={cs.small}>
            {links.length} recording{links.length === 1 ? "" : "s"} linked by
            you.
          </Text>
        ) : null}
        <SecondaryButton
          label={choose ? "Hide recordings" : "Link a recording"}
          onPress={() => setChoose(!choose)}
        />
        {choose ? (
          <>
            <TextButton
              label={
                links.length
                  ? "Record later — keep current links"
                  : "Record later — keep this entry independent"
              }
              onPress={() => setChoose(false)}
            />
            {recordings.length === 0 ? (
              <Text style={cs.small}>
                No recordings available. You can add a recording in Check-ins
                and link it later.
              </Text>
            ) : (
              recordings.map((c) => (
                <View key={c.id} style={{ gap: 4 }}>
                  <Choice
                    label={c.title}
                    selected={links.includes(c.id)}
                    onPress={() =>
                      setLinks((ids) =>
                        ids.includes(c.id)
                          ? ids.filter((id) => id !== c.id)
                          : [...ids, c.id],
                      )
                    }
                  />
                  <Text style={cs.small}>{checkInDateSummary(c)}</Text>
                </View>
              ))
            )}
          </>
        ) : null}
        {links
          .filter((id) => !recordings.some((c) => c.id === id))
          .map((id) => (
            <View key={id}>
              <Text style={cs.small}>
                Linked recording: source unavailable.
              </Text>
              <TextButton
                label="Remove unavailable link"
                onPress={() => setLinks((ids) => ids.filter((x) => x !== id))}
              />
            </View>
          ))}
      </Card>
      {error ? <Notice>{error}</Notice> : null}
      <PrimaryButton
        label={initial ? "Save entry changes" : "Save walk entry"}
        disabled={!valid}
        busy={busy}
        onPress={save}
      />
      <SecondaryButton
        label="Cancel without saving"
        disabled={busy}
        onPress={cancel}
      />
    </View>
  );
}
export function Choice({
  role = "checkbox",
  label,
  selected,
  onPress,
}: {
  role?: "radio" | "checkbox";
  label: string;
  selected: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityRole={role}
      accessibilityState={{ checked: selected }}
      aria-checked={selected}
      accessibilityLabel={label}
      onPress={onPress}
      style={[cs.pill, selected && cs.selected]}
    >
      <Text style={cs.body}>
        {selected ? "✓ " : ""}
        {label}
      </Text>
    </Pressable>
  );
}
