import { queryOptions } from '@tanstack/react-query';

/**
 * Quezon City House representatives and their bills, from the BatasWatch
 * public API on bills.juris.ph (no key, CORS-open). Endpoints used
 * (discovered from the API index at GET /api):
 * - GET /api/authors?q=Quezon City — author profiles filtered by representation
 * - GET /api/authors/{id}/bills — one rep's measures (paginated, newest first)
 * - GET /api/measures?q=&page=&per_page= — keyword search over all measures
 * - GET /api/search/vector?q=&limit= — semantic (topic) search with summaries
 * Source-captured author credits; counts are participation-stamped (see the
 * API notice), not a claim about any budget line. BatasWatch is independent
 * and not an official government website — verify against official sources.
 */
const JURIS = 'https://bills.juris.ph';

export interface JurisBill {
  id: string;
  chamber: string;
  number: string;
  title: string;
  filedAt: string | null;
  status: string | null;
  primaryCommittee: string | null;
  significance: string | null;
  officialRecordUrl: string | null;
  primaryAuthors: string[];
  /** This rep's credit role on the measure, when known (principal_author, …). */
  role?: string | null;
}

export interface RepBills {
  total: number;
  primaryTotal: number;
  latestNumber: string | null;
  latestTitle: string | null;
  position: string | null;
  /** Most recent bills, newest first (up to 3). */
  recent: JurisBill[];
}

export interface QcAuthor {
  id: string;
  displayName: string;
  canonicalName: string;
  representation: string;
}

interface JurisAuthor {
  id: string;
  canonicalName?: string;
  displayName?: string;
  position?: string | null;
  representation?: string | null;
  officialProfileUrl?: string | null;
}

