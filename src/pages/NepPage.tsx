/**
 * /nep — the National Expenditure Program as submitted, for Quezon City:
 * every line in this portal's scope that carries a NEP amount, largest
 * first, with the House bill beside it for comparison. A proposal, not
 * yet a law; amounts are compared per version, never added.
 */
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { useQuery } from '@tanstack/react-query';
import { Await, External } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { downloadText, projectsCsv } from '../lib/csv';
import { count, php, phpDelta, phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { nepOverviewQueryOptions, nepRollupQueryOptions } from '../lib/queries';
import { ProjectRowsTable } from './ExplorePage';

const PAGE = 100;

export default function NepPage() {
  const { scope } = usePortal();
  const [shown, setShown] = useState(PAGE);
  return (
    <main className="page main">
      <PageHead eyebrow={<>NEP 2027<span className="sep">·</span>Quezon City</>} title="Ang budget ayon sa isinumite">
        <p>
          Ang National Expenditure Program ay proposed budget ng Presidente, isinusumite sa Congress
          tuwing August. Ito ang Quezon City lines na dala nito — ang starting point na sinusukat ng
          bawat kasunod na version. Proposal ito, hindi pa batas.
        </p>
      </PageHead>
      <NepContext />
      <Await state={scope} what="the NEP lines">
        {(s) => {
          const rows = s.projects.filter((p) => p.nep_php != null).sort((a, b) => (b.nep_php ?? 0) - (a.nep_php ?? 0));
          const total = rows.reduce((a, p) => a + (p.nep_php ?? 0), 0);
          return (
            <>
              <dl className="stats">
                <div>
                  <dt className="label">Quezon City lines in the NEP</dt>
                  <dd className="stat num">{count(rows.length)}</dd>
                  <dd className="stat-sub">of {count(s.projects.length)} lines in this portal</dd>
                </div>
                <div>
                  <dt className="label">NEP total (scope)</dt>
                  <dd className="stat num" title={phpFull(total)}>{php(total)}</dd>
                  <dd className="stat-sub">compared with the House bill, never added</dd>
                </div>
              </dl>

              <section className="section" aria-labelledby="nep-list-h" style={{ marginTop: '2rem' }}>
                <div className="list-head">
                  <h2 id="nep-list-h" className="section-h">Every NEP line, largest first</h2>
                  <button type="button" className="button button-quiet" onClick={() => downloadText('quezon-city-nep-2027.csv', projectsCsv(rows))}>
                    Download CSV ({count(rows.length)})
                  </button>
                </div>
                <ProjectRowsTable rows={rows.slice(0, shown)} caption="Quezon City lines with a NEP amount, largest first" />
                {rows.length > shown && (
                  <div className="more">
                    <span className="muted">Showing {count(shown)} of {count(rows.length)}</span>
                    <button type="button" className="button" onClick={() => setShown((n) => n + PAGE)}>
                      Show {count(Math.min(PAGE, rows.length - shown))} more
                    </button>
                    <button type="button" className="button button-quiet" onClick={() => setShown(rows.length)}>
                      Show all
                    </button>
                  </div>
                )}
                <p className="fine">
                  Search and filters: <Link to="/">the project list</Link>. What the House did to these lines:{' '}
                  <Link to="/leaderboard">leaderboards</Link>. What the Senate did: <Link to="/senate">Senate 2027</Link>.
                </p>
              </section>
            </>
          );
        }}
      </Await>
    </main>
  );
}

/**
 * National context from the NEP API (/api/v1/nep/2027): the whole submitted
 * budget, DPWH's share, DPWH's NCR region amount, and the two Quezon City
 * DEOs as operating units. Operating-unit totals cover every NEP line under
 * the office — a different basis from the named-project sums above, and
 * labelled as such. Degrades to a note if the NEP endpoints fail.
 */
function NepContext() {
  const overview = useQuery(nepOverviewQueryOptions());
  const units = useQuery(nepRollupQueryOptions('18', 'operating_unit'));
  const regions = useQuery(nepRollupQueryOptions('18', 'region'));

  if (overview.isPending || units.isPending) {
    return (
      <p className="state" role="status" style={{ marginBottom: '2rem' }}>
        <span className="spinner" aria-hidden="true" /> Loading the national NEP context…
      </p>
    );
  }
  if (overview.isError || !overview.data) {
    return (
      <p className="fine" style={{ marginBottom: '2rem' }}>
        The national NEP context could not be loaded right now; the Quezon City lines below are unaffected.{' '}
        <button type="button" className="link-button" onClick={() => void overview.refetch()}>
          Try again
        </button>
      </p>
    );
  }

  const data = overview.data.data;
  const dpwh = data.departments.find((d) => d.id === '18');
  const qcUnits = (units.data?.data ?? []).filter((r) => /^Quezon City \d/.test(r.description));
  const ncr = (regions.data?.data ?? []).find((r) => r.code === '13');
  const pctText = (v: number | null) => (v == null ? 'n/a' : `${v.toFixed(1)}%`);

  return (
    <section className="section" aria-labelledby="nep-context-h">
      <h2 id="nep-context-h" className="section-h">The NEP in the national budget</h2>
      <dl className="stats">
        <div>
          <dt className="label">National NEP 2027</dt>
          <dd className="stat num" title={phpFull(data.national.amount)}>{php(data.national.amount)}</dd>
          <dd className="stat-sub">
            {phpDelta(data.national.delta)} vs 2026 ({pctText(data.national.pct)}) · {count(data.national.line_items)} lines
          </dd>
        </div>
        {dpwh && (
          <div>
            <dt className="label">DPWH in the NEP</dt>
            <dd className="stat num" title={phpFull(dpwh.amount)}>{php(dpwh.amount)}</dd>
            <dd className="stat-sub">
              {phpDelta(dpwh.delta)} vs 2026 ({pctText(dpwh.pct)}) · {count(dpwh.line_items)} lines
            </dd>
          </div>
        )}
        {ncr && (
          <div>
            <dt className="label">DPWH NEP in NCR</dt>
            <dd className="stat num" title={phpFull(ncr.amount)}>{php(ncr.amount)}</dd>
            <dd className="stat-sub">
              {phpDelta(ncr.delta)} vs 2026 · {count(ncr.count)} lines (region as listed)
            </dd>
          </div>
        )}
      </dl>

      {regions.isError && (
        <p className="fine">
          The NCR region rollup could not be loaded right now.{' '}
          <button type="button" className="link-button" onClick={() => void regions.refetch()}>
            Try again
          </button>
        </p>
      )}
      {units.isError && (
        <p className="fine">
          The DPWH operating-unit rollup could not be loaded right now, so the QC DEO table below is missing.{' '}
          <button type="button" className="link-button" onClick={() => void units.refetch()}>
            Try again
          </button>
        </p>
      )}

      {qcUnits.length > 0 && (
        <>
          <h3 className="sub-h">Quezon City DEOs as NEP operating units</h3>
          <table className="amounts">
            <caption>NEP operating-unit totals for the Quezon City district engineering offices (all NEP lines under each office)</caption>
            <thead>
              <tr>
                <th scope="col">Operating unit</th>
                <th scope="col">NEP lines</th>
                <th scope="col">NEP amount</th>
                <th scope="col">Change vs 2026</th>
              </tr>
            </thead>
            <tbody>
              {qcUnits.map((r) => (
                <tr key={r.code}>
                  <th scope="row">{r.description}</th>
                  <td className="num">{count(r.count)}</td>
                  <td className="num r" title={phpFull(r.amount)}>{php(r.amount)}</td>
                  <td className="num r" title={phpFull(r.delta)}>
                    {phpDelta(r.delta)} ({pctText(r.pct)})
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="fine">
            Operating-unit totals cover every NEP line under the office — beside, not instead of, the named-project lists
            below (different bases; compare within a basis, never add across). Sources:{' '}
            <External href="https://budget.bettergov.ph/api/v1/nep/2027">NEP overview API</External> ·{' '}
            <External href="https://budget.bettergov.ph/api/v1/nep/2027/departments/18/rollups/operating_unit?limit=200">
              DPWH operating-unit rollup
            </External>
            .
          </p>
        </>
      )}
    </section>
  );
}
