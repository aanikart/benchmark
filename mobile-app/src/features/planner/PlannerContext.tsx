import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { loadPreferences, localPreferences, preferencesToRemember, savePreferences } from "./preferenceStorage";
import type { Dispatch, ReactNode } from "react";
import type { OutingSnapshot, SeatingPrefs } from "../../../shared/contracts";
import {
  LIMIT_DEFAULT_FT,
  LIMIT_MAX_FT,
  LIMIT_MIN_FT,
  ftToM,
  mToFt,
} from "../../services/units";

export interface Submitted {
  revision: number;
  requestId: string;
  originId: string;
  destinationId: string;
  /** Requirements the search ran with (the numeric preference is re-evaluated locally). */
  prefs: SeatingPrefs;
}

export interface PlannerState {
  originId: string | null;
  destinationId: string | null;
  /**
   * What the person picked when it is not itself a routable point: a garden grouping its
   * artworks, or a place mapped as a building outline. `destinationId` is then the arrival
   * point they chose (or the suggested one, shown on screen) inside or next to it.
   */
  destinationVia: { id: string; name: string; kind: "group" | "area" } | null;
  limitFt: number;
  /** User-entered time and assumed pace, never a measured capacity. */
  timePreference?: { minutes: number; feetPerMinute: number };
  requireBackrest: boolean;
  requireArmrests: boolean;
  allowPicnicTables: boolean;
  /** Private persistent exclusions (post-walk reports). Separate from previews. */
  excludedPlaceIds: readonly string[];
  submitted: Submitted | null;
  selectedRouteId: string | null;
  /** Temporary "preview without this stop" set. Never persisted, never sent to the server. */
  previewWithout: readonly string[];
}

export type PlannerAction =
  | { type: "setOrigin"; id: string }
  | { type: "setDestination"; id: string; via?: PlannerState["destinationVia"] }
  | { type: "chooseArea"; via: NonNullable<PlannerState["destinationVia"]> }
  | { type: "setLimit"; ft: number }
  | {
      type: "applyPreferences";
      ft: number;
      requireBackrest: boolean;
      requireArmrests?: boolean;
      allowPicnicTables: boolean;
      timePreference?: PlannerState["timePreference"];
    }
  | { type: "restorePlan"; snapshot: OutingSnapshot }
  | { type: "setRequireBackrest"; value: boolean }
  | { type: "setAllowPicnicTables"; value: boolean }
  | { type: "submit"; requestId: string }
  | { type: "selectRoute"; id: string }
  | { type: "togglePreview"; placeId: string }
  | { type: "reset" };

export const initialPlanner: PlannerState = {
  originId: null,
  destinationId: null,
  destinationVia: null,
  limitFt: LIMIT_DEFAULT_FT,
  requireBackrest: false,
  requireArmrests: false,
  allowPicnicTables: false,
  excludedPlaceIds: [],
  submitted: null,
  selectedRouteId: null,
  previewWithout: [],
};

export function prefsOf(s: PlannerState): SeatingPrefs {
  return {
    maxStretchM: ftToM(s.limitFt),
    requireBackrest: s.requireBackrest,
    requireArmrests: s.requireArmrests,
    allowPicnicTables: s.allowPicnicTables,
    excludedPlaceIds: s.excludedPlaceIds,
  };
}

