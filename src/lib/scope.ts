/**
 * Turns the config's scope into the portal's list of projects.
 *
 * A project is in the portal for one or more stated reasons, and every row
 * carries them, so a reader can see why it is here:
 * - "office": the documents list it under one of the scope's DPWH offices;
 * - "place": its title names one of the scope's places.
 * The same line found by several queries appears once, with every reason.
 *
 * Nothing is computed that the API does not publish: amounts, statuses and
 * labels are the API's, row for row.
 */
import { DATASET_KEYS, type DatasetKey, type Exclusion, type PortalConfig } from '../config';
import type { Client, Params } from '../api/client';
import type { BridgeGroup, Disclaimer, Meta, OfficeLens, ProjectRow } from '../api/types';
import { BRIDGE_GROUPS } from '../api/types';
import { onlyInsideWords } from './match';

export type Reason =
  | { kind: 'office'; label: string }
  | { kind: 'place'; label: string };

export interface ScopedProject extends ProjectRow {
  /** `<dataset>:<id>`, the key exclusions and reports use. */
  key: string;
  reasons: Reason[];
}

export interface QueryReport {
  kind: Reason['kind'];
  label: string;
  dataset: DatasetKey;
  params: Params;
  /** Place queries: kept to this region key, plus rows that give no region. */
  region?: string;
  /** Rows the API returned. */
  total: number;
  /** Rows kept (after the whole-word and region rules). */
  kept: number;
  /** Place queries: titles left out because the place's words are only part of longer words. */
  partial: string[];
  truncated: boolean;
  /** The API request, for anyone who wants to check the list. */
  api: string;
  officeLens?: OfficeLens;
  /** The query itself failed; the portal shows the rest and says so. */
  failed?: boolean;
}

export interface ScopeResult {
  projects: ScopedProject[];
  excluded: { exclusion: Exclusion; project: ScopedProject | null }[];
  queries: QueryReport[];
  /** Every disclaimer the API attached to the responses used, verbatim, in order. */
  disclaimers: Disclaimer[];
  meta: Meta;
}

export const projectKey = (dataset: string, id: string) => `${dataset}:${id}`;

