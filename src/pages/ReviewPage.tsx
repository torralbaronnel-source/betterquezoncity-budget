/**
 * /review — citizen review of Quezon City DPWH projects, modeled on the
 * national site's Project Reviewer (budget.bettergov.ph/hgab/2027/review)
 * but QC-scoped and account-free: pick your legislative district (or the
 * whole city), work the queue (House insertions / NEP-only / all lines),
 * open a project, verify its documents against the checklist computed from
 * the Budget API record, and save a verdict + note on this device.
 *
 * The portal has no accounts or database by design, so reviews never leave
 * the browser; they can be downloaded as a text summary to hand to a
 * representative (see /letter). Nothing here is submitted anywhere.
 */
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { DATASET_KEYS } from '../config';
import portalConfig from '../../portal.config';
import { Await, External, ProjectLink, StatusChip } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { downloadText } from '../lib/csv';
import { count, date, php, phpDelta, phpFull } from '../lib/format';
import { letterSlug } from '../lib/letter-slug';
import { usePortal } from '../lib/portal-context';
import { projectQueryOptions } from '../lib/queries';
import {
  VERDICT_GLOSSES,
  VERDICT_LABELS,
  documentChecklist,
  loadReviews,
  mergeReview,
  redFlagScore,
  reviewsSummary,
  suggestedLabel,
  type ReviewVerdict,
  type StoredReview,
} from '../lib/review';
import { summarise, type ScopedProject, type ScopeResult } from '../lib/scope';
import { fetchAllMemberStatuses, memberVerdictLabel, REVIEW_SNAPSHOT, reviewerForProject, reviewsSnapshotDate, type MemberReviewStatus } from '../lib/reviews';
import { senatePdfUrl, senateForProject, senateRows } from '../lib/senate';
import type { DistrictCard, Envelope } from '../api/types';

const PAGE = 60;

function officeKey(name: string | null | undefined): string {
  if (!name) return 'CENTRAL';
  // District cards name it "Quezon City 1st DEO"; project rows spell out
  // "Quezon City 1st District Engineering Office". Match both.
  const m = /Quezon City (\d)(?:st|nd|rd|th)\b/.exec(name);
  return m ? `DEO${m[1]}` : 'CENTRAL';
}

function shortOffice(office: string): string {
  return office.replace(/ District Engineering Office$/, ' DEO');
}

/** District select options from the portal config scope (always available, no fetch). */
const DISTRICT_OPTIONS = (portalConfig.scope.districts ?? []).map((id) => {
  const seg = id.split(':').pop() ?? id;
  return { id, label: `Quezon City, ${seg} District` };
});

interface OfficeDistricts {
  ids: string[];
  labels: string[];
}

function buildOfficeDistricts(envelopes: Envelope<DistrictCard>[]): Map<string, OfficeDistricts> {
  const map = new Map<string, OfficeDistricts>();
  for (const env of envelopes) {
    for (const o of env.data.offices) {
      const key = officeKey(o.name);
      // Central Office lines belong to no district: shown only in All QC.
      if (key === 'CENTRAL') continue;
      const cur = map.get(key) ?? { ids: [], labels: [] };
      for (const d of o.co_served_districts) {
        if (!cur.ids.includes(d.id)) {
          cur.ids.push(d.id);
          cur.labels.push(d.label);
        }
      }
      if (!cur.ids.includes(env.data.id) && !cur.labels.includes(env.data.label)) {
        cur.ids.push(env.data.id);
        cur.labels.push(env.data.label);
      }
      map.set(key, cur);
    }
  }
  return map;
}

export default function ReviewPage() {
  const { scope, districts } = usePortal();
  const officeDistricts = useMemo(
    () => buildOfficeDistricts(districts.status === 'ready' ? districts.value : []),
    [districts],
  );
  return (
    <main className="page main">
      <PageHead eyebrow={<>Review<span className="sep">·</span>Quezon City DPWH projects</>} title="I-review ang DPWH projects ng district mo">
        <p>
          Ang national Project Reviewer, pinaliit sa Quezon City: piliin ang legislative district mo,
          daanan ang DPWH lines nito — insertions, NEP-only lines, pagbabago — i-check ang bawat
          amount laban sa source page nito, at i-save ang verdict mo. Walang account: nananatili sa
          device na ito ang reviews hanggang i-download o ipadala mo.
        </p>
      </PageHead>
      <Await state={scope} what="the project rows">
        {(s) => <ReviewList scope={s} officeDistricts={officeDistricts} />}
      </Await>
    </main>
  );
}

