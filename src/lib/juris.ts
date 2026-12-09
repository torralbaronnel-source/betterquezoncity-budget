import { queryOptions } from '@tanstack/react-query';

/**
 * Bills authored/co-authored by Quezon City's House representatives, from
 * the BatasWatch API on bills.juris.ph (public, CORS-open). Source-captured
 * principal-author/coauthor/cosponsor credits; overviews use automated
 * analysis. Counts are participation-stamped (see API notice), not a claim
 * about any budget line.
 */
const JURIS = 'https://bills.juris.ph';

export interface RepBills {
  total: number;
  primaryTotal: number;
  latestNumber: string | null;
  latestTitle: string | null;
}

interface JurisAuthor {
  id: string;
  representation?: string | null;
}

interface JurisBillsResponse {
  items?: { number?: string; title?: string }[];
  meta?: { total?: number; primaryTotal?: number };
}

async function fetchJson<T>(path: string): Promise<T> {
  const res = await fetch(`${JURIS}${path}`, { headers: { accept: 'application/json' } });
  if (!res.ok) throw new Error(`Bills API request failed (${res.status})`);
  return (await res.json()) as T;
}

/** Map of "Quezon City, Nth District" -> authored-bills summary, per rep. */
export async function fetchQcRepBills(): Promise<Map<string, RepBills>> {
  const authors = await fetchJson<{ items?: JurisAuthor[] }>(
    `/api/authors?q=${encodeURIComponent('Quezon City')}&per_page=100`,
  );
  const reps = (authors.items ?? []).filter((a) =>
    /^Quezon City, \d/.test(a.representation ?? ''),
  );
  const entries = await Promise.all(
    reps.map(async (a) => {
      try {
        const bills = await fetchJson<JurisBillsResponse>(
          `/api/authors/${encodeURIComponent(a.id)}/bills?page=1&per_page=1`,
        );
        const first = bills.items?.[0];
        return [
          a.representation as string,
          {
            total: bills.meta?.total ?? 0,
            primaryTotal: bills.meta?.primaryTotal ?? 0,
            latestNumber: first?.number ?? null,
            latestTitle: first?.title ?? null,
          } satisfies RepBills,
        ] as const;
      } catch {
        return null;
      }
    }),
  );
  return new Map(entries.filter((e): e is NonNullable<typeof e> => e !== null));
}

export const qcRepBillsQueryOptions = () =>
  queryOptions({
    queryKey: ['juris', 'qc-rep-bills'],
    queryFn: fetchQcRepBills,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 1,
  });
