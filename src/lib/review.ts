/**
 * Citizen review helpers for /review: a transparent red-flag score derived
 * from the Budget API fields on each row, a documents checklist computed
 * from those same fields, and device-local review storage.
 *
 * There is no account and no server: reviews are saved in this browser's
 * localStorage and can be downloaded as a text summary to hand to a
 * representative. Nothing is submitted anywhere.
 */
import type { ScopedProject } from './scope';
import type { SenateRow } from './senate';

export type ReviewVerdict = 'satisfactory' | 'needs-attention' | 'needs-immediate';

export const VERDICT_LABELS: Record<ReviewVerdict, string> = {
  satisfactory: 'Satisfactory',
  'needs-attention': 'Needs attention',
  'needs-immediate': 'Needs immediate attention',
};

/** Plain Taglish gloss per verdict (labels stay as the portal's fixed values). */
export const VERDICT_GLOSSES: Record<ReviewVerdict, string> = {
  satisfactory: 'Satisfactory = walang nakitang problema at tugma ang documents sa amounts.',
  'needs-attention': 'Needs attention = may kulang o hindi malinaw na kailangang i-check muna.',
  'needs-immediate': 'Needs immediate attention = seryosong issue (hal. walang documents o hindi tugma ang amount) — dapat i-raise agad sa representative.',
};

export interface StoredReview {
  verdict: ReviewVerdict;
  notes: string;
  /** Checklist item ids the reviewer ticked as verified. */
  checks: string[];
  updatedAt: string;
}

const STORAGE_KEY = 'qc-budget-reviews-v1';

export function loadReviews(): Record<string, StoredReview> {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return {};
    const out: Record<string, StoredReview> = {};
    for (const [key, v] of Object.entries(parsed as Record<string, unknown>)) {
      if (!v || typeof v !== 'object') continue;
      const r = v as Partial<StoredReview>;
      if (
        typeof r.verdict !== 'string' ||
        !(r.verdict in VERDICT_LABELS) ||
        typeof r.notes !== 'string' ||
        !Array.isArray(r.checks) ||
        !r.checks.every((c) => typeof c === 'string') ||
        typeof r.updatedAt !== 'string'
      ) {
        continue;
      }
      out[key] = { verdict: r.verdict as ReviewVerdict, notes: r.notes, checks: r.checks, updatedAt: r.updatedAt };
    }
    return out;
  } catch {
    return {};
  }
}

export function saveReviews(reviews: Record<string, StoredReview>): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(reviews));
    return true;
  } catch {
    return false;
  }
}

/**
 * Merge one review into the freshest stored map and write it back, so two
 * open tabs can't erase each other's reviews with a stale whole-map write.
 * Returns the merged map (and whether the write succeeded via `ok`).
 */
export function mergeReview(key: string, review: StoredReview | null): { reviews: Record<string, StoredReview>; ok: boolean } {
  const current = loadReviews();
  if (review) current[key] = review;
  else delete current[key];
  return { reviews: current, ok: saveReviews(current) };
}

/**
 * Red-flag score, from API fields only. Published so readers can re-check it:
 * +2 House-bill only, +2 NEP only, +2 unconfirmed match, +1 per API flag,
 * +1 when the paired amount changed by more than half.
 */
export function redFlagScore(p: ScopedProject): { score: number; reasons: string[] } {
  const reasons: string[] = [];
  let score = 0;
  if (p.bridge_group === 'house_only') { score += 2; reasons.push('In the House bill only'); }
  if (p.bridge_group === 'nep_only') { score += 2; reasons.push('In the NEP only'); }
  if (p.held) { score += 2; reasons.push('Unconfirmed match'); }
  if (p.flags.length) {
    score += p.flags.length;
    reasons.push(`${p.flags.length} API flag${p.flags.length === 1 ? '' : 's'}`);
  }
  if (p.nep_php != null && p.nep_php > 0 && p.delta_php != null && Math.abs(p.delta_php) / p.nep_php > 0.5) {
    score += 1;
    reasons.push('Amount changed by more than half');
  }
  return { score, reasons };
}

/** Suggested triage label before any human review, from the score alone. */
export function suggestedLabel(score: number): string {
  if (score >= 4) return 'Needs immediate attention';
  if (score >= 2) return 'Needs attention';
  return 'Not reviewed';
}

export interface ChecklistItem {
  id: string;
  label: string;
  found: boolean;
  detail?: string;
}

/**
 * Documents checklist computed from the API record: what the published
 * documents themselves contain for this line (pages, PDFs, coordinates,
 * office, Senate line). "Found" means the API record carries it.
 */
export function documentChecklist(p: ScopedProject, senate: SenateRow | null): ChecklistItem[] {
  const hasPdf = Boolean(p.pdf_url.nep || p.pdf_url.hgab3 || p.pdf_url.hgab2);
  const paired = p.bridge_group === 'unchanged' || p.bridge_group === 'increased' || p.bridge_group === 'decreased';
  const housePage = p.pdf_url.hgab3 ? p.hgab3_page : p.hgab2_page;
  return [
    {
      id: 'nep-page',
      label: 'NEP page',
      found: p.nep_page != null,
      detail: p.nep_page != null ? `NEP p. ${p.nep_page}` : 'no NEP line matched',
    },
    {
      id: 'hb-page',
      label: 'House bill page',
      found: housePage != null,
      detail: housePage != null ? `HB p. ${housePage}` : 'no House-bill line matched',
    },
    { id: 'pdf', label: 'Source PDF links', found: hasPdf },
    {
      id: 'coordinates',
      label: 'Geotagged location',
      found: p.lon != null && p.lat != null,
      detail: p.lon != null && p.lat != null ? `${p.lat}, ${p.lon}` : 'no coordinates in API',
    },
    {
      id: 'office',
      label: 'DPWH office listed',
      found: Boolean(p.office),
      detail: p.office ?? 'Central Office / not listed',
    },
    {
      id: 'senate-line',
      label: 'Senate line',
      found: Boolean(senate),
      detail: senate ? `Senate p. ${senate.senate_page ?? '—'}` : 'no QC Senate line',
    },
    {
      id: 'explained',
      label: 'Status explained by pairing',
      found: paired,
      detail: paired ? p.status_label : 'candidate change — documents do not say who asked',
    },
  ];
}

/** Plain-text summary of saved reviews, for handing to a representative. */
export function reviewsSummary(
  rows: readonly ScopedProject[],
  reviews: Record<string, StoredReview>,
): string {
  const lines: string[] = [
    'QUEZON CITY DPWH PROJECT REVIEWS (citizen review, Better Quezon City budget portal)',
    'Reviews are saved on the reviewer’s device; figures are the API amounts as published.',
    '',
  ];
  let n = 0;
  for (const p of rows) {
    const r = reviews[p.key];
    if (!r) continue;
    n += 1;
    lines.push(`${n}. ${p.title}`);
    lines.push(`   Verdict: ${VERDICT_LABELS[r.verdict]} · saved ${r.updatedAt}`);
    lines.push(`   Project: https://betterquezoncity.org/projects/${p.dataset}/${encodeURIComponent(p.id)}`);
    if (r.notes.trim()) lines.push(`   Notes: ${r.notes.trim()}`);
    lines.push('');
  }
  if (n === 0) lines.push('No reviews saved yet.');
  return lines.join('\n');
}
