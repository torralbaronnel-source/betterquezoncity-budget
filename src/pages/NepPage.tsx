/**
 * /nep — the National Expenditure Program as submitted, for Quezon City:
 * every line in this portal's scope that carries a NEP amount, largest
 * first, with the House bill beside it for comparison. A proposal, not
 * yet a law; amounts are compared per version, never added.
 */
import { useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Await } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { downloadText, projectsCsv } from '../lib/csv';
import { count, php, phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { ProjectRowsTable } from './ExplorePage';

const PAGE = 100;

export default function NepPage() {
  const { scope } = usePortal();
  const [shown, setShown] = useState(PAGE);
  return (
    <main className="page main">
      <PageHead eyebrow={<>NEP 2027<span className="sep">·</span>Quezon City</>} title="The budget as submitted">
        <p>
          The National Expenditure Program is the President’s proposed budget, submitted to Congress each August. These
          are the Quezon City lines it carries — the starting point every later version is measured against. A proposal,
          not yet a law.
        </p>
      </PageHead>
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
