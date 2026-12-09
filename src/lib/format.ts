/** Pesos, the way budget.bettergov.ph prints them: ₱4.74B, ₱369.4M, ₱850K. null is "—", never zero. */
export function php(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—';
  const sign = n < 0 ? '−' : '';
  const a = Math.abs(n);
  const units: [number, string][] = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']];
  let tier = units.findIndex(([d]) => a >= d);
  if (tier === -1) return sign + '₱' + Math.round(a).toLocaleString('en-US');
  let [div, suffix] = units[tier]!;
  let digits = a / div >= 100 ? 1 : 2;
  let rounded = Math.round((a / div) * 10 ** digits) / 10 ** digits;
  // Rounding can push 999.95K to 1,000.0K — promote to the next unit instead.
  if (rounded >= 1000 && tier > 0) {
    tier -= 1;
    [div, suffix] = units[tier]!;
    digits = 1;
    rounded = Math.round((a / div) * 10) / 10;
  }
  return `${sign}₱${rounded.toLocaleString('en-US', { minimumFractionDigits: 1, maximumFractionDigits: digits })}${suffix}`;
}

/** Exact pesos: ₱4,744,932,000. */
export function phpFull(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—';
  return (n < 0 ? '−₱' : '₱') + Math.abs(n).toLocaleString('en-US');
}

/** A signed change: +₱150.0M, −₱14.00B, or "no change". */
export function phpDelta(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—';
  if (n === 0) return 'no change';
  return (n > 0 ? '+' : '−') + php(Math.abs(n));
}

export function count(n: number): string {
  return n.toLocaleString('en-US');
}

/** "1 project", "433 projects". */
export function plural(n: number, one: string, many = one + 's'): string {
  return `${count(n)} ${n === 1 ? one : many}`;
}

export function date(iso: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'Asia/Manila' });
}
