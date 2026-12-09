/**
 * The enacted budgets (GAA FY2020–2026) for the portal's area.
 *
 * The GAA lists money by department, agency and program, activity or project
 * (P/A/P); it has no place or office filter. So, as for the 2027 lines, a
 * program is here because its name names one of the scope's places: every
 * department is searched with each place's `q`, and every matching program
 * "family" (one name in one agency, across the years) is kept, all pages.
 *
 * - Amounts are the API's: integer pesos per year, as enacted. They are the
 *   authority to spend, not spending.
 * - A year counts only where the amount is above zero. The API's per-year
 *   `count` carries a project's lines into later years at ₱0, so a count
 *   alone does not mean the year's GAA funds it.
 * - A family is one name; a renamed project is a different row.
 * - Names are matched, not places surveyed, and the GAA carries no region, so
 *   a place's `region` cannot narrow these; `q` has to.
 * - The API's `q` also matches inside words ("Taytay" finds "Taytayan"). A
 *   name that has a word of `q` only inside longer words is left out, and
 *   counted per search, so nothing is dropped unseen.
 * - DPWH money by office per year is not here: it comes with each office from
 *   the district pages (see OfficeHistory on the page).
 */
import type { Exclusion, PortalConfig } from '../config';
import type { Client } from '../api/client';
import type { GaaDepartment, GaaProgram } from '../api/types';
import { GAA_YEARS } from '../api/types';
import { onlyInsideWords } from './match';

export interface GaaRow extends GaaProgram {
  /** `gaa:<fam_key>`, the key exclusions use. */
  key: string;
  department: string;
  /** The place labels whose search found it. */
  reasons: string[];
}

export interface GaaQuery {
  place: string;
  q: string;
  department_id: string;
  department: string;
  /** Families the API matched (all years). */
  matched: number;
  /** Families fetched (less than matched only when cut at the limit). */
  fetched: number;
  /** Families fetched but left out: the place's words are only part of longer words in the name. */
  partial: GaaProgram[];
  truncated: boolean;
  api: string;
}

export interface GaaResult {
  rows: GaaRow[];
  /** One per place and department with a match. */
  queries: GaaQuery[];
  /** Departments searched per place. */
  searched: number;
  departments: GaaDepartment[];
  excluded: { exclusion: Exclusion; row: GaaRow | null }[];
  /** Department searches that failed; the rest of the result still shows. */
  failed: number;
}

export const gaaKey = (famKey: string) => `gaa:${famKey}`;

/** "Department of Public Works and Highways (DPWH)" → "DPWH"; otherwise the name. */
export function departmentShort(description: string): string {
  return /\(([^)]+)\)\s*$/.exec(description)?.[1] ?? description;
}

const cache = new Map<string, { promise: Promise<GaaResult>; ts: number }>();
const GAA_CACHE_TTL_MS = 5 * 60 * 1000;

/** Memoised per API host and places in the browser, so reopening the page does not search again. */
export function loadGaa(client: Client, config: PortalConfig, onProgress?: (done: number, total: number) => void): Promise<GaaResult> {
  const key = JSON.stringify([client.base, config.scope.places ?? [], config.scope.exclude ?? []]);
  // A module-level in-flight promise belongs to the server request that created
  // it. Server renders must start their own work rather than await that promise.
  // Browser entry expires after 5 minutes (mirrors the API client TTL) so a
  // later refetch really re-runs instead of replaying the first result forever.
  const canCache = typeof window !== 'undefined';
  let hit = canCache ? cache.get(key) : undefined;
  if (hit && Date.now() - hit.ts > GAA_CACHE_TTL_MS) {
    cache.delete(key);
    hit = undefined;
  }
  if (!hit) {
    const promise = resolveGaa(client, config, onProgress);
    if (canCache) {
      const entry = { promise, ts: Date.now() };
      promise.catch(() => {
        if (cache.get(key) === entry) cache.delete(key);
      });
      cache.set(key, entry);
      hit = entry;
    } else {
      return promise;
    }
  }
  return hit.promise;
}