export async function resolveScope(client: Client, config: PortalConfig): Promise<ScopeResult> {
  const { offices = [], places = [] } = config.scope;
  const exclude = (config.scope.exclude ?? []).filter((e) => !e.key.startsWith('gaa:'));

  type Job = { kind: Reason['kind']; label: string; dataset: DatasetKey; params: Params; region?: string };
  const jobs: Job[] = [
    ...offices.map((office): Job => ({ kind: 'office', label: office, dataset: 'dpwh', params: { office } })),
    // The region is applied here, not by the API: some lists (irrigation) give
    // no region at all, and the API's region filter would drop every such row.
    // A row with no region cannot be ruled out by region, so it stays.
    ...places.flatMap((p) =>
      (p.datasets ?? DATASET_KEYS).map((dataset): Job => ({
        kind: 'place',
        label: p.label,
        dataset,
        // An empty q would be dropped by the client and match everything.
        params: { q: p.q && p.q.trim() ? p.q : p.label },
        ...(p.region ? { region: p.region } : {}),
      })),
    ),
  ];

  // One failed query must not take down the portal: settle all, keep the rest.
  const settled = await Promise.allSettled(jobs.map((j) => client.allProjects(j.dataset, j.params)));

  const byKey = new Map<string, ScopedProject>();
  const queries: QueryReport[] = [];
  const disclaimers = new Map<string, Disclaimer>();
  let meta: Meta | null = null;

  for (const [i, job] of jobs.entries()) {
    const outcome = settled[i];
    if (!outcome || outcome.status === 'rejected') {
      queries.push({
        kind: job.kind,
        label: job.label,
        dataset: job.dataset,
        params: job.params,
        ...(job.region ? { region: job.region } : {}),
        total: 0,
        kept: 0,
        partial: [],
        truncated: false,
        api: client.href(`/datasets/${job.dataset}/projects`, job.params),
        failed: true,
      });
      continue;
    }
    const { list, rows: fetched, truncated } = outcome.value;
    // The API's q also matches inside words; a place query leaves those rows out.
    const q = job.kind === 'place' ? String(job.params['q']) : null;
    const inside = (r: ProjectRow) => q != null && onlyInsideWords(q, r.title, r.program, r.pap, r.region, r.office);
    const named = fetched.filter((r) => !inside(r));
    const partial = fetched.filter(inside).map((r) => r.title);
    const rows = job.region ? named.filter((r) => r.region_key == null || r.region_key === job.region) : named;
    meta ??= list.meta;
    for (const d of list.disclaimers) if (!disclaimers.has(d.id)) disclaimers.set(d.id, d);
    queries.push({
      kind: job.kind,
      label: job.label,
      dataset: job.dataset,
      params: job.params,
      ...(job.region ? { region: job.region } : {}),
      total: list.data.total,
      kept: rows.length,
      partial,
      truncated,
      api: client.href(`/datasets/${job.dataset}/projects`, job.params),
      ...(list.data.office_lens ? { officeLens: list.data.office_lens } : {}),
    });
    for (const row of rows) {
      const key = projectKey(row.dataset, row.id);
      const reason: Reason = { kind: job.kind, label: job.label };
      const seen = byKey.get(key);
      if (!seen) byKey.set(key, { ...row, key, reasons: [reason] });
      else if (!seen.reasons.some((r) => r.kind === reason.kind && r.label === reason.label)) seen.reasons.push(reason);
    }
  }

  // The disclaimers that apply to every page come first, office ones after,
  // so a list that starts with the general one reads naturally.
  const ordered = [...disclaimers.values()].sort((a, b) => Number(a.id === 'disclaimer-offices') - Number(b.id === 'disclaimer-offices'));

  const excludedKeys = new Map(exclude.map((e) => [e.key, e]));
  const excluded = exclude.map((exclusion) => ({ exclusion, project: byKey.get(exclusion.key) ?? null }));
  const projects = [...byKey.values()].filter((p) => !excludedKeys.has(p.key)).sort(byHouseThenNep);

  if (!meta) {
    // No queries ran (an empty scope): still return the API's meta for the footer.
    meta = (await client.overview()).meta;
  }
  return { projects, excluded, queries, disclaimers: ordered, meta };
}

function byHouseThenNep(a: ProjectRow, b: ProjectRow): number {
  return (b.house_php ?? -1) - (a.house_php ?? -1) || (b.nep_php ?? -1) - (a.nep_php ?? -1) || a.title.localeCompare(b.title);
}

export interface Cell { rows: number; nep_php: number; house_php: number }

export interface Summary {
  rows: number;
  /** Per version: rows that have an amount in it, and the sum. Never added across versions. */
  nep: { rows: number; php: number };
  house: { rows: number; php: number };
  groups: Record<BridgeGroup, Cell>;
  /** Unconfirmed matches (fuzzy or ambiguous pairings) among the rows. */
  unconfirmed: number;
  byDataset: Partial<Record<DatasetKey, Cell>>;
}

const emptyCell = (): Cell => ({ rows: 0, nep_php: 0, house_php: 0 });

export function summarise(rows: readonly ProjectRow[]): Summary {
  const s: Summary = {
    rows: rows.length,
    nep: { rows: 0, php: 0 },
    house: { rows: 0, php: 0 },
    groups: Object.fromEntries(BRIDGE_GROUPS.map((g) => [g, emptyCell()])) as Record<BridgeGroup, Cell>,
    unconfirmed: 0,
    byDataset: {},
  };
  for (const r of rows) {
    if (r.nep_php != null) { s.nep.rows++; s.nep.php += r.nep_php; }
    if (r.house_php != null) { s.house.rows++; s.house.php += r.house_php; }
    if (r.held) s.unconfirmed++;
    const g = s.groups[r.bridge_group] ?? (s.groups[r.bridge_group] = emptyCell());
    g.rows++;
    g.nep_php += r.nep_php ?? 0;
    g.house_php += r.house_php ?? 0;
    const d = s.byDataset[r.dataset] ?? (s.byDataset[r.dataset] = emptyCell());
    d.rows++;
    d.nep_php += r.nep_php ?? 0;
    d.house_php += r.house_php ?? 0;
  }
  return s;
}