export function plannerReducer(
  state: PlannerState,
  action: PlannerAction,
): PlannerState {
  switch (action.type) {
    case "setOrigin":
      // Changing an endpoint invalidates the selected comparison.
      return {
        ...state,
        originId: action.id,
        submitted: null,
        selectedRouteId: null,
        previewWithout: [],
      };
    case "setDestination":
      return {
        ...state,
        destinationId: action.id,
        destinationVia: action.via ?? null,
        submitted: null,
        selectedRouteId: null,
        previewWithout: [],
      };
    case "chooseArea":
      // No arrival point yet: Find routes stays disabled until the person chooses one.
      return {
        ...state,
        destinationId: null,
        destinationVia: action.via,
        submitted: null,
        selectedRouteId: null,
        previewWithout: [],
      };
    case "setLimit":
      // Numeric preference only: geometry, selection and previews are retained.
      return Number.isFinite(action.ft)
        ? {
            ...state,
            limitFt: Math.min(
              LIMIT_MAX_FT,
              Math.max(LIMIT_MIN_FT, action.ft),
            ),
            timePreference: undefined,
          }
        : state;
    case "applyPreferences": {
      const estimate = action.timePreference;
      if (
        !Number.isFinite(action.ft) ||
        action.ft < LIMIT_MIN_FT ||
        action.ft > LIMIT_MAX_FT
      )
        return state;
      if (
        estimate &&
        (!Number.isFinite(estimate.minutes) ||
          !Number.isFinite(estimate.feetPerMinute) ||
          estimate.minutes <= 0 ||
          estimate.feetPerMinute <= 0 ||
          Math.round(estimate.minutes * estimate.feetPerMinute) !==
            Math.round(action.ft))
      )
        return state;
      return {
        ...state,
        limitFt: action.ft,
        requireBackrest: action.requireBackrest,
        requireArmrests: action.requireArmrests ?? state.requireArmrests,
        allowPicnicTables: action.allowPicnicTables,
        timePreference: estimate,
        submitted: null,
        selectedRouteId: null,
        previewWithout: [],
      };
    }
    case "restorePlan": {
      const { prefs, originPlaceId, destinationPlaceId } = action.snapshot;
      return {
        ...initialPlanner,
        originId: originPlaceId,
        destinationId: destinationPlaceId,
        limitFt: Math.min(LIMIT_MAX_FT, Math.max(LIMIT_MIN_FT, mToFt(prefs.maxStretchM))),
        requireBackrest: prefs.requireBackrest,
        requireArmrests: prefs.requireArmrests === true,
        allowPicnicTables: prefs.allowPicnicTables,
        excludedPlaceIds: prefs.excludedPlaceIds,
      };
    }
    case "setRequireBackrest":
      return { ...state, requireBackrest: action.value };
    case "setAllowPicnicTables":
      return { ...state, allowPicnicTables: action.value };
    case "submit":
      if (!state.originId || !state.destinationId) return state;
      return {
        ...state,
        submitted: {
          revision: (state.submitted?.revision ?? 0) + 1,
          requestId: action.requestId,
          originId: state.originId,
          destinationId: state.destinationId,
          prefs: prefsOf(state),
        },
        selectedRouteId: null,
        previewWithout: [],
      };
    case "selectRoute":
      return { ...state, selectedRouteId: action.id };
    case "togglePreview":
      return {
        ...state,
        previewWithout: state.previewWithout.includes(action.placeId)
          ? state.previewWithout.filter((p) => p !== action.placeId)
          : [...state.previewWithout, action.placeId],
      };
    case "reset":
      return initialPlanner;
  }
}

/** True when seating requirements changed since the search ran: results are limited. */
export function requirementsChanged(s: PlannerState): boolean {
  if (!s.submitted) return false;
  return (
    s.submitted.prefs.requireBackrest !== s.requireBackrest ||
    !!s.submitted.prefs.requireArmrests !== s.requireArmrests ||
    s.submitted.prefs.allowPicnicTables !== s.allowPicnicTables
  );
}

const Ctx = createContext<{
  state: PlannerState;
  dispatch: Dispatch<PlannerAction>;
  preferenceStorageIssue: string | null;
} | null>(null);

export function PlannerProvider({ children, fallback }: { children: ReactNode; fallback: ReactNode }) {
  const [seed, setSeed] = useState<PlannerState | null>(null);
  const [preferenceStorageIssue, setIssue] = useState<string | null>(null);
  useEffect(() => {
    let mounted = true;
    loadPreferences().then((stored) => {
      if (mounted) setSeed({ ...initialPlanner, ...stored });
    }).catch(() => {
      if (mounted) {
        setIssue("Your saved rest preferences could not be read. Review your settings before choosing a route.");
        setSeed(initialPlanner);
      }
    });
    return () => { mounted = false; };
  }, []);
  // Mount editors only after loading their initial values. A late read cannot replace a draft.
  if (!seed) return fallback;
  return <PlannerSession seed={seed} issue={preferenceStorageIssue} setIssue={setIssue}>{children}</PlannerSession>;
}

function PlannerSession({ children, seed, issue, setIssue }: {
  children: ReactNode; seed: PlannerState; issue: string | null; setIssue: (value: string | null) => void;
}) {
  const [state, setState] = useState(seed);
  const current = useRef(seed);
  const personal = useRef(localPreferences(seed));
  const latestWrite = useRef(0);
  const dispatch = useCallback((action: PlannerAction) => {
    const next = plannerReducer(current.current, action);
    if (next === current.current) return;
    // Several actions (restore, then submit) can arrive before React renders again.
    current.current = next;
    setState(next);
    const remember = preferencesToRemember(action, next, personal.current);
    if (!remember) return;
    personal.current = remember;
    const ticket = ++latestWrite.current;
    savePreferences(remember).then(() => {
      if (ticket === latestWrite.current) setIssue(null);
    }).catch(() => {
      if (ticket === latestWrite.current) setIssue("Your rest preferences apply to this session. This device could not save them for next time.");
    });
  }, [setIssue]);
  const value = useMemo(() => ({ state, dispatch, preferenceStorageIssue: issue }), [state, dispatch, issue]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function usePlanner() {
  const v = useContext(Ctx);
  if (!v) throw new Error("usePlanner must be used inside PlannerProvider");
  return v;
}
