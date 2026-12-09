/**
 * /methodology — how the figures are paired, the source documents, and the
 * checks against published totals. Pairing words, documents and checks all
 * come from the Budget API (overview, /documents, /reconciliation); only
 * the framing text is this portal's.
 */
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { BRIDGE_GROUPS, type Overview } from '../api/types';
import { Await, Disclaimers, External, safeHref } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { count, date, php, phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { summarise, type ScopeResult } from '../lib/scope';
import { documentsQueryOptions, reconciliationQueryOptions } from '../lib/queries';

export default function Methodology() {
  const { scope, overview } = usePortal();
  return (
    <main className="page main">
      <Await state={scope} what="the portal’s projects">
        {(s) => (
          <Await state={overview} what="the data notes">
            {(ov) => <MethodologyView scope={s} overview={ov.data} />}
          </Await>
        )}
      </Await>
    </main>
  );
}

function MethodologyView({ scope, overview }: { scope: ScopeResult; overview: Overview }) {
  // Secondary catalogues load locally: a failure here degrades its own
  // section with a retry, never the whole page.
  const docsQuery = useQuery(documentsQueryOptions());
  const reconQuery = useQuery(reconciliationQueryOptions());
  const documents = docsQuery.data?.data ?? [];
  const checks = reconQuery.data?.data ?? [];
  const summary = summarise(scope.projects);
  const groups = overview.datasets[0]?.bridge.groups;
  const meta = scope.meta;

  const byStatus = new Map<string, number>();
  for (const c of checks) byStatus.set(c.status_label, (byStatus.get(c.status_label) ?? 0) + 1);
  const dpwhChecks = checks.filter((c) => c.dataset === 'dpwh');

  return (
    <>
      <PageHead eyebrow={<>Methodology<span className="sep">·</span>Quezon City</>} title="How these figures are put together">
        <p>
          Every amount on this portal is a line in a published document, read by the BetterGov.ph Budget API and shown
          here whole, for Quezon City only. This page lists the documents, the pairing rules, and the checks — so each
          figure can be traced back to its page.
        </p>
      </PageHead>

      <section className="section" aria-labelledby="m-rules-h">
        <h2 id="m-rules-h" className="section-h">The rules the API publishes</h2>
        <ul className="plain-list">
          {overview.rules.map((r) => (
            <li key={r}>{r}</li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="m-trace-h">
        <h2 id="m-trace-h" className="section-h">Trace any figure in four steps</h2>
        <ol className="plain-list numbered-list">
          <li>
            <strong>Open the project page.</strong> Each amount sits beside the version it came from — NEP, House bill,
            Senate — and a dash means that version has no such line, never zero.
          </li>
          <li>
            <strong>Read the status word.</strong> “In the House bill only” and “in the NEP only” are candidates for
            review; “unconfirmed match” means the pairing rests on a similar name, not an exact one.
          </li>
          <li>
            <strong>Open the source page.</strong> The “NEP p. n” / “HB p. n” link opens the published PDF at that page —
            the document itself, not a summary of it.
          </li>
          <li>
            <strong>Check the checks.</strong> The reconciliation below re-adds the portal’s copy against the totals the
            documents publish, check by check.
          </li>
        </ol>
      </section>

      <section className="section" aria-labelledby="m-pair-h">
        <h2 id="m-pair-h" className="section-h">How a NEP line and a House-bill line are paired</h2>
        <p className="section-lede">
          A line that appears in both documents is one project with two amounts. A line in only one document is a
          candidate — for insertion, deletion, renaming or re-scoping — never a confirmed change. The documents do not
          say who asked for any project.
        </p>
        <table className="amounts">
          <caption>Status groups as the API words them, with Quezon City counts</caption>
          <thead>
            <tr>
              <th scope="col">Status</th>
              <th scope="col">Quezon City lines</th>
              <th scope="col">What it means</th>
            </tr>
          </thead>
          <tbody>
            {BRIDGE_GROUPS.map((g) => {
              const info = groups?.[g];
              const cell = summary.groups[g];
              if (!info) return null;
              return (
                <tr key={g}>
                  <th scope="row">
                    <span className={`status-dot g-${g}`} aria-hidden="true" /> {info.label}
                    <span className="project-meta"><span>{info.sub}</span></span>
                  </th>
                  <td className="num">{count(cell.rows)}</td>
                  <td>{info.help}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="fine">
          “Unconfirmed match” marks a pairing made on a similar name rather than an exact one; {count(summary.unconfirmed)}{' '}
          Quezon City lines carry it. Amounts are compared, never added across versions.
        </p>
      </section>

      <section className="section" id="documents" aria-labelledby="m-docs-h">
        <h2 id="m-docs-h" className="section-h">The source documents</h2>
        <p className="section-lede">
          The published PDFs behind the comparison, as the API catalogues them. Page numbers on this portal are positions
          in these files.
        </p>
        {docsQuery.isPending && (
          <p className="state" role="status">
            <span className="spinner" aria-hidden="true" /> Loading the document catalogue…
          </p>
        )}
        {docsQuery.isError && (
          <p className="state state-error" role="alert">
            Could not load the document catalogue.{' '}
            <button type="button" className="button" onClick={() => void docsQuery.refetch()}>
              Try again
            </button>
          </p>
        )}
        <ul className="docs">
          {documents.map((d) => (
            <li key={d.key}>
              {d.pdf_url ? <External href={d.pdf_url}>{d.title}</External> : <strong>{d.title}</strong>}{' '}
              <span className="muted small">
                {d.stage_label ?? d.stage}
                {d.reading ? ` · reading ${d.reading}` : ''}
                {d.volume ? ` · Vol. ${d.volume}` : ''}
                {d.pages ? ` · file pages ${count(d.pages.from)}–${count(d.pages.to)}` : ''}
                {d.bytes ? ` · ${(d.bytes / 1_000_000).toFixed(1)} MB` : ''}
              </span>
              {d.source_url && safeHref(d.source_url) && (
                <span className="muted small">
                  {' '}· <a href={d.source_url} target="_blank" rel="noopener">{d.source_name ?? 'where it was published'}</a>
                </span>
              )}
              {d.notes && <p className="fine">{d.notes}</p>}
            </li>
          ))}
        </ul>
      </section>

      <section className="section" aria-labelledby="m-checks-h">
        <h2 id="m-checks-h" className="section-h">Checks against the published totals</h2>
        <p className="section-lede">
          The API re-adds its own copy of each document and compares the totals with the figures the documents publish
          {reconQuery.isPending ? '…' : reconQuery.isError ? ' — the checks could not be loaded right now.' : (
            <>
              : {[...byStatus.entries()].map(([label, n]) => `${count(n)} ${label.toLowerCase()}`).join(', ')} of{' '}
              {count(checks.length)} checks (all four programs, national figures — the Quezon City lines above are part of
              the DPWH set).
            </>
          )}
        </p>
        {reconQuery.isError && (
          <p className="state state-error" role="alert">
            Could not load the checks.{' '}
            <button type="button" className="button" onClick={() => void reconQuery.refetch()}>
              Try again
            </button>
          </p>
        )}
        {reconQuery.data && (
        <table className="amounts">
          <caption>DPWH checks: this portal's copy against the published figure</caption>
          <thead>
            <tr>
              <th scope="col">Check</th>
              <th scope="col">Ours</th>
              <th scope="col">Published</th>
              <th scope="col">Difference</th>
              <th scope="col">Status</th>
            </tr>
          </thead>
          <tbody>
            {dpwhChecks.map((c, i) => (
              <tr key={i}>
                <th scope="row">{c.check}</th>
                <td className="num r" title={phpFull(c.ours_php)}>{php(c.ours_php)}</td>
                <td className="num r" title={phpFull(c.theirs_php)}>{php(c.theirs_php)}</td>
                <td className="num r" title={phpFull(c.diff_php)}>{c.diff_php === 0 ? '₱0' : php(c.diff_php)}</td>
                <td>{c.status_label}</td>
              </tr>
            ))}
          </tbody>
        </table>
        )}
        <p className="fine">A difference marked “explained” is accounted for in the API’s note for that check; the note travels with the record.</p>
      </section>

      <section className="section" aria-labelledby="m-senate-h">
        <h2 id="m-senate-h" className="section-h">The Senate figures</h2>
        <p>
          The Budget API has no Senate endpoints, so the Senate amounts come from BetterGov’s published Senate parquet
          files, filtered to Quezon City at build time. <Link to="/senate">The Senate page</Link> lists the files and the
          check date.
        </p>
        <Disclaimers items={scope.disclaimers} compact />
        <p className="fine">
          Data version: comparison{' '}
          <a href={`${meta.source_repo}/tree/${meta.source_commit}`} target="_blank" rel="noopener">
            {meta.source_commit.slice(0, 7)}
          </a>
          , built {date(meta.built_at)}. Quezon City scope: the two DPWH district engineering offices, plus lines naming
          Quezon City in NCR. See <Link to="/about">About the data</Link> for every query this portal asks.
        </p>
      </section>
    </>
  );
}