export async function resolveGaa(client: Client, config: PortalConfig, onProgress?: (done: number, total: number) => void): Promise<GaaResult> {
  const places = config.scope.places ?? [];
  const departments = (await client.gaaDepartments()).data;
  const jobs = places.flatMap((p) => departments.map((d) => ({ place: p.label, q: p.q && p.q.trim() ? p.q : p.label, department: d })));

  let done = 0;
  onProgress?.(0, jobs.length);
  const results: (Awaited<ReturnType<Client['gaaPrograms']>> | null)[] = [];
  let failed = 0;
  // A few departments at a time; each department's pages come one after another.
  // One failed department search must not lose the other 37: settle each batch.
  for (let i = 0; i < jobs.length; i += 8) {
    const batch = await Promise.allSettled(
      jobs.slice(i, i + 8).map(async (j) => {
        const r = await client.gaaPrograms(j.department.id, j.q);
        onProgress?.(++done, jobs.length);
        return r;
      }),
    );
    for (const outcome of batch) {
      if (outcome.status === 'fulfilled') results.push(outcome.value);
      else {
        failed += 1;
        results.push(null);
        onProgress?.(++done, jobs.length);
      }
    }
  }

  const byKey = new Map<string, GaaRow>();
  const queries: GaaQuery[] = [];
  jobs.forEach((j, i) => {
    const result = results[i];
    if (!result) return;
    const { first, rows, truncated } = result;
    const matched = first.meta.matched ?? rows.length;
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
      api: client.href(`/api/v1/gaa/departments/${j.department.id}/programs`, { q: j.q }),
    });
    for (const r of rows) {
      if (onlyInsideWords(j.q, r.name)) continue;
      const key = gaaKey(r.fam_key);
      const seen = byKey.get(key);
      if (!seen) byKey.set(key, { ...r, key, department: j.department.description, reasons: [j.place] });
      else if (!seen.reasons.includes(j.place)) seen.reasons.push(j.place);
    }
  });

  const exclusions = (config.scope.exclude ?? []).filter((e) => e.key.startsWith('gaa:'));
  const excludedKeys = new Set(exclusions.map((e) => e.key));
  const latest = String(GAA_YEARS[GAA_YEARS.length - 1]);
  const rows = [...byKey.values()]
    .filter((r) => !excludedKeys.has(r.key))
    .sort((a, b) => (b.years[latest]?.amount ?? 0) - (a.years[latest]?.amount ?? 0) || lastYear(b) - lastYear(a) || a.name.localeCompare(b.name));

  return {
    rows,
    queries: queries.sort((a, b) => b.matched - a.matched),
    searched: departments.length,
    departments,
    excluded: exclusions.map((exclusion) => ({ exclusion, row: byKey.get(exclusion.key) ?? null })),
    failed,
  };
}

/** The last year a family has an appropriation (0 when none). */
function lastYear(r: GaaProgram): number {
  for (let i = GAA_YEARS.length - 1; i >= 0; i--) if ((r.years[String(GAA_YEARS[i])]?.amount ?? 0) > 0) return GAA_YEARS[i] ?? 0;
  return 0;
}

export interface GaaYearTotal { year: number; programs: number; amount: number }

/** An appropriation in that year: an amount above zero (a count alone can be a line carried forward at ₱0). */
export function hasYear(r: GaaProgram, year: number | string): boolean {
  return (r.years[String(year)]?.amount ?? 0) > 0;
}

/** Per year: how many of the rows carry an appropriation, and the sum. One year's figures, never added across years here. */
export function gaaYearTotals(rows: readonly GaaProgram[]): GaaYearTotal[] {
  return GAA_YEARS.map((year) => {
    let programs = 0;
    let amount = 0;
    for (const r of rows) {
      if (hasYear(r, year)) {
        programs++;
        amount += r.years[String(year)]?.amount ?? 0;
      }
    }
    return { year, programs, amount };
  });
}

/** Every GAA row as one CSV: a column per year, exact pesos. */
export function gaaCsv(rows: readonly GaaRow[]): string {
  const cell = (v: string | number) => {
    let s = String(v);
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
    return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
  };
  const head = ['department', 'agency_id', 'name', ...GAA_YEARS.map((y) => `gaa_${y}_php`), 'names', 'family_key'];
  const lines = [head.join(',')];
  for (const r of rows) {
    lines.push(
      [
        departmentShort(r.department),
        r.agency_id,
        r.name,
        ...GAA_YEARS.map((y) => (hasYear(r, y) ? r.years[String(y)]?.amount ?? 0 : '')),
        r.reasons.join('; '),
        r.fam_key,
      ].map(cell).join(','),
    );
  }
  return lines.join('\r\n') + '\r\n';
}
