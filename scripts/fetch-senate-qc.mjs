/**
 * Build-time snapshot of Senate FY2027 lines for the Quezon City scope only,
 * both published versions: the Committee Report (Nov 2026) and the
 * second-reading amendments (Dec 2026). The BetterGov Budget API has no
 * Senate endpoints (OpenAPI checked); Senate desk data is published as
 * parquet files on the budget-assets host. This script downloads them,
 * keeps only QC-scoped rows (the two QC district engineering offices, plus
 * whole-word "Quezon City" titles in NCR/no-region rows — the same scope
 * rule as portal.config.ts), tags each row with its version (`cr`/`r2`),
 * and writes src/qc-data/qc-senate-2027.json, imported by src/lib/senate.ts.
 *
 * Runs as part of `prebuild`. On network failure it keeps the committed
 * snapshot (warning) so builds never break offline; with no snapshot at all
 * it fails the build.
 */
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { asyncBufferFromUrl, parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outPath = join(root, 'src', 'qc-data', 'qc-senate-2027.json');

const QC_OFFICES = [
  'Quezon City 1st District Engineering Office',
  'Quezon City 2nd District Engineering Office',
];

const DATASETS = ['dpwh', 'fmr', 'hfep', 'nia'];
const ASSETS = 'https://budget-assets.bettergov.ph/senate/2027';

const qcWord = /(?<![A-Za-z0-9])Quezon City(?![A-Za-z0-9])/i;

function inScope(row) {
  if (row.office && QC_OFFICES.includes(row.office)) return true;
  const regionOk = !row.region || row.region === 'NCR';
  if (!regionOk) return false;
  return qcWord.test(row.title ?? '') || qcWord.test(row.hb_title ?? '');
}

const KEEP = [
  'id', 'house_id', 'status', 'title', 'hb_title', 'renamed', 'region', 'office',
  'program', 'pap', 'nep_php', 'house_php', 'senate_php', 'change_php',
  'house_page', 'senate_page', 'matched_by', 'listed',
];

let rows = [];
const sources = {};
const failures = [];
for (const version of [
  { key: 'cr', base: ASSETS },
  { key: 'r2', base: `${ASSETS}/r2` },
]) {
  for (const ds of DATASETS) {
    const url = `${version.base}/${ds}/projects.parquet`;
    sources[`${version.key}:${ds}`] = url;
    try {
      const file = await asyncBufferFromUrl({ url });
      const objects = await parquetReadObjects({ file, compressors });
      const kept = objects.filter(inScope).map((o) => {
        const row = { dataset: ds, version: version.key };
        for (const k of KEEP) {
          const v = o[k] ?? null;
          row[k] = typeof v === 'bigint' ? Number(v) : v;
        }
        return row;
      });
      rows = rows.concat(kept);
      console.log(`senate snapshot: ${version.key}/${ds} — ${objects.length} rows, ${kept.length} QC-scoped`);
    } catch (err) {
      failures.push(`${version.key}/${ds}: ${err.message}`);
      console.warn(`senate snapshot: ${version.key}/${ds} FAILED (${err.message})`);
    }
  }
}

// Sanity floor: QC DPWH rows per version should be in the hundreds; a
// near-empty fetch means the upstream shape changed — never overwrite.
for (const v of ['cr', 'r2']) {
  const n = rows.filter((r) => r.version === v && r.dataset === 'dpwh').length;
  if (n < 100) failures.push(`${v}/dpwh: only ${n} QC rows (floor 100)`);
}

if (failures.length) {
  if (existsSync(outPath)) {
    console.warn(`senate snapshot: failures (${failures.join('; ')}) — keeping committed snapshot`);
    process.exit(0);
  }
  throw new Error(`senate snapshot: failures (${failures.join('; ')}) and no existing snapshot`);
}

mkdirSync(dirname(outPath), { recursive: true });
const snapshot = {
  fetchedAt: new Date().toISOString(),
  source: sources,
  manifest: `${ASSETS}/manifest.json`,
  note: 'Senate versions of HB 10858 (FY2027 GAB), QC scope only: Committee Report (Nov 2026) and second reading, for third reading (Dec 2026). Committee-report/second-reading stage — not enacted; bicameral conference follows. Amounts compared per version, never added.',
  rows,
};
writeFileSync(`${outPath}.tmp`, JSON.stringify(snapshot));
renameSync(`${outPath}.tmp`, outPath);
console.log(`senate snapshot: wrote ${rows.length} QC rows -> src/qc-data/qc-senate-2027.json`);
