import snapshot from '../../public/qc-data/qc-senate-2027.json';

/**
 * Senate Committee Report FY2027 lines for the Quezon City scope, snapshotted
 * at build time by scripts/fetch-senate-qc.mjs from the BetterGov Senate
 * parquet files (budget-assets.bettergov.ph/senate/2027). The Budget API has
 * no Senate endpoints, so this static snapshot is the portal's Senate data.
 * Committee-report stage (Nov 2026) — not enacted; amounts are compared per
 * version, never added across versions.
 */
export interface SenateRow {
  dataset: string;
  id: string;
  house_id: string | null;
  status: string;
  title: string;
  hb_title: string | null;
  renamed: boolean;
  region: string | null;
  office: string | null;
  program: string | null;
  pap: string | null;
  nep_php: number | null;
  house_php: number | null;
  senate_php: number;
  change_php: number;
  house_page: number | null;
  senate_page: number | null;
  matched_by: string | null;
}

export interface SenateSnapshot {
  fetchedAt: string;
  source: Record<string, string>;
  manifest: string;
  note: string;
  rows: SenateRow[];
}

export const SENATE = snapshot as unknown as SenateSnapshot;

const BY_KEY = new Map<string, SenateRow>();
for (const row of SENATE.rows) {
  if (row.house_id) BY_KEY.set(`${row.dataset}:${row.house_id}`, row);
  BY_KEY.set(`${row.dataset}:${row.id}`, row);
}

export function senateForProject(dataset: string, id: string): SenateRow | null {
  return BY_KEY.get(`${dataset}:${id}`) ?? null;
}

export const SENATE_STATUS_LABELS: Record<string, string> = {
  cut: 'Removed in the Senate committee report',
  reduced: 'Reduced in the Senate committee report',
  raised: 'Raised in the Senate committee report',
  renamed: 'Renamed, amount unchanged',
  unchanged: 'Same amount in the Senate committee report',
  nep_only: 'In the NEP only — not in the House bill or Senate report',
};

const ANNEX_PDF: Record<string, string> = {
  dpwh: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-cr-annex-a4.pdf',
  fmr: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-cr-annex-a1.pdf',
  hfep: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-cr-annex-a2.pdf',
  nia: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-cr-annex-a3.pdf',
};

export function senatePdfUrl(dataset: string, page: number | null): string | null {
  const base = ANNEX_PDF[dataset];
  if (!base) return null;
  return page != null ? `${base}#page=${page}` : base;
}

export function senateSnapshotDate(): string {
  const d = new Date(SENATE.fetchedAt);
  return Number.isNaN(d.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium' }).format(d);
}
