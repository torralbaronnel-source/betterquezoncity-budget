import { queryOptions } from "@tanstack/react-query";

import { budgetClient } from "./queries";

/**
 * Bicameral-conference data from the BetterGov Budget API (/api/v1/bicam/2027).
 *
 * The summary, recent changes and QC decided lines are pre-fetched at build
 * time into src/qc-data/qc-bicam-snapshot.json (scripts/fetch-portal-snapshot.mjs)
 * so opening /bicam makes 0 live API calls by default (live API fallback kept).
 * The conference report is final (Dec 2026), so there is no more 5-minute
 * polling: queries use a 30-minute staleTime and refetch only when stale.
 * The per-project line lookup stays live (one request per project page view)
 * with the same 30-minute staleTime and no polling.
 */

export interface BicamTotals {
  nep_php: number;
  house_php: number;
  senate_php: number;
  bicam_php: number;
}

export interface BicamDepartment {
  id: string;
  roman: string;
  name: string;
  volume: string;
  programmed: boolean;
  nep_php: number;
  house_php: number;
  senate_php: number;
  bicam_php: number;
  bicam_minus_house_php: number;
  bicam_minus_senate_php: number;
  decided: number;
  starting_version: string;
  url: string;
  api_url: string;
}

export interface BicamSummary {
  title: string;
  summary: string;
  totals: {
    programmed: BicamTotals;
    unprogrammed: BicamTotals;
    ceiling: {
      nep_programmed_php: number;
      bicam_programmed_php: number;
      under_ceiling_php: number;
      status: string;
    };
  };
  decided: { lines: number; last_decision_at: string | null };
  departments: BicamDepartment[];
}

interface BicamEnvelope<T> {
  meta: { notice?: string; last_decision_at?: string | null };
  data: T;
}

/** One department line/project row from the bicam department endpoint. */
export interface BicamRow {
  id: string;
  kind: string;
  agency?: string;
  headings?: string[];
  title?: string | null;
  house_title?: string | null;
  office?: string | null;
  region?: string | null;
  expense_class?: string | null;
  nep_php: number | null;
  house_php: number | null;
  senate_php: number | null;
  bicam_php: number | null;
  decided: boolean;
  decided_at: string | null;
}

export interface BicamChange {
  seq: number;
  at: string;
  item_id: string;
  department_id: string;
  department: string;
  what: string;
  change: string;
  bicam_php: number | null;
  previous_decision_php: number | null;
  nep_php: number | null;
  house_php: number | null;
  senate_php: number | null;
  url: string;
}

/** Departments whose lines can name Quezon City: DPWH (the two QC district
 * engineering offices) plus Health (HFEP) and Agriculture (FMR/NIA). */
const QC_DEPARTMENTS = [
  "department-of-public-works-and-highways",
  "department-of-health",
  "department-of-agriculture",
] as const;

interface BicamSnapshot {
  fetchedAt: string;
  summary: { summary: BicamSummary; notice: string };
  changes: BicamChange[];
  qcDecided: { rows: (BicamRow & { departmentId: string })[] };
}

let bicamSnapshotPromise: Promise<BicamSnapshot> | null = null;
function loadBicamSnapshot(): Promise<BicamSnapshot> {
  if (!bicamSnapshotPromise) {
    bicamSnapshotPromise = import("../qc-data/qc-bicam-snapshot.json")
      .then((m) => m.default as unknown as BicamSnapshot)
      .catch((err) => {
        bicamSnapshotPromise = null;
        throw err;
      });
  }
  return bicamSnapshotPromise;
}

async function fetchSummary(): Promise<{ summary: BicamSummary; notice: string }> {
  try {
    return (await loadBicamSnapshot()).summary;
  } catch {
    const env = await budgetClient.json<BicamEnvelope<BicamSummary>>("/api/v1/bicam/2027");
    return { summary: env.data, notice: env.meta.notice ?? "" };
  }
}

