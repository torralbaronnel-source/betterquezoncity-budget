import snapshot from '../qc-data/qc-reviews.json';
import { date } from './format';

/**
 * National Project Reviewer data for the QC scope, snapshotted at build
 * time by scripts/fetch-reviews-qc.mjs (reviewer dataset + member review
 * statuses, joined on the Budget API project id). The status endpoint is
 * undocumented and carries no CORS, hence the snapshot; it refreshes on
 * every build and keeps the last good copy offline.
 */
export interface ReviewerFlag {
  code: string;
  label: string;
  family: string;
}

export interface MemberReviewStatus {
  status: string;
  reviews: number;
  verdict: string | null;
  verdicts: { satisfactory: number; needs_attention: number; needs_immediate_attention: number } | null;
  updatedAt: string | null;
}

export interface ReviewerRow {
  trace: string;
  apiId: string;
  title: string;
  office: string | null;
  region: string | null;
  amount: number | null;
  flags: ReviewerFlag[];
  docsFound: number;
  redFlagCount: number;
  member: MemberReviewStatus | null;
}

export interface ReviewsSnapshot {
  fetchedAt: string;
  reviewBuiltAt: string | null;
  statusGeneratedAt: string | null;
  namedTypes: string[];
  note: string;
  rows: ReviewerRow[];
}

export const REVIEW_SNAPSHOT = snapshot as unknown as ReviewsSnapshot;

const BY_API_ID = new Map<string, ReviewerRow>();
for (const row of REVIEW_SNAPSHOT.rows) {
  BY_API_ID.set(`dpwh:${row.apiId}`, row);
}

/** The national reviewer's row for a portal project, if the project is in its HB dataset. */
export function reviewerForProject(dataset: string, id: string): ReviewerRow | null {
  return BY_API_ID.get(`${dataset}:${id}`) ?? null;
}

export const MEMBER_VERDICT_LABELS: Record<string, string> = {
  satisfactory: 'Satisfactory',
  needs_attention: 'Needs attention',
  needs_immediate_attention: 'Needs immediate attention',
};

export function memberVerdictLabel(verdict: string | null): string | null {
  if (!verdict) return null;
  return MEMBER_VERDICT_LABELS[verdict] ?? verdict.replace(/_/g, ' ');
}

export function reviewsSnapshotDate(): string {
  return date(REVIEW_SNAPSHOT.fetchedAt);
}

/**
 * Slim status asset served as a static file: member statuses for QC traces
 * only, plus national verdict totals precomputed at snapshot time (the
 * script sums the full national map so the client never downloads it).
 */
export interface AllMemberStatuses {
  fetchedAt: string;
  meta: { generated_at?: string; reviews?: number; auto?: number; projects?: number } | null;
  totals?: {
    verdicts: { satisfactory: number; needs_attention: number; needs_immediate_attention: number };
  } | null;
  data: Record<string, MemberReviewStatus>;
}

let allStatusPromise: Promise<AllMemberStatuses> | null = null;

/** Lazily fetch the slim status asset once per page session (static asset, ~20 KB). */
export function fetchAllMemberStatuses(): Promise<AllMemberStatuses> {
  allStatusPromise ??= fetch(`${import.meta.env.BASE_URL}qc-data/qc-reviews-status.json`, {
    headers: { accept: 'application/json' },
  })
    .then((res) => {
      if (!res.ok) throw new Error(`Reviews status fetch failed (${res.status})`);
      return res.json() as Promise<AllMemberStatuses>;
    })
    .catch((err) => {
      allStatusPromise = null; // let a later retry refetch instead of reusing the rejection
      throw err;
    });
  return allStatusPromise;
}
