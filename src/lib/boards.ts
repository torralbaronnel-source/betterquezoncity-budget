/**
 * Rollups and rankings over the portal's API rows. Everything here is
 * derived from Budget API responses (the scope lists): amounts stay the
 * API's integer pesos, NEP and House bill are summed per version and never
 * added together, and every ranking is labelled with its rule so it can be
 * re-checked from the same rows (CSV downloads carry the exact figures).
 */
import type { ScopedProject } from './scope';
import { summarise } from './scope';

export interface RollupCell {
  key: string;
  rows: number;
  nep: number;
  house: number;
}

/** Group rows by a key (null → `fallback`), with per-version sums. */
export function rollup(
  rows: readonly ScopedProject[],
  keyFn: (p: ScopedProject) => string | null,
  fallback = 'Not listed',
): RollupCell[] {
  const by = new Map<string, RollupCell>();
  for (const p of rows) {
    const key = keyFn(p) ?? fallback;
    const cur = by.get(key) ?? { key, rows: 0, nep: 0, house: 0 };
    cur.rows += 1;
    cur.nep += p.nep_php ?? 0;
    cur.house += p.house_php ?? 0;
    by.set(key, cur);
  }
  return [...by.values()];
}

/** The n rows matching `pred`, largest by `by` first. */
export function topRows(
  rows: readonly ScopedProject[],
  pred: (p: ScopedProject) => boolean,
  by: (p: ScopedProject) => number,
  n = 10,
): ScopedProject[] {
  return rows.filter(pred).sort((a, b) => by(b) - by(a) || a.title.localeCompare(b.title)).slice(0, n);
}

export function shortOffice(office: string): string {
  return office.replace(/ District Engineering Office$/, ' DEO');
}

/** Rows in one infrastructure theme, matched on the API's own fields. */
export function themeRows(rows: readonly ScopedProject[], pattern: RegExp): ScopedProject[] {
  return rows.filter((p) => pattern.test(`${p.title} ${p.program ?? ''} ${p.pap ?? ''}`));
}

export { summarise };
