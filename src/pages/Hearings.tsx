import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { External, safeHref } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { date } from '../lib/format';
import { searchHearings, type HearingMatch } from '../lib/hearings';

const PAGE_SIZE = 10;
const STATUS_OPTIONS = [
  { value: '', label: 'All outcomes' },
  { value: 'resolved', label: 'Resolved' },
  { value: 'committed', label: 'Committed' },
  { value: 'parked', label: 'Parked' },
  { value: 'unresolved', label: 'Unresolved' },
  { value: 'informational', label: 'Informational' },
] as const;

export default function Hearings() {
  const [draftQ, setDraftQ] = useState('Quezon City');
  const [appliedQ, setAppliedQ] = useState('Quezon City');
  const [status, setStatus] = useState('');
  const [extra, setExtra] = useState<HearingMatch[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const [capped, setCapped] = useState(false);
  // Guards loadMore appends against resolving into a newer search's list.
  const generationRef = useRef(0);

  useEffect(() => {
    generationRef.current += 1;
    setExtra([]);
    setDone(false);
    setCapped(false);
    setMoreError(null);
    setLoadingMore(false);
  }, [appliedQ, status]);

  const query = useQuery({
    queryKey: ['hearings', appliedQ, status],
    queryFn: () => searchHearings(appliedQ, { status: status || undefined, limit: PAGE_SIZE }),
    placeholderData: (prev) => prev,
  });

  const firstItems = query.data?.items ?? [];
  const items = [...firstItems, ...extra];
  const canLoadMore = !done && firstItems.length === PAGE_SIZE || extra.length > 0;

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setAppliedQ(draftQ.trim() || 'Quezon City');
  };

  const loadMore = async () => {
    const generation = generationRef.current;
    setLoadingMore(true);
    setMoreError(null);
    try {
      const r = await searchHearings(appliedQ, {
        status: status || undefined,
        offset: PAGE_SIZE + extra.length,
        limit: PAGE_SIZE,
      });
      if (generationRef.current !== generation) return;
      setExtra((prev) => [...prev, ...r.items]);
      if (r.items.length < PAGE_SIZE) {
        setDone(true);
        // The search endpoint returns at most its first 100 matches; say so
        // instead of silently stopping.
        if (r.items.length === 0 && PAGE_SIZE + extra.length >= 100) setCapped(true);
      }
    } catch (err) {
      if (generationRef.current !== generation) return;
      setMoreError(err instanceof Error ? err.message : 'Loading more matches failed.');
    } finally {
      if (generationRef.current === generation) setLoadingMore(false);
    }
  };

  return (
    <main className="page main">
      <PageHead
        eyebrow={<>FY 2027<span className="sep">·</span>House budget hearings<span className="sep">·</span>Quezon City</>}
        title="What was said about Quezon City in the budget hearings"
      >
        <p>
          Deliberation records from House appropriations hearings that mention Quezon City —
          topics, agency answers, and commitments, with timestamped moments you can verify in
          the video record. Matches are leads to check in the full record, not findings.
          Transcripts are machine-made: names and figures are as heard, so verify before you
          quote.
        </p>
      </PageHead>

      <form onSubmit={onSubmit} role="search">
        <div className="toolbar">
          <label className="field field-grow">
            <span className="label">Search the hearing records</span>
            <input
              type="search"
              value={draftQ}
              onChange={(e) => setDraftQ(e.target.value)}
              placeholder="Quezon City, flood control, PhilHealth…"
            />
          </label>
          <label className="field">
            <span className="label">Outcome</span>
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              {STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" className="button button-primary" disabled={query.isFetching}>
            Search
          </button>
        </div>
      </form>

      {query.isLoading && <p className="state">Loading hearing matches…</p>}
      {query.error && (
        <div className="state" role="alert">
          <p>
            <strong>Hearing matches unavailable right now.</strong>{' '}
            {query.error instanceof Error ? query.error.message : 'Something went wrong.'}
          </p>
          <button type="button" className="button button-primary" onClick={() => void query.refetch()}>
            Try again
          </button>
        </div>
      )}

      {query.data && items.length === 0 && (
        <p className="state">No hearing topics match “{appliedQ}”. Try a broader term.</p>
      )}

      {items.length > 0 && (
        <>
          <div className="ogrid">
            {items.map((h) => (
              <article key={`${h.videoId}-${h.topicIndex}`} className="ocard">
                <p className="label">
                  {h.agency} · {h.date ? date(h.date) : '—'} · {h.status}
                </p>
                <h3>
                  <Link to={`/hearings/${h.videoId}/${h.topicIndex}`}>{h.topicTitle}</Link>
                </h3>
                <p>{h.summary.slice(0, 320)}{h.summary.length > 320 ? '…' : ''}</p>
                {h.moments[0] && (
                  <blockquote>
                    <p>
                      “{h.moments[0].said.slice(0, 240)}
                      {h.moments[0].said.length > 240 ? '…' : ''}”
                    </p>
                    <footer>
                      — {h.moments[0].speaker} ·{' '}
                      {safeHref(h.moments[0].url) ? (
                        <a href={h.moments[0].url} target="_blank" rel="noopener">
                          {h.moments[0].timestamp} ↗
                        </a>
                      ) : (
                        <span>{h.moments[0].timestamp}</span>
                      )}
                    </footer>
                  </blockquote>
                )}
                <p>
                  <Link to={`/hearings/${h.videoId}`}>All topics in this hearing</Link> ·{' '}
                  <External href={h.pageUrl}>Full deliberation record</External>
                </p>
              </article>
            ))}
          </div>
          {canLoadMore && !done && (
            <p style={{ marginTop: '1rem' }}>
              <button type="button" className="button" onClick={loadMore} disabled={loadingMore}>
                {loadingMore ? 'Loading…' : 'Load more matches'}
              </button>
              {moreError && (
                <span className="muted" role="alert">
                  {' '}
                  Couldn&apos;t load more ({moreError}). Try again.
                </span>
              )}
            </p>
          )}
          {capped && (
            <p className="fine">
              Showing the first 100 matches — the hearing search returns at most 100. Narrow the search for more specific topics.
            </p>
          )}
        </>
      )}
    </main>
  );
}
