/** Pesos, the way budget.bettergov.ph prints them: ₱4.74B, ₱369.4M, ₱850K. null is "—", never zero. */
export function php(n: number | null | undefined): string {
  if (n == null || !Number.isFinite(n)) return '—';
  const sign = n < 0 ? '−' : '';
  let a = Math.abs(n);
  let div = 1;
  let suffix = '';
  // Promote past a unit when rounding would print 1,000 of the smaller one.
  for (const [d, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']] as const) {
    if (a >= d) { div = d; suffix = s; break; }
  }
  let v = a / div;
  const digits = Math.abs(v) >= 100 ? 1 : 2;
  let rounded = Number(v.toLocaleString('en-US', { maximumFractionDigits: digits, minimumFractionDigits: 1 }));
  if (rounded >= 1000 && div < 1e12) {
    div *= 1000;
    suffix = div === 1e3 ? 'K' : div === 1e6 ? 'M' : div === 1e9 ? 'B' : 'T';
    v = a / div;
    rounded = Number(v.toLocaleString('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 }));
  }
  if (div === 1) return sign + '₱' + Math.round(a).toLocaleString('en-US');
  return `${sign}₱${rounded.toLocaleString('en-US', { maximumFractionDigits: 1, minimumFractionDigits: 1 })}${suffix}`;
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