interface JurisBillsResponse {
  items?: (JurisBill & { authorCredits?: { name: string; role: string }[] })[];
  meta?: { total?: number; primaryTotal?: number; page?: number; pageCount?: number };
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${JURIS}${path}`, { headers: { accept: 'application/json' } });
  if (!res.ok) {
    let detail = '';
    try {
      const body = (await res.json()) as { error?: string | { message?: string }; message?: string };
      detail = body.message ?? (typeof body.error === 'string' ? body.error : body.error?.message ?? '');
    } catch {
      /* non-JSON error body */
    }
    throw new Error(`BatasWatch API request failed (${res.status})${detail ? `: ${detail}` : ''}`);
  }
  return (await res.json()) as T;
}

/** BatasWatch bill page for a measure: /bills/{chamber}/{number-lowercase}. */
export function bataswatchBillUrl(bill: { chamber: string; number: string }): string {
  return `${JURIS}/bills/${bill.chamber}/${bill.number.toLowerCase()}`;
}

/** Human label for a BatasWatch participation role. */
export function billRoleLabel(role: string | null | undefined): string | null {
  if (!role) return null;
  const pretty = role.replace(/_/g, ' ');
  return pretty.charAt(0).toUpperCase() + pretty.slice(1);
}

async function fetchQcAuthorsRaw(): Promise<JurisAuthor[]> {
  const authors = await fetchJson<{ items?: JurisAuthor[] }>(
    `/api/authors?q=${encodeURIComponent('Quezon City')}&per_page=100`,
  );
  return (authors.items ?? []).filter((a) => /^Quezon City, \d/.test(a.representation ?? ''));
}

/** The six QC House author profiles, for rep filters/lookups. */
export async function fetchQcAuthors(): Promise<QcAuthor[]> {
  const reps = await fetchQcAuthorsRaw();
  return reps
    .map((a) => ({
      id: a.id,
      displayName: a.displayName ?? a.canonicalName ?? a.id,
      canonicalName: a.canonicalName ?? a.displayName ?? a.id,
      representation: a.representation as string,
    }))
    .sort((x, y) => x.representation.localeCompare(y.representation, 'en', { numeric: true }));
}

export const qcAuthorsQueryOptions = () =>
  queryOptions({
    queryKey: ['bataswatch', 'qc-authors'],
    queryFn: fetchQcAuthors,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 1,
  });

/** Map of "Quezon City, Nth District" -> authored-bills summary, per rep. */
export async function fetchQcRepBills(): Promise<Map<string, RepBills>> {
  const reps = await fetchQcAuthorsRaw();
  const entries = await Promise.all(
    reps.map(async (a) => {
      const load = () =>
        fetchJson<JurisBillsResponse>(
          `/api/authors/${encodeURIComponent(a.id)}/bills?page=1&per_page=3`,
        );
      let bills: JurisBillsResponse;
      try {
        bills = await load();
      } catch {
        // One immediate retry: a transient 500 for a single rep must not pin
        // a partial map (the query-level retry never fires on a swallowed
        // per-rep failure, and the map is cached — see staleTime below).
        try {
          bills = await load();
        } catch {
          return null;
        }
      }
      {
        const items = bills.items ?? [];
        const first = items[0];
        const canonical = a.canonicalName ?? '';
        const recent: JurisBill[] = items.map((b) => ({
          id: b.id,
          chamber: b.chamber,
          number: b.number,
          title: b.title,
          filedAt: b.filedAt,
          status: b.status,
          primaryCommittee: b.primaryCommittee,
          significance: b.significance,
          officialRecordUrl: b.officialRecordUrl,
          primaryAuthors: b.primaryAuthors ?? [],
          role: b.authorCredits?.find((c) => c.name === canonical)?.role ?? null,
        }));
        return [
          a.representation as string,
          {
            total: bills.meta?.total ?? 0,
            primaryTotal: bills.meta?.primaryTotal ?? 0,
            latestNumber: first?.number ?? null,
            latestTitle: first?.title ?? null,
            position: a.position ?? null,
            recent,
          } satisfies RepBills,
        ] as const;
      }
    }),
  );
  return new Map(entries.filter((e): e is NonNullable<typeof e> => e !== null));
}

export const qcRepBillsQueryOptions = () =>
  queryOptions({
    queryKey: ['bataswatch', 'qc-rep-bills'],
    queryFn: fetchQcRepBills,
    // Short staleTime: a partial map (one rep's fetch failed twice) heals on
    // the next mount instead of pinning a missing rep for 30 minutes.
    staleTime: 5 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 1,
  });

export interface MeasuresPage {
  items: JurisBill[];
  total: number;
  page: number;
  perPage: number;
}

/** Keyword search over all BatasWatch measures (20th Congress). */
export async function fetchMeasures(params: {
  q: string;
  page?: number;
  perPage?: number;
}): Promise<MeasuresPage> {
  const qs = new URLSearchParams({
    q: params.q,
    page: String(params.page ?? 1),
    per_page: String(params.perPage ?? 20),
  });
  const d = await fetchJson<{
    items?: JurisBill[];
    meta?: { total?: number; page?: number; perPage?: number };
  }>(`/api/measures?${qs}`);
  return {
    items: (d.items ?? []).map((b) => ({ ...b, role: null })),
    total: d.meta?.total ?? (d.items?.length ?? 0),
    page: d.meta?.page ?? params.page ?? 1,
    perPage: d.meta?.perPage ?? params.perPage ?? 20,
  };
}

/** One rep's bills, paginated (used by the /bills page rep filter). */
export async function fetchAuthorBills(
  authorId: string,
  canonicalName: string,
  page = 1,
  perPage = 20,
): Promise<MeasuresPage> {
  const d = await fetchJson<JurisBillsResponse>(
    `/api/authors/${encodeURIComponent(authorId)}/bills?page=${page}&per_page=${perPage}`,
  );
  const pages = d.meta?.pageCount ?? Math.max(1, Math.ceil((d.meta?.total ?? 0) / perPage));
  return {
    items: (d.items ?? []).map((b) => ({
      id: b.id,
      chamber: b.chamber,
      number: b.number,
      title: b.title,
      filedAt: b.filedAt,
      status: b.status,
      primaryCommittee: b.primaryCommittee,
      significance: b.significance,
      officialRecordUrl: b.officialRecordUrl,
      primaryAuthors: b.primaryAuthors ?? [],
      role: b.authorCredits?.find((c) => c.name === canonicalName)?.role ?? null,
    })),
    total: d.meta?.total ?? (d.items?.length ?? 0),
    // The API clamps out-of-range pages server-side; report the clamped page.
    page: Math.min(page, pages),
    perPage,
  };
}

export interface SemanticBill extends JurisBill {
  score: number;
  summary: string | null;
  purpose: string | null;
  authors: string[];
}

/** Topic (semantic) search over measures, with BatasWatch analysis summaries. */
export async function fetchSemanticBills(q: string, limit = 24): Promise<SemanticBill[]> {
  const query = q.trim();
  if (query.length < 2) return [];
  const clampedLimit = Math.min(50, Math.max(1, limit));
  const d = await fetchJson<{
    items?: (JurisBill & {
      measureId?: string;
      score?: number;
      summary?: string | null;
      purpose?: string | null;
      authors?: string[];
      officialSourceUrl?: string | null;
    })[];
  }>(`/api/search/vector?q=${encodeURIComponent(query)}&limit=${clampedLimit}`);
  return (d.items ?? []).map((b) => ({
    // Semantic items key the measure as measureId, not id.
    id: b.id ?? (b as { measureId?: string }).measureId ?? b.number,
    chamber: b.chamber,
    number: b.number,
    title: b.title,
    filedAt: b.filedAt,
    status: b.status,
    primaryCommittee: b.primaryCommittee,
    significance: b.significance,
    officialRecordUrl: b.officialRecordUrl ?? b.officialSourceUrl ?? null,
    primaryAuthors: b.primaryAuthors ?? [],
    role: null,
    score: b.score ?? 0,
    summary: b.summary ?? null,
    purpose: b.purpose ?? null,
    authors: b.authors ?? [],
  }));
}
