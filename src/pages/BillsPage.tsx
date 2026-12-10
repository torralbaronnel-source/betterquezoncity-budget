/**
 * /bills — bills by and about Quezon City's representatives, from the
 * BatasWatch public API (bills.juris.ph): keyword search over measures,
 * one rep's authored/co-authored bills, and topic (semantic) search with
 * BatasWatch analysis summaries. BatasWatch is independent, not an official
 * government website — every bill links its official Congress source.
 */
import { useEffect, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate, useSearch } from '@tanstack/react-router';
import { External } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { count, date } from '../lib/format';
import {
  bataswatchBillUrl,
  billRoleLabel,
  fetchAuthorBills,
  fetchMeasures,
  fetchSemanticBills,
  qcAuthorsQueryOptions,
  type JurisBill,
} from '../lib/juris';

const PER_PAGE = 20;

export default function BillsPage() {
  const params = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useNavigate();
  const textParam = (key: string) => {
    const v = params[key];
    return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
  };
  const mode = textParam('mode') === 'topic' ? 'topic' : 'keyword';
  const appliedQ = textParam('q') || 'Quezon City';
  const rep = textParam('rep');
  const page = Math.max(1, Math.floor(Number(textParam('page')) || 1));
  const [draftQ, setDraftQ] = useState(appliedQ);

  const authorsQuery = useQuery(qcAuthorsQueryOptions());
  const authors = authorsQuery.data ?? [];
  const repAuthor = authors.find((a) => a.representation === rep);
  // Topic (semantic) search is unfiltered by rep — never attribute its
  // results to a representative.
  const effectiveRep = mode === 'topic' ? undefined : repAuthor;

  const setSearch = (patch: Record<string, string | number | undefined>) => {
    void navigate({ to: '.', search: { ...params, ...patch }, replace: true });
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearch({ q: draftQ.trim() || 'Quezon City', page: undefined });
  };

  const query = useQuery({
    queryKey: ['bataswatch-bills', mode, appliedQ, effectiveRep?.id ?? '', page],
    queryFn: async () => {
      if (mode === 'topic') {
        const items = await fetchSemanticBills(appliedQ, 24);
        return { items, total: items.length, page: 1, perPage: items.length };
      }
      if (effectiveRep) {
        return fetchAuthorBills(effectiveRep.id, effectiveRep.canonicalName, page, PER_PAGE);
      }
      return fetchMeasures({ q: appliedQ, page, perPage: PER_PAGE });
    },
    // With a rep in the URL, wait for the authors list to resolve the rep —
    // never fall back to keyword results misattributed to that rep. Once
    // authors have loaded (even if the rep label matches none), run keyword.
    enabled: mode === 'topic' || !rep || authorsQuery.isSuccess,
    placeholderData: (prev) => prev,
  });

  const items = query.data?.items ?? [];
  const total = query.data?.total ?? 0;
  const pages = Math.max(1, Math.ceil(total / PER_PAGE));

  // Out-of-range page (stale/shared link): clamp back into range.
  useEffect(() => {
    if (mode !== 'topic' && query.data && total > 0 && page > pages) {
      setSearch({ page: pages });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query.data, page, pages, total, mode]);

  return (
    <main className="page main">
      <PageHead eyebrow={<>Bills<span className="sep">·</span>BatasWatch</>} title="Bills by and about Quezon City">
        <p>
          Twentieth-Congress measures from the BatasWatch public API — search by keyword, open one representative’s
          authored bills, or search by topic. BatasWatch is independent and not an official government website; every
          bill links its official Congress source, and topic summaries are machine-made analysis to verify against the text.
        </p>
      </PageHead>

      <form onSubmit={onSubmit} className="toolbar" role="search">
        <label className="field field-grow">
          <span className="label">Search bills</span>
          <input
            type="search"
            value={draftQ}
            placeholder="Keyword or topic — e.g. flood control, Quezon City…"
            onChange={(e) => setDraftQ(e.target.value)}
          />
        </label>
        <label className="field">
          <span className="label">Representative</span>
          <select
            value={rep}
            onChange={(e) => setSearch({ rep: e.target.value || undefined, page: undefined })}
          >
            <option value="">Any QC representative</option>
            {authors.map((a) => (
              <option key={a.id} value={a.representation}>
                {a.representation} — {a.displayName}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="label">Search type</span>
          <select
            value={mode}
            onChange={(e) =>
              setSearch({
                mode: e.target.value === 'topic' ? 'topic' : undefined,
                // Topic search is unfiltered by rep — clear it so the URL is honest.
                rep: e.target.value === 'topic' ? undefined : rep || undefined,
                page: undefined,
              })
            }
          >
            <option value="keyword">Keyword</option>
            <option value="topic">Topic (semantic)</option>
          </select>
        </label>
        <button type="submit" className="button button-primary">
          Search
        </button>
      </form>

      {effectiveRep && (
        <p className="filter-sums">
          Showing bills credited to {effectiveRep.displayName} ({effectiveRep.representation}) —{' '}
          <button type="button" className="link-button" onClick={() => setSearch({ rep: undefined, page: undefined })}>
            clear representative
          </button>
        </p>
      )}

      {rep && authorsQuery.isPending && (
        <p className="state" role="status">
          <span className="spinner" aria-hidden="true" /> Resolving the representative from BatasWatch…
        </p>
      )}
      {rep && authorsQuery.isError && (
        <p className="state state-error" role="alert">
          Could not load the representative list.{' '}
          <button type="button" className="button" onClick={() => void authorsQuery.refetch()}>
            Try again
          </button>
        </p>
      )}
      {rep && mode !== 'topic' && authorsQuery.isSuccess && !repAuthor && (
        <p className="state">Representative “{rep}” was not found in the BatasWatch author list — showing keyword results instead.</p>
      )}

      {query.isPending ? (
        <p className="state" role="status">
          <span className="spinner" aria-hidden="true" /> Loading bills from BatasWatch…
        </p>
      ) : query.isError ? (
        <div className="state state-error" role="alert">
          <p>
            <strong>Could not load bills.</strong> {query.error instanceof Error ? query.error.message : 'BatasWatch could not be reached.'}
          </p>
          <button type="button" className="button" onClick={() => void query.refetch()}>
            Try again
          </button>
        </div>
      ) : items.length === 0 && total === 0 ? (
        <p className="state">No bill matches. Try fewer words, another representative, or the topic search.</p>
      ) : (
        <>
          <p className="filter-sums">
            {count(total)} {total === 1 ? 'bill' : 'bills'}
            {mode === 'topic' ? ' by topic relevance' : effectiveRep ? ` credited to ${effectiveRep.displayName}` : ` matching “${appliedQ}”`}
            {mode !== 'topic' && pages > 1 ? ` · page ${page} of ${count(pages)}` : ''}
          </p>
          {items.length === 0 ? (
            <p className="state">No bill on this page — use the controls below to go back.</p>
          ) : (
            <ul className="docs">
              {items.map((b) => (
                <BillRow key={b.id} bill={b} topic={mode === 'topic'} />
              ))}
            </ul>
          )}

          {mode !== 'topic' && pages > 1 && (
            <div className="more">
              <button
                type="button"
                className="button button-quiet"
                disabled={page <= 1}
                onClick={() => setSearch({ page: page - 1 })}
              >
                ← Previous
              </button>
              <span className="muted">
                Page {page} of {count(pages)}
              </span>
              <button
                type="button"
                className="button button-quiet"
                disabled={page >= pages}
                onClick={() => setSearch({ page: page + 1 })}
              >
                Next →
              </button>
            </div>
          )}
        </>
      )}

      <p className="fine">
        Source: BatasWatch public API (bills.juris.ph) — captured 20th-Congress measures with official Congress source
        URLs on every record. Counts are participation-stamped credits. The Budget API remains the source for amounts
        and stages on the rest of this portal.
      </p>
    </main>
  );
}

function BillRow({ bill, topic }: { bill: JurisBill & { score?: number; summary?: string | null; authors?: string[] }; topic: boolean }) {
  const role = billRoleLabel(bill.role);
  const authors = bill.primaryAuthors.length ? bill.primaryAuthors : (bill.authors ?? []);
  return (
    <li>
      <External href={bataswatchBillUrl(bill)}>{bill.number}</External>{' '}
      <span className="strong">{bill.title}</span>
      <span className="project-meta">
        {authors.length > 0 && <span>By {authors.join('; ')}</span>}
        {role && <span className="tag tag-place">{role}</span>}
        {bill.primaryCommittee && <span>Committee: {bill.primaryCommittee}</span>}
        {bill.filedAt && <span>Filed {date(bill.filedAt)}</span>}
        {bill.significance && <span>{bill.significance}</span>}
        {topic && typeof bill.score === 'number' && <span>Relevance {Math.round(bill.score * 100)}%</span>}
      </span>
      {bill.status && <span className="project-meta"><span>{bill.status}</span></span>}
      {topic && bill.summary && <p className="fine">{bill.summary}</p>}
      <span className="project-meta">
        {bill.officialRecordUrl && <External href={bill.officialRecordUrl}>Official text (PDF)</External>}
      </span>
    </li>
  );
}