async function fetchChanges(limit = 100): Promise<BicamChange[]> {
  if (limit === 100) {
    try {
      return (await loadBicamSnapshot()).changes;
    } catch {
      /* snapshot missing - live fetch below */
    }
  }
  const env = await budgetClient.json<BicamEnvelope<BicamChange[]>>("/api/v1/bicam/2027/changes", { limit });
  return env.data ?? [];
}

/** Approved (decided) lines naming Quezon City, across the QC-relevant
 * departments. Project rows carry the HGAB project id (`dpwh:house-reading:N`)
 * so the page can link them to this portal's project pages. */
async function fetchQcDecided(): Promise<{ rows: (BicamRow & { departmentId: string })[] }> {
  try {
    return (await loadBicamSnapshot()).qcDecided;
  } catch {
    /* snapshot missing - live fetch below */
  }
  // All-or-nothing on purpose. A dropped department request used to be
  // flattened to [] and read as "no QC line decided", so an API failure
  // looked like a settled bicam. Let the section boundary show the failure
  // (and retry) instead of a false empty/partial result.
  const batches = await Promise.all(
    QC_DEPARTMENTS.map(async (dept) => {
      const env = await budgetClient.json<BicamEnvelope<{ rows: BicamRow[] }>>(
        `/api/v1/bicam/2027/departments/${dept}`,
        { decided: "true", q: "Quezon City", limit: 500 },
      );
      if (!Array.isArray(env.data?.rows)) {
        throw new Error(`Bicam department ${dept} did not return a rows array`);
      }
      return env.data.rows.map((r) => ({ ...r, departmentId: dept }));
    }),
  );
  return { rows: batches.flat() };
}

/** The conference report is final (Dec 2026): no polling; refetch only after 30 min. */
const BICAM_QUERY = { staleTime: 30 * 60 * 1000 } as const;

/** Reject a request that hangs (a stalled connection must not spin forever). */
function withTimeout<T>(p: Promise<T>, ms: number): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Bicam request timed out after ${ms} ms`)), ms);
    p.then(
      (v) => {
        clearTimeout(timer);
        resolve(v);
      },
      (e) => {
        clearTimeout(timer);
        reject(e);
      },
    );
  });
}

export const bicamSummaryQueryOptions = () =>
  queryOptions({ ...BICAM_QUERY, queryKey: ["bicam-2027-summary"], queryFn: fetchSummary });

export const bicamChangesQueryOptions = () =>
  queryOptions({ ...BICAM_QUERY, queryKey: ["bicam-2027-changes"], queryFn: () => fetchChanges(100) });

export const bicamQcDecidedQueryOptions = () =>
  queryOptions({ ...BICAM_QUERY, queryKey: ["bicam-2027-qc-decided"], queryFn: fetchQcDecided });

/** Maps a portal dataset to the budget department whose bicam rows can
 * contain it (the same departments as the QC scope). */
const DATASET_DEPARTMENTS: Record<string, string> = {
  dpwh: "department-of-public-works-and-highways",
  fmr: "department-of-agriculture",
  hfep: "department-of-health",
  nia: "department-of-agriculture",
};

/**
 * One project's conference line. There is no per-line bicam endpoint, so the
 * department listing is queried with the project title (server-side q filter)
 * and the row is matched by exact id (`<dataset>:<project id>`) - a similar
 * title is never accepted as the match. Returns null when no line matches.
 */
export function bicamProjectQueryOptions(dataset: string, projectId: string, title: string) {
  const departmentId = DATASET_DEPARTMENTS[dataset];
  return queryOptions({
    ...BICAM_QUERY,
    enabled: Boolean(departmentId && title),
    queryKey: ["bicam-2027-project", departmentId, projectId],
    queryFn: async () => {
      const target = `${dataset}:${projectId}`;
      const env = await withTimeout(
        budgetClient.json<BicamEnvelope<{ rows: BicamRow[] }>>(
          `/api/v1/bicam/2027/departments/${departmentId}`,
          { q: title.slice(0, 80), limit: 100 },
        ),
        30_000,
      );
      const rows = env.data?.rows;
      if (!Array.isArray(rows)) throw new Error("Bicam department did not return a rows array");
      return rows.find((r) => r.id === target) ?? null;
    },
  });
}
