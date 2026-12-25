/**
 * Writes public/sitemap.xml: every indexable static route, the six letter
 * pages, the four infrastructure programs, and every in-scope project page
 * (/projects/<dataset>/<id>) from the portal's scope rule (portal.config.ts:
 * the two QC DPWH offices + Quezon-City-named NCR lines, minus the config
 * exclusion). Runs in `prebuild` after fetch-portal-snapshot.mjs and reads the
 * resolved scope from src/qc-data/qc-root-snapshot.json (0 API calls; falls
 * back to the live Budget API if the snapshot is missing). On failure it
 * keeps the committed sitemap (and warns) so builds never break offline.
 */
import { existsSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const outPath = join(root, 'public', 'sitemap.xml');
const ROOT_SNAPSHOT = join(root, 'src', 'qc-data', 'qc-root-snapshot.json');
const ORIGIN = 'https://budget.betterquezoncity.org';
const API = 'https://budget.bettergov.ph/api/v1/hgab/2027';
const PAGE_SIZE = 200;
const MAX_ROWS = 4000;

const STATIC_PATHS = [
  '/',
  '/about',
  '/bicam',
  '/bills',
  '/citizen-reports',
  '/contractors',
  '/disclaimer',
  '/docs',
  '/explore',
  '/gaa',
  '/glossary',
  '/hearings',
  '/indicators',
  '/infrastructure',
  '/infrastructure/dpwh',
  '/infrastructure/fmr',
  '/infrastructure/hfep',
  '/infrastructure/nia',
  '/leaderboard',
  '/learn',
  '/letter',
  '/letter/quezon-city-1st',
  '/letter/quezon-city-2nd',
  '/letter/quezon-city-3rd',
  '/letter/quezon-city-4th',
  '/letter/quezon-city-5th',
  '/letter/quezon-city-6th',
  '/methodology',
  '/nep',
  '/redflags',
  '/review',
  '/senate',
  '/terms',
];

// portal.config.ts scope.exclude (keep in sync): the Lucena line listed under
// the QC 2nd DEO.
const EXCLUDED = new Set(['dpwh:house-reading:6319']);
const QC_OFFICES = [
  'Quezon City 1st District Engineering Office',
  'Quezon City 2nd District Engineering Office',
];
const DATASETS = ['dpwh', 'fmr', 'hfep', 'nia'];
const wholeQc = /(?<![A-Za-z0-9])quezon city(?![A-Za-z0-9])/i;

async function fetchJson(url) {
  const res = await fetch(url, { headers: { accept: 'application/json' }, signal: AbortSignal.timeout(30000) });
  if (!res.ok) throw new Error(`${url} -> ${res.status}`);
  return res.json();
}

async function allProjects(dataset, params) {
  const url = (offset) => {
    const u = new URL(`${API}/datasets/${dataset}/projects`);
    for (const [k, v] of Object.entries(params)) u.searchParams.set(k, String(v));
    u.searchParams.set('limit', String(PAGE_SIZE));
    u.searchParams.set('offset', String(offset));
    return u.toString();
  };
  const first = await fetchJson(url(0));
  const total = Math.min(first.data?.total ?? 0, MAX_ROWS);
  const rows = [...(first.data?.rows ?? [])];
  const offsets = [];
  for (let o = PAGE_SIZE; o < total; o += PAGE_SIZE) offsets.push(o);
  for (let i = 0; i < offsets.length; i += 4) {
    const pages = await Promise.all(offsets.slice(i, i + 4).map((o) => fetchJson(url(o))));
    for (const p of pages) rows.push(...(p.data?.rows ?? []));
  }
  return rows;
}

let paths;
try {
  // 1) Build-time snapshot scope (0 API calls; refreshed by fetch-portal-snapshot.mjs).
  let keys = null;
  if (existsSync(ROOT_SNAPSHOT)) {
    try {
      const snap = JSON.parse(readFileSync(ROOT_SNAPSHOT, 'utf8'));
      if (Array.isArray(snap?.scope?.projects) && snap.scope.projects.length) {
        keys = new Set(snap.scope.projects.map((p) => `${p.dataset}:${p.id}`).filter((k) => !EXCLUDED.has(k)));
      }
    } catch {
      /* malformed snapshot - fall back to the live API */
    }
  }
  // 2) Live API fallback if the snapshot is missing.
  if (!keys) {
    const jobs = [
      ...QC_OFFICES.map((office) => ({ dataset: 'dpwh', params: { office }, place: false })),
      ...DATASETS.map((dataset) => ({ dataset, params: { q: 'Quezon City' }, place: true })),
    ];
    const results = await Promise.all(jobs.map((j) => allProjects(j.dataset, j.params)));
    keys = new Set();
    results.forEach((rows, ji) => {
      const job = jobs[ji];
      for (const r of rows) {
        if (job.place) {
          const text = [r.title, r.program, r.pap, r.region, r.office].filter(Boolean).join('\n');
          if (!wholeQc.test(text)) continue;
          if (r.region_key != null && r.region_key !== 'NCR') continue;
        }
        const key = `${r.dataset}:${r.id}`;
        if (!EXCLUDED.has(key)) keys.add(key);
      }
    });
  }
  paths = [...STATIC_PATHS, ...[...keys].map((k) => `/projects/${k.replace(':', '/')}`)];
} catch (err) {
  if (existsSync(outPath)) {
    console.warn(`sitemap: FAILED (${err.message}) — keeping committed sitemap.xml`);
    process.exit(0);
  }
  throw new Error(`sitemap generation failed (${err.message}) and no committed sitemap exists`);
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const xml =
  [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...paths.map((p) => `  <url><loc>${esc(ORIGIN + p)}</loc></url>`),
    '</urlset>',
  ].join('\n') + '\n';
writeFileSync(`${outPath}.tmp`, xml);
renameSync(`${outPath}.tmp`, outPath);
console.log(`sitemap.xml written (${paths.length} URLs)`);
