import snapshot from '../qc-data/qc-senate-2027.json';

/**
 * Senate FY2027 lines for the Quezon City scope, snapshotted at build time
 * by scripts/fetch-senate-qc.mjs from the BetterGov Senate parquet files
 * (budget-assets.bettergov.ph/senate/2027), both versions: the Committee
 * Report (`cr`, Nov 2026) and second reading for third reading (`r2`,
 * Dec 2026). The Budget API has no Senate endpoints, so this static
 * snapshot is the portal's Senate data. Neither version is enacted;
 * amounts are compared per version, never added across versions.
 */
export type SenateVersion = 'cr' | 'r2';

export const SENATE_VERSIONS: { key: SenateVersion; label: string; date: string }[] = [
  { key: 'r2', label: 'Second reading, for third reading', date: 'December 2026' },
  { key: 'cr', label: 'Committee report', date: 'November 2026' },
];

export interface SenateRow {
  dataset: string;
  /** Snapshot vintage: rows before versioning default to the committee report. */
  version?: SenateVersion;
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
  const v = row.version ?? 'cr';
  if (row.house_id) BY_KEY.set(`${v}:${row.dataset}:${row.house_id}`, row);
  BY_KEY.set(`${v}:${row.dataset}:${row.id}`, row);
}

export function senateForProject(dataset: string, id: string, version: SenateVersion = 'cr'): SenateRow | null {
  return BY_KEY.get(`${version}:${dataset}:${id}`) ?? null;
}

/** Rows of one Senate version (older snapshots without `version` are `cr`). */
export function senateRows(version: SenateVersion): SenateRow[] {
  return SENATE.rows.filter((r) => (r.version ?? 'cr') === version);
}

export const SENATE_STATUS_LABELS: Record<string, string> = {
  cut: 'Removed in the Senate committee report',
  reduced: 'Reduced in the Senate committee report',
  raised: 'Raised in the Senate committee report',
  added: 'Added in Senate second reading',
  renamed: 'Renamed, amount unchanged',
  unchanged: 'Same amount in the Senate committee report',
  untouched: 'Same amount — not touched by the Senate',
  nep_only: 'In the NEP only — not in the House bill or Senate report',
};

const ANNEX_PDF: Record<SenateVersion, Record<string, string>> = {
  cr: {
    dpwh: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-cr-annex-a4.pdf',
    fmr: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-cr-annex-a1.pdf',
    hfep: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-cr-annex-a2.pdf',
    nia: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-cr-annex-a3.pdf',
  },
  r2: {
    dpwh: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-r2-annex-a5.pdf',
    fmr: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-r2-annex-a1.pdf',
    hfep: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-r2-annex-a3.pdf',
    nia: 'https://budget-assets.bettergov.ph/senate/2027/pdf/senate-r2-annex-a4.pdf',
  },
};

export function senatePdfUrl(dataset: string, page: number | null, version: SenateVersion = 'cr'): string | null {
  const base = ANNEX_PDF[version]?.[dataset];
  if (!base) return null;
  return page != null ? `${base}#page=${page}` : base;
}

/** Senate rows as CSV, exact pesos, for researchers. */
export function senateCsv(rows: readonly SenateRow[]): string {
  const cell = (v: string | number | null) => {
    const s = String(v ?? '');
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['version', 'program', 'id', 'house_id', 'title', 'office', 'status', 'nep_php', 'house_php', 'senate_php', 'change_php', 'senate_page', 'house_page'];
  const lines = [head.join(',')];
  for (const r of rows) {
    lines.push(
      [r.version ?? 'cr', r.dataset, r.id, r.house_id, r.title || r.hb_title, r.office, r.status, r.nep_php, r.house_php, r.senate_php, r.change_php, r.senate_page, r.house_page].map(cell).join(','),
    );
  }
  return lines.join('\r\n') + '\r\n';
}

export function senateSnapshotDate(): string {
  const d = new Date(SENATE.fetchedAt);
  return Number.isNaN(d.getTime())
    ? '—'
    : new Intl.DateTimeFormat('en-PH', { dateStyle: 'medium' }).format(d);
}
