/**
 * Build-time snapshot of the data this portal used to fetch live from the
 * BetterGov.ph Budget API on every SSR request / page view.
 *
 * Why: the root loader alone made ~13 API calls (overview + scope + 6
 * districts) per cold SSR request, the GAA pages ~39 (every one of the 38
 * departments searched for "Quezon City"), and the Bicam page 5 more. This
 * script pulls them ONCE and writes static JSON under src/qc-data/ which the
 * portal reads first (src/lib/queries.ts, src/lib/bicam.ts,
 * scripts/generate-sitemap.mjs), cutting BetterGovPH API reads to ~0 for
 * auto-loaded views. User-initiated lookups (hearing searches, project
 * details, per-project Bicam line) stay live with 30-min/24-h caching.
 *
 * Sections (mirrors the app logic in src/lib/scope.ts, src/lib/gaa.ts,
 * src/lib/bicam.ts):
 * - qc-root-snapshot.json  : overview + resolved scope + the six district cards
 * - qc-gaa-snapshot.json   : every QC-named GAA program family (all departments)
 * - qc-bicam-snapshot.json : bicam summary, recent changes, QC decided lines
 *
 * Runs in prebuild. Fresh snapshots (< 20 h old) are skipped unless --force,
 * so CI builds and rapid deploys make 0 API calls. On failure the last good
 * snapshot is kept (warning); a missing snapshot fails the build.
 *
 * Scope config is mirrored from portal.config.ts - keep in sync if the portal
 * scope changes (same note as scripts/generate-sitemap.mjs).
 */
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const OUT_DIR = join(root, 'src', 'qc-data');
const BASE = 'https://budget.bettergov.ph';
const ROOT_HGAB = '/api/v1/hgab/2027';
const UA = 'BetterQuezonCityBudget/0.1 (build snapshot; https://budget.betterquezoncity.org)';

const FORCE = process.argv.includes('--force');
const FRESH_MS = 20 * 60 * 60 * 1000;

// --- mirrored from portal.config.ts (keep in sync) ---
const QC_OFFICES = [
  'Quezon City 1st District Engineering Office',
  'Quezon City 2nd District Engineering Office',
];
const QC_DISTRICTS = [
  'leg:quezon-city:1st', 'leg:quezon-city:2nd', 'leg:quezon-city:3rd',
  'leg:quezon-city:4th', 'leg:quezon-city:5th', 'leg:quezon-city:6th',
];
const PLACES = [{ label: 'Quezon City', q: 'Quezon City', region: 'NCR' }];
const EXCLUDE_2027 = [
  {
    key: 'dpwh:house-reading:6319',
    reason:
      'The House bill lists this line (PHP 25M, page 458) under the Quezon City 2nd DEO with region NCR, but its title says Barangay Ibabang Talim, Lucena City - Lucena is in Quezon province (Region IV-A), not Quezon City. The office and region in the source look wrong, so the line is left out rather than shown as QC money. Kept on the About page with this reason until the source is corrected.',
  },
];
const EXCLUDE_GAA = [];

const DATASETS = ['dpwh', 'fmr', 'hfep', 'nia'];
const PAGE_SIZE = 200;
const MAX_ROWS_PER_QUERY = 4000;
const GAA_PAGE_SIZE = 500;
const MAX_GAA_PROGRAMS = 6000;
const BICAM_QC_DEPARTMENTS = [
  'department-of-public-works-and-highways',
  'department-of-health',
  'department-of-agriculture',
];

// --- helpers mirrored from src/api/client.ts + src/lib/match.ts ---
function href(path, params = {}) {
  const url = new URL(path.startsWith('/api/') ? path : ROOT_HGAB + path, `${BASE}/`);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
  }
  return url.toString();
}

