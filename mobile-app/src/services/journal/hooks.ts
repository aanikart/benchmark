import { useCallback, useState } from "react";
import { useFocusEffect } from "expo-router";
import { listWalkEntries, subscribeJournal } from "./repository";
import type { WalkEntry } from "./types";
export function useWalkEntries() {
  const [entries, setEntries] = useState<WalkEntry[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  const load = useCallback(() => {
    let alive = true;
    let generation = 0;
    const refresh = () => {
      const ticket = ++generation;
      listWalkEntries()
        .then((rows) => {
          if (alive && ticket === generation) {
            setEntries(rows);
            setError("");
          }
        })
        .catch((e) => {
          if (alive && ticket === generation)
            setError(
              e instanceof Error ? e.message : "Could not open walk entries.",
            );
        })
        .finally(() => {
          if (alive && ticket === generation) setLoading(false);
        });
    };
    refresh();
    const unsub = subscribeJournal(refresh);
    return () => {
      alive = false;
      unsub();
    };
  }, []);
  useFocusEffect(load);
  return { entries, error, loading };
}
