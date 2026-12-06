import { onlineManager, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo } from "react";
import type { Place } from "../../../shared/contracts";
import { buildGroups, buildPlaceContext } from "../../../shared/areas";
import { bundledCatalog, fetchComparison, fetchPlaces, REGION_ID } from "../../services/outingApi";
import type { CatalogResult } from "../../services/outingApi";
import type { Submitted } from "./PlannerContext";

// No account yet: personal query keys carry this owner so they can be dropped on identity change.
export const OWNER = "this-phone";

export function useCatalog() {
  const q = useQuery<CatalogResult>({
    queryKey: ["catalog", REGION_ID],
    networkMode: "always",
    queryFn: ({ signal }) => fetchPlaces(signal),
    // Show the genuine bundled catalog immediately while checking the service.
    placeholderData: () => ({ catalog: bundledCatalog(), serviceIssue: null }),
    staleTime: (query) => query.state.data?.serviceIssue ? 0 : 10 * 60 * 1000,
    // Offline fallback must not remain a successful cached response for ten minutes.
    refetchInterval: (query) => query.state.data?.serviceIssue ? 15_000 : false,
  });
  const placesById = useMemo(
    () => new Map<string, Place>((q.data?.catalog.places ?? []).map((p) => [p.id, p])),
    [q.data],
  );
  const placeContext = useMemo(
    () => buildPlaceContext(q.data?.catalog.places ?? [], q.data?.catalog.areas ?? []),
    [q.data],
  );
  const groups = useMemo(() => buildGroups(q.data?.catalog.places ?? [], q.data?.catalog.areas ?? []), [q.data]);
  return {
    ...q,
    catalog: q.data?.catalog ?? null,
    serviceIssue: q.data?.serviceIssue ?? null,
    placesById,
    placeContext,
    groups,
  };
}

export const comparisonKey = (submitted: Submitted | null) =>
  ["comparison", OWNER, submitted?.requestId, submitted?.originId, submitted?.destinationId] as const;

export function useComparison(submitted: Submitted | null) {
  const cache = useQueryClient();
  return useQuery({
    // The request identifier is part of the key, so a late response for an earlier destination can
    // never replace the current draft's result.
    queryKey: comparisonKey(submitted),
    enabled: submitted !== null,
    networkMode: "always",
    queryFn: ({ signal }) => {
      const data = cache.getQueryData<CatalogResult>(["catalog", REGION_ID]);
      return fetchComparison(
        {
          requestId: submitted!.requestId,
          origin: { placeId: submitted!.originId },
          destination: { placeId: submitted!.destinationId },
          prefs: submitted!.prefs,
        },
        signal, { catalog: data?.catalog, preferDownloaded: !!data?.serviceIssue || !onlineManager.isOnline() },
      );
    },
    // Explicit Retry only: failures must not multiply provider calls.
    retry: false,
    staleTime: 15 * 60 * 1000,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
  });
}