type Category = 'all' | 'insertions' | 'nep-only';
type Sort = 'budget' | 'score' | 'change' | 'title';

function ReviewList({
  scope,
  officeDistricts,
}: {
  scope: ScopeResult;
  officeDistricts: Map<string, OfficeDistricts>;
}) {
  const params = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useNavigate();
  const textParam = (key: string) => {
    const v = params[key];
    return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : '';
  };
  const district = textParam('district');
  const category = (['insertions', 'nep-only'].includes(textParam('category'))
    ? textParam('category')
    : 'all') as Category;
  const status = textParam('status');
  const officeFilter = textParam('office');
  const hideReviewed = textParam('hide') === '1';
  const memberOnly = textParam('member') === '1';
  const sort = (['score', 'change', 'title'].includes(textParam('sort')) ? textParam('sort') : 'budget') as Sort;
  const appliedQ = textParam('q');
  const [draftQ, setDraftQ] = useState(appliedQ);
  const [shown, setShown] = useState(PAGE);

  const [reviews, setReviews] = useState<Record<string, StoredReview>>({});
  const [reviewsLoaded, setReviewsLoaded] = useState(false);
  useEffect(() => {
    setReviews(loadReviews());
    setReviewsLoaded(true);
  }, []);
  // Another tab's saves appear without a reload.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === 'qc-budget-reviews-v1') setReviews(loadReviews());
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const persist = (key: string, review: StoredReview | null): boolean => {
    const { reviews: merged, ok } = mergeReview(key, review);
    setReviews(merged);
    return ok;
  };

  // Slim status asset (QC traces + national totals), fetched lazily as a
  // static asset; member lookups prefer it over the bundled QC snapshot.
  const allStatusQuery = useQuery({
    queryKey: ['reviews-status-all'],
    queryFn: fetchAllMemberStatuses,
    staleTime: 30 * 60 * 1000,
    gcTime: 60 * 60 * 1000,
    retry: 1,
  });
  const memberOf = (p: ScopedProject): MemberReviewStatus | null => {
    const rv = reviewerForProject(p.dataset, p.id);
    const full = rv && allStatusQuery.data ? allStatusQuery.data.data[rv.trace] : undefined;
    return full ?? rv?.member ?? null;
  };
  const nationalTotals = useMemo(() => {
    const data = allStatusQuery.data;
    if (!data) return null;
    // Totals are precomputed in the slim asset at snapshot time. The loop
    // fallback only stays correct for an old full-map asset (its data held
    // every national project); on a slim asset without totals it would sum
    // QC rows only, so it is used solely when totals are absent.
    let verdicts = data.totals?.verdicts;
    if (!verdicts) {
      verdicts = { satisfactory: 0, needs_attention: 0, needs_immediate_attention: 0 };
      for (const m of Object.values(data.data)) {
        if (m.verdicts) {
          verdicts.satisfactory += m.verdicts.satisfactory;
          verdicts.needs_attention += m.verdicts.needs_attention;
          verdicts.needs_immediate_attention += m.verdicts.needs_immediate_attention;
        }
      }
    }
    return { meta: data.meta, verdicts, generatedAt: data.fetchedAt };
  }, [allStatusQuery.data]);

  const setSearch = (patch: Record<string, string | undefined>) => {
    void navigate({ to: '.', search: { ...params, ...patch }, replace: true });
    setShown(PAGE);
  };

  const onSubmit = (e: FormEvent) => {
    e.preventDefault();
    setSearch({ q: draftQ.trim() || undefined });
  };

  // Rows serving the picked district (shared-DEO rows stay whole, labelled).
  const districtRows = useMemo(() => {
    if (!district) return scope.projects;
    const opt = DISTRICT_OPTIONS.find((d) => d.label === district);
    if (!opt) return scope.projects;
    return scope.projects.filter((p) => {
      const served = officeDistricts.get(officeKey(p.office));
      return served?.ids.includes(opt.id) ?? false;
    });
  }, [scope.projects, district, officeDistricts]);

  const servedOffices = useMemo(() => {
    if (!district) return null;
    const opt = DISTRICT_OPTIONS.find((d) => d.label === district);
    if (!opt) return null;
    const mine: string[] = [];
    for (const [key, v] of officeDistricts) if (v.ids.includes(opt.id)) mine.push(key);
    const labels = [...new Set(districtRows.map((p) => p.office).filter(Boolean) as string[])];
    return { opt, labels, mine };
  }, [district, officeDistricts, districtRows]);

  const categories = useMemo(() => {
    const insertions = districtRows.filter((p) => p.bridge_group === 'house_only');
    const nepOnly = districtRows.filter((p) => p.bridge_group === 'nep_only');
    const mk = (rows: ScopedProject[], phpKey: 'house_php' | 'nep_php') => ({
      rows,
      reviewed: rows.filter((p) => reviews[p.key]).length,
      member: rows.filter((p) => memberOf(p)).length,
      php: rows.reduce((a, p) => a + (p[phpKey] ?? 0), 0),
    });
    return [
      { key: 'insertions' as Category, label: 'House insertions', ...mk(insertions, 'house_php') },
      { key: 'nep-only' as Category, label: 'NEP only', ...mk(nepOnly, 'nep_php') },
      { key: 'all' as Category, label: 'All projects', ...mk(districtRows, 'house_php') },
    ];
  }, [districtRows, reviews]);

  const offices = useMemo(() => {
    const n = new Map<string, number>();
    for (const p of districtRows) if (p.office) n.set(p.office, (n.get(p.office) ?? 0) + 1);
    return [...n.entries()].sort((a, b) => b[1] - a[1]);
  }, [districtRows]);

  const filtered = useMemo(() => {
    let rows = districtRows;
    if (category === 'insertions') rows = rows.filter((p) => p.bridge_group === 'house_only');
    if (category === 'nep-only') rows = rows.filter((p) => p.bridge_group === 'nep_only');
    if (status) rows = rows.filter((p) => p.bridge_group === status);
    if (officeFilter) rows = rows.filter((p) => p.office === officeFilter);
    if (hideReviewed) rows = rows.filter((p) => !reviews[p.key]);
    if (memberOnly) rows = rows.filter((p) => memberOf(p));
    const words = appliedQ.toLowerCase().split(/\s+/).filter(Boolean);
    if (words.length) {
      rows = rows.filter((p) =>
        words.every((w) => `${p.title} ${p.program ?? ''} ${p.pap ?? ''} ${p.office ?? ''}`.toLowerCase().includes(w)),
      );
    }
    const by: Record<Sort, (a: ScopedProject, b: ScopedProject) => number> = {
      budget: (a, b) => (b.house_php ?? b.nep_php ?? 0) - (a.house_php ?? a.nep_php ?? 0),
      score: (a, b) => redFlagScore(b).score - redFlagScore(a).score || (b.house_php ?? 0) - (a.house_php ?? 0),
      change: (a, b) => Math.abs(b.delta_php ?? 0) - Math.abs(a.delta_php ?? 0),
      title: (a, b) => a.title.localeCompare(b.title),
    };
    return [...rows].sort(by[sort]);
  }, [districtRows, category, status, officeFilter, hideReviewed, memberOnly, appliedQ, sort, reviews]);

  const [selectedKey, setSelectedKey] = useState<string | null>(null);
  const selected = filtered.find((p) => p.key === selectedKey) ?? filtered[0] ?? null;
  const selectedIndex = selected ? filtered.findIndex((p) => p.key === selected.key) : -1;

  const goTo = (index: number) => {
    const target = filtered[index];
    if (!target) return;
    setSelectedKey(target.key);
    setShown((s) => Math.max(s, index + 1));
  };

  // Keep the selected row visible when navigating with Prev/Next.
  useEffect(() => {
    if (!selected) return;
    try {
      document.querySelector(`[data-review-key="${CSS.escape(selected.key)}"]`)?.scrollIntoView({ block: 'nearest' });
    } catch {
      /* selector unsupported: selection still changes */
    }
  }, [selectedKey, selected]);

  const reviewedCount = Object.keys(reviews).length;

  return (
    <>
      {nationalTotals && (
        <section className="section" aria-labelledby="rv-national-h">
          <h2 id="rv-national-h" className="section-h">National reviewer — all DPWH projects</h2>
          <dl className="stats">
            <div>
              <dt className="label">Member reviews</dt>
              <dd className="stat num">{count(nationalTotals.meta?.reviews ?? 0)}</dd>
              <dd className="stat-sub">across {count(nationalTotals.meta?.projects ?? 0)} projects (national)</dd>
            </div>
            <div>
              <dt className="label">Needs immediate attention</dt>
              <dd className="stat num stat-accent">{count(nationalTotals.verdicts.needs_immediate_attention)}</dd>
              <dd className="stat-sub">member verdicts, national</dd>
            </div>
            <div>
              <dt className="label">Needs attention</dt>
              <dd className="stat num">{count(nationalTotals.verdicts.needs_attention)}</dd>
              <dd className="stat-sub">member verdicts, national</dd>
            </div>
            <div>
              <dt className="label">Satisfactory</dt>
              <dd className="stat num">{count(nationalTotals.verdicts.satisfactory)}</dd>
              <dd className="stat-sub">member verdicts, national</dd>
            </div>
          </dl>
          <p className="fine">
            Full DPWH member-review map snapshotted {date(nationalTotals.generatedAt)} from the national reviewer
            (undocumented status endpoint, refreshed every build) — Quezon City lines join it by Budget API project id.
            Submit your own on the <External href="https://budget.bettergov.ph/hgab/2027/review">national reviewer</External>.
          </p>
        </section>
      )}
      {allStatusQuery.isError && (
        <p className="fine">
          National reviewer totals could not be loaded right now; per-project member chips use the bundled QC snapshot.{' '}
          <button type="button" className="link-button" onClick={() => void allStatusQuery.refetch()}>
            Try again
          </button>
        </p>
      )}

      <div className="toolbar" role="group" aria-label="Pick your district">
        <label className="field field-grow">
          <span className="label">Your legislative district</span>
          <select value={district} onChange={(e) => setSearch({ district: e.target.value || undefined, office: undefined })}>
            <option value="">All of Quezon City (both DEOs)</option>
            {DISTRICT_OPTIONS.map((d) => (
              <option key={d.id} value={d.label}>
                {d.label}
              </option>
            ))}
          </select>
        </label>
        {servedOffices && servedOffices.labels.length > 0 && (
          <p className="fine" style={{ flex: '2 1 260px' }}>
            Served by {servedOffices.labels.map(shortOffice).join(' and ')} — office figures are shared whole and never
            split between districts; a title naming your barangay is the surest sign a line is in your district.
          </p>
        )}
      </div>

      <section className="section" aria-labelledby="rv-progress-h">
        <h2 id="rv-progress-h" className="section-h">Review progress</h2>
        <div className="groups" role="group" aria-label="Review queues">
          {categories.map((c) => {
            const pct = c.rows.length ? Math.round((c.reviewed / c.rows.length) * 100) : 0;
            return (
              <button
                key={c.key}
                type="button"
                className={`group-tile${category === c.key ? ' active' : ''}`}
                aria-pressed={category === c.key}
                onClick={() => setSearch({ category: c.key === 'all' ? undefined : c.key })}
              >
                <span className="group-label">{c.label}</span>
                <span className="group-count num">
                  {c.reviewed}/{count(c.rows.length)}
                </span>
                <span className="group-php num">
                  {pct}% reviewed · {php(c.php)}
                </span>
                <span className="group-php num">Members reviewed {count(c.member)}</span>
              </button>
            );
          })}
        </div>
        {reviewedCount > 0 && (
          <p className="fine">
            {count(reviewedCount)} review(s) saved on this device.{' '}
            <button
              type="button"
              className="link-button"
              onClick={() => downloadText('quezon-city-reviews.txt', reviewsSummary(scope.projects, reviews), 'text/plain;charset=utf-8')}
            >
              Download my reviews (.txt)
            </button>{' '}
            to hand to your representative.
          </p>
        )}
      </section>

      <form onSubmit={onSubmit} className="toolbar" role="search">
        <label className="field field-grow">
          <span className="label">Find a project (barangay, road, school…)</span>
          <input type="search" value={draftQ} onChange={(e) => setDraftQ(e.target.value)} placeholder="e.g. Batasan Hills, drainage…" />
        </label>
        <label className="field">
          <span className="label">Status</span>
          <select value={status} onChange={(e) => setSearch({ status: e.target.value || undefined })}>
            <option value="">Any status</option>
            {[...new Set(districtRows.map((p) => p.bridge_group))].map((g) => (
              <option key={g} value={g}>
                {districtRows.find((p) => p.bridge_group === g)?.status_label ?? g}
              </option>
            ))}
          </select>
        </label>
        {offices.length > 1 && (
          <label className="field">
            <span className="label">DPWH office</span>
            <select value={officeFilter} onChange={(e) => setSearch({ office: e.target.value || undefined })}>
              <option value="">Any office</option>
              {offices.map(([o, n]) => (
                <option key={o} value={o}>
                  {shortOffice(o)} ({count(n)})
                </option>
              ))}
            </select>
          </label>
        )}
        <label className="field">
          <span className="label">Sort</span>
          <select value={sort} onChange={(e) => setSearch({ sort: e.target.value === 'budget' ? undefined : e.target.value })}>
            <option value="budget">Largest budget</option>
            <option value="score">Most red flags</option>
            <option value="change">Biggest change</option>
            <option value="title">Name</option>
          </select>
        </label>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 8 }}>
          <input
            type="checkbox"
            checked={hideReviewed}
            onChange={(e) => setSearch({ hide: e.target.checked ? '1' : undefined })}
          />
          <span>Hide reviewed</span>
        </label>
        <label className="field" style={{ flexDirection: 'row', alignItems: 'center', gap: 6, paddingBottom: 8 }}>
          <input
            type="checkbox"
            checked={memberOnly}
            onChange={(e) => setSearch({ member: e.target.checked ? '1' : undefined })}
          />
          <span>Has member review</span>
        </label>
        <button type="submit" className="button button-primary">
          Search
        </button>
      </form>

      <div className="review-layout">
        <section aria-labelledby="rv-list-h">
          <h2 id="rv-list-h" className="section-h">
            {count(filtered.length)} project(s) in this queue
          </h2>
          {filtered.length === 0 ? (
            <p className="state">No project matches these filters. Clear the district, status or search.</p>
          ) : (
            <>
              <ul className="review-list">
                {filtered.slice(0, shown).map((p) => {
                  const mine = reviews[p.key];
                  const score = redFlagScore(p);
                  return (
                    <li key={p.key}>
                    <button
                      type="button"
                      data-review-key={p.key}
                      className={`review-row${selected?.key === p.key ? ' active' : ''}`}
                      aria-pressed={selected?.key === p.key}
                      onClick={() => setSelectedKey(p.key)}
                    >
                      <span className="status">
                        <span className={`status-dot g-${p.bridge_group}`} aria-hidden="true" />
                        <span>{mine ? `${VERDICT_LABELS[mine.verdict]} · reviewed by you` : suggestedLabel(score.score)}</span>
                        {p.held && <span className="tag tag-warn">unconfirmed</span>}
                        {(() => {
                          const m = memberOf(p);
                          if (!m) return null;
                          const label = memberVerdictLabel(m.verdict);
                          const cls =
                            m.verdict === 'needs_immediate_attention'
                              ? 'tag tag-warn'
                              : m.verdict === 'satisfactory'
                                ? 'tag tag-office'
                                : 'tag tag-place';
                          return (
                            <span className={cls}>
                              Members: {label ?? 'in review'} ({count(m.reviews)})
                            </span>
                          );
                        })()}
                      </span>
                      <span className="project-title" style={{ display: 'block', marginTop: 4 }}>{p.title}</span>
                      <span className="project-meta">
                        <span>{p.office ? shortOffice(p.office) : 'Central Office'}</span>
                        {p.region && <span>{p.region}</span>}
                        <span className="num">{php(p.house_php ?? p.nep_php)}</span>
                        <span>{count(score.score)} flag point(s)</span>
                      </span>
                    </button>
                    </li>
                  );
                })}
              </ul>
              {filtered.length > shown && (
                <div className="more">
                  <span className="muted">Showing {count(shown)} of {count(filtered.length)}</span>
                  <button type="button" className="button" onClick={() => setShown((n) => n + PAGE)}>
                    Show {count(Math.min(PAGE, filtered.length - shown))} more
                  </button>
                </div>
              )}
            </>
          )}
        </section>

        <section aria-labelledby="rv-panel-h">
          <h2 id="rv-panel-h" className="section-h">Review a project</h2>
          {!reviewsLoaded ? (
            <p className="state" role="status"><span className="spinner" aria-hidden="true" /> Loading your saved reviews…</p>
          ) : selected ? (
            <ReviewPanel
              key={selected.key}
              project={selected}
              districtLabel={district || null}
              servedLabels={officeDistricts.get(officeKey(selected.office))?.labels ?? []}
              saved={reviews[selected.key] ?? null}
              memberStatus={memberOf(selected)}
              onSave={(review) => {
                const ok = persist(selected.key, review);
                if (ok && hideReviewed) {
                  const next = filtered.slice(selectedIndex + 1).find((p) => !reviews[p.key]);
                  if (next) goTo(filtered.indexOf(next));
                }
                return ok;
              }}
              onRemove={() => persist(selected.key, null)}
              onPrev={selectedIndex > 0 ? () => goTo(selectedIndex - 1) : null}
              onNext={selectedIndex >= 0 && selectedIndex < filtered.length - 1 ? () => goTo(selectedIndex + 1) : null}
            />
          ) : (
            <p className="state">Pick a project from the queue.</p>
          )}
        </section>
      </div>

      <section className="section" aria-labelledby="rv-how-h" style={{ marginTop: '2.5rem' }}>
        <h2 id="rv-how-h" className="section-h">How to review a project</h2>
        <ol className="plain-list numbered-list">
          <li><strong>Pick your district</strong> (or all of Quezon City) — shared DEO lines stay whole, labelled with every district the office serves.</li>
          <li><strong>Open a flagged project first</strong> — House insertions and unconfirmed matches start at the top of the queue.</li>
          <li><strong>Check the amounts against the source pages</strong> — the NEP/House PDF page links on the project record are the documents themselves.</li>
          <li><strong>Tick what you verified, set a verdict, add a note</strong> — what is missing, unclear, or already visible on the ground.</li>
          <li><strong>Save, then send it</strong> — reviews stay on this device; download them or bring the findings to your representative with the <Link to="/letter">letter</Link>.</li>
        </ol>
        <p className="fine">
          Red-flag score (from API fields only): +2 in the House bill only, +2 in the NEP only, +2 unconfirmed match, +1
          per API flag, +1 when a paired amount changed by more than half. Scores only order the queue — a high score is
          a reason to look, not a finding. The documents do not say who asked for any project.
        </p>
        <p className="fine">
          Member reviews on the national reviewer (budget.bettergov.ph) are not in the Budget API and carry no project
          key this portal can join on, so they cannot be shown per Quezon City project here — QC verdicts above are your
          own, saved on this device. The national queue is at{' '}
          <External href="https://budget.bettergov.ph/hgab/2027/review">budget.bettergov.ph/hgab/2027/review</External>.
        </p>
      </section>
    </>
  );
}

