/**
 * Build-time snapshot of national Project Reviewer data for the Quezon City
 * DPWH scope only. Sources (both unofficial/undocumented, fetched
 * server-side where CORS does not apply):
 * - budget-assets…/hgab/2027/documents/review.json — the reviewer's project
 *   dataset: rows are [traceKey, apiId, title, officeIdx, regionIdx,
 *   programIdx, amount, flagIdxs, …, docsFound, redFlagCount, …], with
 *   offices/regions/programs/flags/named_types dictionaries alongside.
 *   apiId ("house-reading:N" / "stage:N") joins directly to Budget API rows.
 * - budget.bettergov.ph/api/hgab/2027/reviews/status — member review
 *   statuses keyed by the same traceKey (no CORS, no OpenAPI entry).
 * Kept rows: listed under either QC DEO, or Central Office rows naming
 * Quezon City whole-word in NCR (the portal's scope rule).
 *
 * Runs as part of `prebuild` (after the Senate snapshot). On any failure it
 * keeps the committed snapshot (warning) so builds never break offline;
 * with no snapshot at all it fails the build.
 */
import { existsSync, mkdirSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outPath = join(root, 'src', 'qc-data', 'qc-reviews.json');
// Slim member-review status asset, served statically and fetched lazily by
// /review: QC-scope statuses by trace + precomputed national verdict totals.
const publicPath = join(root, 'public', 'qc-data', 'qc-reviews-status.json');

const REVIEW_JSON = 'https://budget-assets.bettergov.ph/hgab/2027/documents/review.json';
const STATUS_API = 'https://budget.bettergov.ph/api/hgab/2027/reviews/status';
const QC_OFFICES = new Set([
  'Quezon City 1st District Engineering Office',
  'Quezon City 2nd District Engineering Office',
]);
const qcWord = /(?<![A-Za-z0-9])Quezon City(?![A-Za-z0-9])/i;

async function fetchJson(url) {
  const res = await fetch(url, { headers: { accept: 'application/json', 'user-agent': 'qc-budget-portal-build' } });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

let snapshot;
try {
  const [review, status] = await Promise.all([fetchJson(REVIEW_JSON), fetchJson(STATUS_API)]);
  const flags = review.flags ?? [];
  const offices = review.offices ?? [];
  const regions = review.regions ?? [];
  const ncrIdx = regions.indexOf('National Capital Region');
  const memberByTrace = status?.data ?? {};

  const rows = [];
  for (const r of review.rows ?? []) {
    const [trace, apiId, title, officeIdx, regionIdx, , amount, flagIdxs, , docsFound, redFlagCount] = r;
    const office = offices[officeIdx]?.name ?? null;
    const isQcDeo = QC_OFFICES.has(office);
    const isCentralQc =
      office === 'Central Office' && (regionIdx === ncrIdx || regionIdx == null) && qcWord.test(title ?? '');
    if (!isQcDeo && !isCentralQc) continue;
    const member = memberByTrace[trace] ?? null;
    rows.push({
      trace,
      apiId,
      title,
      office,
      region: regions[regionIdx] ?? null,
      amount: amount ?? null,
      flags: (flagIdxs ?? []).map((i) => flags[i]).filter(Boolean).map((f) => ({ code: f.code, label: f.label, family: f.family })),
      docsFound: docsFound ?? 0,
      redFlagCount: redFlagCount ?? 0,
      member: member
        ? {
            status: member.status,
            reviews: member.reviews,
            verdict: member.verdict ?? null,
            verdicts: member.verdicts ?? null,
            updatedAt: member.updated_at ?? null,
          }
        : null,
    });
  }

  if (rows.length < 100) throw new Error(`only ${rows.length} QC reviewer rows (floor 100)`);

  snapshot = {
    fetchedAt: new Date().toISOString(),
    source: { reviewJson: REVIEW_JSON, statusApi: STATUS_API },
    reviewBuiltAt: review.built_at ?? null,
    statusGeneratedAt: status?.meta?.generated_at ?? null,
    namedTypes: review.named_types ?? [],
    note: 'National Project Reviewer rows + member review statuses for the QC DPWH scope, snapshotted at build time. The status endpoint is undocumented and may change; member verdicts are other reviewers’ assessments, not findings.',
    rows,
  };
  console.log(`reviews snapshot: ${rows.length} QC rows (${rows.filter((r) => r.member).length} with member reviews)`);

  // Slim status asset for /review: per-project statuses for QC traces only,
  // plus national verdict totals precomputed here. The full national map
  // (~2 MB, ~20k projects) was downloaded and parsed client-side just to
  // look up ~150 QC traces and sum three counters.
  const allData = status?.data ?? {};
  const verdictTotals = { satisfactory: 0, needs_attention: 0, needs_immediate_attention: 0 };
  for (const m of Object.values(allData)) {
    if (m?.verdicts) {
      verdictTotals.satisfactory += m.verdicts.satisfactory ?? 0;
      verdictTotals.needs_attention += m.verdicts.needs_attention ?? 0;
      verdictTotals.needs_immediate_attention += m.verdicts.needs_immediate_attention ?? 0;
    }
  }
  const qcData = {};
  for (const r of rows) {
    const m = allData[r.trace];
    if (m) {
      qcData[r.trace] = {
        status: m.status,
        reviews: m.reviews,
        verdict: m.verdict ?? null,
        verdicts: m.verdicts ?? null,
        updatedAt: m.updated_at ?? m.updatedAt ?? null,
      };
    }
  }
  const slimStatus = {
    fetchedAt: snapshot.fetchedAt,
    meta: status?.meta ?? null,
    totals: { verdicts: verdictTotals },
    data: qcData,
  };
  mkdirSync(dirname(publicPath), { recursive: true });
  writeFileSync(`${publicPath}.tmp`, JSON.stringify(slimStatus));
  renameSync(`${publicPath}.tmp`, publicPath);
  console.log(
    `reviews snapshot: slim status map -> ${Object.keys(qcData).length} QC projects ` +
      `(national totals from ${Object.keys(allData).length})`,
  );
} catch (err) {
  if (existsSync(outPath)) {
    console.warn(`reviews snapshot: FAILED (${err.message}) — keeping committed snapshot`);
    process.exit(0);
  }
  throw new Error(`reviews snapshot: ${err.message} and no existing snapshot`);
}

mkdirSync(dirname(outPath), { recursive: true });
writeFileSync(`${outPath}.tmp`, JSON.stringify(snapshot));
renameSync(`${outPath}.tmp`, outPath);
console.log(`reviews snapshot: wrote ${snapshot.rows.length} QC rows -> src/qc-data/qc-reviews.json`);