async function json(path, params = {}) {
  const url = href(path, params);
  let lastErr;
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { accept: 'application/json', 'user-agent': UA },
        signal: AbortSignal.timeout(60000),
      });
      if (!res.ok) throw new Error(`${res.status} ${res.statusText} for ${url}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (attempt < 3) await new Promise((r) => setTimeout(r, 500 * attempt));
    }
  }
  throw lastErr;
}

const fold = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
function onlyInsideWords(q, ...texts) {
  const text = fold(texts.filter(Boolean).join('\n'));
  return fold(q)
    .split(/\s+/)
    .filter(Boolean)
    .some((word) => {
      const whole = new RegExp(`(?<![\\p{L}\\p{N}])${word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?![\\p{L}\\p{N}])`, 'u');
      return text.includes(word) && !whole.test(text);
    });
}

const projectKey = (dataset, id) => `${dataset}:${id}`;
const gaaKey = (famKey) => `gaa:${famKey}`;

function byHouseThenNep(a, b) {
  return (b.house_php ?? -1) - (a.house_php ?? -1) || (b.nep_php ?? -1) - (a.nep_php ?? -1) || a.title.localeCompare(b.title);
}

// --- scope (src/lib/scope.ts) ---
async function allProjects(dataset, filters) {
  const path = `/datasets/${dataset}/projects`;
  const first = await json(path, { ...filters, limit: PAGE_SIZE, offset: 0 });
  const total = Math.min(first.data?.total ?? 0, MAX_ROWS_PER_QUERY);
  const rows = [...(first.data?.rows ?? [])];
  const offsets = [];
  for (let o = PAGE_SIZE; o < total; o += PAGE_SIZE) offsets.push(o);
  for (let i = 0; i < offsets.length; i += 4) {
    const batch = await Promise.all(offsets.slice(i, i + 4).map((offset) => json(path, { ...filters, limit: PAGE_SIZE, offset })));
    for (const p of batch) rows.push(...(p.data?.rows ?? []));
  }
  return { list: first, rows, truncated: (first.data?.total ?? 0) > MAX_ROWS_PER_QUERY };
}

async function buildScope() {
  const jobs = [
    ...QC_OFFICES.map((office) => ({ kind: 'office', label: office, dataset: 'dpwh', params: { office } })),
    ...PLACES.flatMap((p) =>
      DATASETS.map((dataset) => ({
        kind: 'place',
        label: p.label,
        dataset,
        params: { q: p.q && p.q.trim() ? p.q : p.label },
        ...(p.region ? { region: p.region } : {}),
      })),
    ),
  ];
  const settled = await Promise.allSettled(jobs.map((j) => allProjects(j.dataset, j.params)));
  const byKey = new Map();
  const queries = [];
  const disclaimers = new Map();
  let meta = null;

  for (const [i, job] of jobs.entries()) {
    const outcome = settled[i];
    if (!outcome || outcome.status === 'rejected') {
      throw new Error(`scope query ${job.dataset} ${job.label} failed: ${outcome?.reason?.message ?? 'unknown'}`);
    }
    const { list, rows: fetched, truncated } = outcome.value;
    const q = job.kind === 'place' ? String(job.params.q) : null;
    const inside = (r) => q != null && onlyInsideWords(q, r.title, r.program, r.pap, r.region, r.office);
    const named = fetched.filter((r) => !inside(r));
    const partial = fetched.filter(inside).map((r) => r.title);
    const rows = job.region ? named.filter((r) => r.region_key == null || r.region_key === job.region) : named;
    meta ??= list.meta;
    for (const d of list.disclaimers ?? []) if (!disclaimers.has(d.id)) disclaimers.set(d.id, d);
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
      api: href(`/datasets/${job.dataset}/projects`, job.params),
      ...(list.data.office_lens ? { officeLens: list.data.office_lens } : {}),
    });
    for (const row of rows) {
      const key = projectKey(row.dataset, row.id);
      const reason = { kind: job.kind, label: job.label };
      const seen = byKey.get(key);
      if (!seen) byKey.set(key, { ...row, key, reasons: [reason] });
      else if (!seen.reasons.some((r) => r.kind === reason.kind && r.label === reason.label)) seen.reasons.push(reason);
    }
  }

  const ordered = [...disclaimers.values()].sort(
    (a, b) => Number(a.id === 'disclaimer-offices') - Number(b.id === 'disclaimer-offices'),
  );
  const excludedKeys = new Set(EXCLUDE_2027.map((e) => e.key));
  const excluded = EXCLUDE_2027.map((exclusion) => ({ exclusion, project: byKey.get(exclusion.key) ?? null }));
  const projects = [...byKey.values()].filter((p) => !excludedKeys.has(p.key)).sort(byHouseThenNep);
  return { projects, excluded, queries, disclaimers: ordered, meta };
}

async function buildRoot() {
  // overview
  const overview = await json(`${ROOT_HGAB}`, {});
  // districts (6 cards)
  const districts = [];
  for (const id of QC_DISTRICTS) {
    districts.push(await json(`${ROOT_HGAB}/districts/${encodeURIComponent(id)}`, {}));
  }
  const scope = await buildScope();
  return { overview, scope, districts };
}

// --- GAA (src/lib/gaa.ts) ---
async function gaaPrograms(departmentId, q) {
  const path = `/api/v1/gaa/departments/${departmentId}/programs`;
  const first = await json(path, { q, limit: GAA_PAGE_SIZE });
  const rows = [...(first.data ?? [])];
  let cursor = first.next_cursor;
  const seen = new Set();
  while (cursor && rows.length < MAX_GAA_PROGRAMS) {
    if (seen.has(cursor)) break;
    seen.add(cursor);
    const page = await json(path, { q, limit: GAA_PAGE_SIZE, cursor });
    if (!page.data?.length) break;
    rows.push(...page.data.slice(0, MAX_GAA_PROGRAMS - rows.length));
    cursor = page.next_cursor;
  }
  return { first, rows, truncated: Boolean(cursor) };
}

async function buildGaa() {
  const departments = (await json('/api/v1/gaa/departments', {})).data;
  const jobs = PLACES.flatMap((p) =>
    departments.map((d) => ({ place: p.label, q: p.q && p.q.trim() ? p.q : p.label, department: d })),
  );
  const results = new Array(jobs.length).fill(null);
  let failed = 0;
  for (let i = 0; i < jobs.length; i += 8) {
    const batch = await Promise.allSettled(jobs.slice(i, i + 8).map(async (j) => gaaPrograms(j.department.id, j.q)));
    batch.forEach((outcome, k) => {
      if (outcome.status === 'fulfilled') results[i + k] = outcome.value;
      else {
        failed += 1;
        console.warn(`gaa: department ${jobs[i + k].department.id} failed: ${outcome.reason?.message}`);
      }
    });
  }

  const byKey = new Map();
  const queries = [];
  jobs.forEach((j, i) => {
    const result = results[i];
    if (!result) return;
    const { first, rows, truncated } = result;
    const matched = first.meta?.matched ?? rows.length;
    if (!matched) return;
    queries.push({
      place: j.place,
      q: j.q,
      department_id: j.department.id,
      department: j.department.description,
      matched,
      fetched: rows.length,
      partial: rows.filter((r) => onlyInsideWords(j.q, r.name)),
      truncated,
      api: href(`/api/v1/gaa/departments/${j.department.id}/programs`, { q: j.q }),
    });
    for (const r of rows) {
      if (onlyInsideWords(j.q, r.name)) continue;
      const key = gaaKey(r.fam_key);
      const seen = byKey.get(key);
      if (!seen) byKey.set(key, { ...r, key, department: j.department.description, reasons: [j.place] });
      else if (!seen.reasons.includes(j.place)) seen.reasons.push(j.place);
    }
  });

  const excludedKeys = new Set(EXCLUDE_GAA.map((e) => e.key));
  const latest = '2026';
  const lastYear = (r) => {
    for (const y of ['2026', '2025', '2024', '2023', '2022', '2021', '2020']) {
      if ((r.years?.[y]?.amount ?? 0) > 0) return Number(y);
    }
    return 0;
  };
  const rows = [...byKey.values()]
    .filter((r) => !excludedKeys.has(r.key))
    .sort((a, b) => (b.years?.[latest]?.amount ?? 0) - (a.years?.[latest]?.amount ?? 0) || lastYear(b) - lastYear(a) || a.name.localeCompare(b.name));

  return {
    rows,
    queries: queries.sort((a, b) => b.matched - a.matched),
    searched: departments.length,
    departments,
    excluded: EXCLUDE_GAA.map((exclusion) => ({ exclusion, row: byKey.get(exclusion.key) ?? null })),
    failed,
  };
}

// --- Bicam (src/lib/bicam.ts) ---
async function buildBicam() {
  const summaryEnv = await json('/api/v1/bicam/2027', {});
  const changesEnv = await json('/api/v1/bicam/2027/changes', { limit: 100 });
  const rows = [];
  for (const dept of BICAM_QC_DEPARTMENTS) {
    const env = await json(`/api/v1/bicam/2027/departments/${dept}`, { decided: 'true', q: 'Quezon City', limit: 500 });
    if (!Array.isArray(env.data?.rows)) throw new Error(`bicam department ${dept} did not return rows`);
    rows.push(...env.data.rows.map((r) => ({ ...r, departmentId: dept })));
  }
  return {
    summary: { summary: summaryEnv.data, notice: summaryEnv.meta?.notice ?? '' },
    changes: changesEnv.data ?? [],
    qcDecided: { rows },
  };
}

// --- writing ---
function snapshotPath(name) {
  return join(OUT_DIR, name);
}

function isFresh(name) {
  try {
    const j = JSON.parse(readFileSync(snapshotPath(name), 'utf8'));
    const t = Date.parse(j.fetchedAt);
    return Number.isFinite(t) && Date.now() - t < FRESH_MS;
  } catch {
    return false;
  }
}

async function refresh(name, build, label) {
  if (!FORCE && isFresh(name)) {
    console.log(`${label}: fresh snapshot (<20h) - skipped (use --force to refresh)`);
    return;
  }
  try {
    const data = await build();
    const payload = { fetchedAt: new Date().toISOString(), ...data };
    const out = snapshotPath(name);
    const tmp = `${out}.tmp`;
    writeFileSync(tmp, `${JSON.stringify(payload)}\n`);
    renameSync(tmp, out);
    console.log(`${label}: wrote ${name} (${(JSON.stringify(payload).length / 1024).toFixed(0)} KB)`);
  } catch (err) {
    if (existsSync(snapshotPath(name))) {
      console.warn(`${label}: FAILED (${err.message}) - keeping committed snapshot`);
    } else {
      throw new Error(`${label} snapshot failed (${err.message}) and no committed snapshot exists`);
    }
  }
}

async function main() {
  mkdirSync(OUT_DIR, { recursive: true });
  await refresh('qc-root-snapshot.json', buildRoot, 'root');
  await refresh('qc-gaa-snapshot.json', buildGaa, 'gaa');
  await refresh('qc-bicam-snapshot.json', buildBicam, 'bicam');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
