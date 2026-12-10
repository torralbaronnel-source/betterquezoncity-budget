import { queryOptions } from "@tanstack/react-query";

import portalConfig from "../../portal.config";
import { createClient } from "../api/client";
import type { DatasetKey } from "../config";
import { DEFAULT_API } from "../config";
import { loadGaa } from "./gaa";
import { resolveScope, type ScopeResult } from "./scope";

export const budgetClient = createClient(
  import.meta.env["VITE_API_BASE"] || portalConfig.api || DEFAULT_API,
);

const rootKey = () => ["budget", budgetClient.base] as const;
const queryDefaults = { staleTime: 5 * 60 * 1000, gcTime: 30 * 60 * 1000 } as const;

export const overviewQueryOptions = () =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "overview"],
    queryFn: () => budgetClient.overview(),
  });

export const scopeQueryOptions = () =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "scope"],
    queryFn: () => resolveScope(budgetClient, portalConfig),
  });

/** Every configured district plus every district served by an in-scope office. */
export function districtIds(scope: ScopeResult): string[] {
  const ids = new Set(portalConfig.scope.districts ?? []);
  for (const query of scope.queries) {
    for (const office of query.officeLens?.offices ?? []) {
      for (const district of office.districts) ids.add(district.id);
    }
  }
  return [...ids];
}

export const districtsQueryOptions = (scope: ScopeResult) =>
  districtsQueryOptionsForIds(districtIds(scope));

/** Districts query for an explicit id list (same query key shape as above). */
export function districtsQueryOptionsForIds(ids: string[]) {
  return queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "districts", ids],
    queryFn: async () => {
      const settled = await Promise.allSettled(ids.map((id) => budgetClient.district(id)));
      const fulfilled = settled.filter((s) => s.status === 'fulfilled').map((s) => s.value);
      if (!fulfilled.length) {
        const first = settled.find((s) => s.status === 'rejected');
        throw first && first.status === 'rejected' ? first.reason : new Error('No district data could be loaded.');
      }
      return fulfilled;
    },
  });
}

export const gaaQueryOptions = () =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "gaa"],
    queryFn: () => loadGaa(budgetClient, portalConfig),
  });

export const projectQueryOptions = (dataset: DatasetKey, id: string) =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "project", dataset, id],
    queryFn: () => budgetClient.project(dataset, id),
  });

export const documentsQueryOptions = () =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "documents"],
    queryFn: () => budgetClient.json<import("../api/types").Envelope<import("../api/types").BudgetDocument[]>>("/documents"),
  });

export const reconciliationQueryOptions = () =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "reconciliation"],
    queryFn: () => budgetClient.json<import("../api/types").Envelope<import("../api/types").ReconciliationCheck[]>>("/reconciliation"),
  });

export const datasetsQueryOptions = () =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "datasets"],
    queryFn: () => budgetClient.json<import("../api/types").Envelope<import("../api/types").DatasetCatalogue[]>>("/datasets"),
  });

export const openApiQueryOptions = () =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "openapi"],
    queryFn: () => budgetClient.json<import("../api/types").OpenApiSpec>("/api/v1/openapi.json"),
  });

export const nepOverviewQueryOptions = () =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "nep-overview"],
    queryFn: () => budgetClient.json<import("../api/types").NepEnvelope<import("../api/types").NepOverview>>("/api/v1/nep/2027"),
  });

/** NEP rollup rows for one department and dimension (operating_unit, region, …). */
export const nepRollupQueryOptions = (departmentId: string, dimension: string) =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "nep-rollup", departmentId, dimension],
    queryFn: async () => {
      // Follow next_cursor: DPWH operating units alone run past one page
      // (217 rows), and a silent truncation could drop a QC office.
      const path = `/api/v1/nep/2027/departments/${departmentId}/rollups/${dimension}`;
      const first = await budgetClient.json<import("../api/types").NepEnvelope<import("../api/types").NepRollupRow[]>>(path, { limit: 200 });
      const rows = [...first.data];
      let cursor = first.next_cursor;
      const seen = new Set<string>();
      while (cursor && !seen.has(cursor)) {
        seen.add(cursor);
        const page = await budgetClient.json<import("../api/types").NepEnvelope<import("../api/types").NepRollupRow[]>>(path, { limit: 200, cursor });
        if (!page.data.length) break;
        rows.push(...page.data);
        cursor = page.next_cursor;
      }
      return { ...first, data: rows };
    },
  });

export const datasetRegionsQueryOptions = (dataset: string) =>
  queryOptions({
    ...queryDefaults,
    queryKey: [...rootKey(), "dataset-regions", dataset],
    queryFn: () =>
      budgetClient.json<import("../api/types").Envelope<import("../api/types").DatasetRegions>>(`/datasets/${dataset}/regions`),
  });