function ReviewPanel({
  project: p,
  districtLabel,
  servedLabels,
  saved,
  memberStatus,
  onSave,
  onRemove,
  onPrev,
  onNext,
}: {
  project: ScopedProject;
  districtLabel: string | null;
  servedLabels: string[];
  saved: StoredReview | null;
  memberStatus?: MemberReviewStatus | null;
  onSave: (r: StoredReview) => boolean;
  onRemove: () => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
}) {
  const [verdict, setVerdict] = useState<ReviewVerdict>(saved?.verdict ?? 'needs-attention');
  const [notes, setNotes] = useState(saved?.notes ?? '');
  const [checks, setChecks] = useState<string[]>(saved?.checks ?? []);
  const [justSaved, setJustSaved] = useState(false);
  const [saveFailed, setSaveFailed] = useState(false);
  const dirty = () => {
    setJustSaved(false);
    setSaveFailed(false);
  };

  const detailQuery = useQuery({
    ...projectQueryOptions(p.dataset, p.id),
  });
  const detail = detailQuery.data?.data;
  const senate = senateForProject(p.dataset, p.id);
  const alsoSenate = senate ?? senateRows('cr').find((r) => r.house_id === p.id) ?? null;
  const reviewerRow = reviewerForProject(p.dataset, p.id);
  const member = memberStatus ?? reviewerRow?.member ?? null;
  const checklist = documentChecklist(p, alsoSenate);
  const score = redFlagScore(p);
  const housePage = p.pdf_url.hgab3 ? p.hgab3_page : p.hgab2_page;
  // Only letter-link when the reader picked a district — in All-QC mode any
  // single district would be arbitrary.
  const letterId = districtLabel
    ? DISTRICT_OPTIONS.find((d) => d.label === districtLabel)?.id
    : undefined;

  const toggleCheck = (id: string) => {
    dirty();
    setChecks((prev) => (prev.includes(id) ? prev.filter((c) => c !== id) : [...prev, id]));
  };

  const save = () => {
    const ok = onSave({ verdict, notes, checks, updatedAt: new Date().toISOString() });
    setJustSaved(ok);
    setSaveFailed(!ok);
  };

  return (
    <article className="ocard review-panel">
      <div className="more" style={{ marginTop: 0 }}>
        <button type="button" className="button button-quiet" disabled={!onPrev} onClick={onPrev ?? undefined}>
          ← Prev
        </button>
        <button type="button" className="button button-quiet" disabled={!onNext} onClick={onNext ?? undefined}>
          Next →
        </button>
        <ProjectLink dataset={p.dataset} id={p.id}>Full project page →</ProjectLink>
      </div>

      <h3 style={{ margin: '10px 0 4px' }}>{p.title}</h3>
      <p className="project-meta">
        <span className="label">{p.dataset.toUpperCase()}</span>
        <span>{p.office ? shortOffice(p.office) : 'DPWH Central Office'}</span>
        {p.region && <span>{p.region}</span>}
        {servedLabels.length > 0 && <span>Serves {servedLabels.join('; ')}</span>}
      </p>

      <table className="amounts">
        <caption>Amounts as published — compared per version, never added</caption>
        <thead>
          <tr>
            <th scope="col">Version</th>
            <th scope="col">Amount</th>
            <th scope="col">Source</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">NEP</th>
            <td className="num r" title={phpFull(p.nep_php)}>{php(p.nep_php)}</td>
            <td>{p.pdf_url.nep ? <External href={p.pdf_url.nep}>{p.nep_page ? `NEP p. ${p.nep_page}` : 'NEP PDF'}</External> : '—'}</td>
          </tr>
          <tr>
            <th scope="row">House bill</th>
            <td className="num r strong" title={phpFull(p.house_php)}>{php(p.house_php)}</td>
            <td>
              {p.pdf_url.hgab3 || p.pdf_url.hgab2 ? (
                <External href={(p.pdf_url.hgab3 ?? p.pdf_url.hgab2)!}>{housePage ? `HB p. ${housePage}` : 'HB PDF'}</External>
              ) : '—'}
            </td>
          </tr>
          {alsoSenate && (
            <tr>
              <th scope="row">Senate {(alsoSenate.version ?? 'r2') === 'r2' ? '(2nd reading)' : '(committee report)'}</th>
              <td className="num r" title={phpFull(alsoSenate.senate_php)}>{alsoSenate.senate_php === 0 ? '₱0' : php(alsoSenate.senate_php)}</td>
              <td>
                {senatePdfUrl(alsoSenate.dataset, alsoSenate.senate_page, alsoSenate.version ?? 'r2') ? (
                  <External href={senatePdfUrl(alsoSenate.dataset, alsoSenate.senate_page, alsoSenate.version ?? 'r2')!}>
                    {alsoSenate.senate_page ? `Senate p. ${alsoSenate.senate_page}` : 'Senate annex'}
                  </External>
                ) : '—'}
              </td>
            </tr>
          )}
        </tbody>
      </table>

      <p className="small">
        <StatusChip group={p.bridge_group} label={p.status_label} held={p.held} />
        {score.reasons.length > 0 && <span className="muted"> · Score {score.score}: {score.reasons.join('; ')}</span>}
      </p>
      {p.flags.length > 0 && (
        <p className="small muted">API flags: {p.flags.join(', ')}</p>
      )}
      {reviewerRow ? (
        <>
          <h4 className="sub-h">National reviewer</h4>
          {member ? (
            <p className="small">
              <strong>Members:</strong> {memberVerdictLabel(member.verdict) ?? 'review in progress'} ·{' '}
              {count(member.reviews)} review(s)
              {member.verdicts && (
                <>
                  {' '}— satisfactory {member.verdicts.satisfactory} · needs attention{' '}
                  {member.verdicts.needs_attention} · needs immediate attention{' '}
                  {member.verdicts.needs_immediate_attention}
                </>
              )}
              {member.updatedAt && <span className="muted"> · updated {date(member.updatedAt)}</span>}
            </p>
          ) : (
            <p className="small muted">No member review yet on the national reviewer.</p>
          )}
          <p className="small">
            Reviewer flags ({count(reviewerRow.redFlagCount)}):{' '}
            {reviewerRow.flags.length ? (
              reviewerRow.flags.map((f) => (
                <span key={f.code} className="tag tag-place" title={`${f.code} · ${f.family}`}>
                  {f.label}
                </span>
              ))
            ) : (
              <span className="muted">none</span>
            )}
          </p>
          <p className="small muted">
            Key documents found: {reviewerRow.docsFound} of {count(REVIEW_SNAPSHOT.namedTypes.length)} ({REVIEW_SNAPSHOT.namedTypes.join(', ')}).{' '}
            <External href="https://budget.bettergov.ph/hgab/2027/review">Open the national reviewer</External> · snapshot{' '}
            {reviewsSnapshotDate()}
          </p>
        </>
      ) : (
        <p className="small muted">
          Not in the national reviewer dataset (House-bill DPWH lines only — this line may be NEP-only).
        </p>
      )}
      {detailQuery.isPending && <p className="state" role="status"><span className="spinner" aria-hidden="true" /> Loading the full record…</p>}
      {detail && (
        <p className="small muted">
          Reading status: {detail.labels.reading?.label ?? '—'} · Match: {detail.labels.match?.label ?? '—'} · Zone:{' '}
          {detail.labels.zone?.label ?? '—'}
          {typeof detail.confidence === 'number' && <> · Match confidence {Math.round(detail.confidence * 100)}%</>}
        </p>
      )}

      <h4 className="sub-h">Mga dokumento sa record</h4>
      <ul className="plain-list">
        {checklist.map((c) => (
          <li key={c.id}>
            <label style={{ display: 'flex', gap: 8, alignItems: 'baseline' }}>
              <input type="checkbox" checked={checks.includes(c.id)} onChange={() => toggleCheck(c.id)} />
              <span>
                <strong>{c.found ? '✓' : '✗'} {c.label}</strong>
                {c.detail && <span className="muted"> — {c.detail}</span>}
              </span>
            </label>
          </li>
        ))}
      </ul>

      <h4 className="sub-h">Review mo</h4>
      <label className="field">
        <span className="label">Verdict</span>
        <select value={verdict} onChange={(e) => { dirty(); setVerdict(e.target.value as ReviewVerdict); }}>
          {(Object.keys(VERDICT_LABELS) as ReviewVerdict[]).map((v) => (
            <option key={v} value={v}>{VERDICT_LABELS[v]}</option>
          ))}
        </select>
      </label>
      <p className="fine">{VERDICT_GLOSSES[verdict]}</p>
      <label className="field" style={{ marginTop: 10 }}>
        <span className="label">Notes (ano ang na-verify mo, ano ang kulang o hindi malinaw)</span>
        <textarea
          value={notes}
          onChange={(e) => { dirty(); setNotes(e.target.value); }}
          rows={4}
          placeholder="Hal. Tugma ang amount sa HB p. 214. Binanggit ang barangay sa title, pero walang coordinates — hindi pa mahanap sa ground."
          style={{ font: 'inherit', padding: '8px 10px', border: '1px solid var(--rule)', background: 'var(--paper)', color: 'var(--ink)' }}
        />
      </label>
      <div className="more">
        <button type="button" className="button button-primary" onClick={save}>
          I-save ang review
        </button>
        {saved && (
          <button type="button" className="button button-quiet" onClick={onRemove}>
            Tanggalin ang review
          </button>
        )}
        <span aria-live="polite" className="muted small">
          {saveFailed
            ? 'Hindi ma-save sa device na ito (hindi available ang storage) — i-copy ang notes mo bago umalis sa page.'
            : justSaved
              ? 'Na-save sa device na ito.'
              : saved
                ? `Na-save ${date(saved.updatedAt)} — sa device na ito lang.`
                : 'Hindi ipinapasa kahit saan — naka-save sa device na ito.'}
        </span>
      </div>

      {letterId && (
        <p className="small">
          May findings na dapat i-raise? <Link to="/letter/$slug" params={{ slug: letterSlug(letterId) }}>Magsulat sa representative mo →</Link>
        </p>
      )}
    </article>
  );
}

export function reviewSummaryLine(p: ScopedProject): string {
  return `${p.title} — ${php(p.house_php ?? p.nep_php)}`;
}

export { summarise };
export const REVIEW_DATASETS = DATASET_KEYS;
