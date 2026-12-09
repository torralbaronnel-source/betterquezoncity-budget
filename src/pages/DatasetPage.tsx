/**
 * /infrastructure/$dataset — one FY2027 program for Quezon City: totals from
 * the API rows in scope, the second- vs third-reading sums, the largest
 * projects, and the lines whose amount changed. The map view of the
 * national site is represented by the geolocated lines (with map links).
 */
import { Link, useParams } from '@tanstack/react-router';
import { DATASET_KEYS, type DatasetKey } from '../config';
import { Await, External } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { topRows } from '../lib/boards';
import { downloadText, projectsCsv } from '../lib/csv';
import { count, php, phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { summarise } from '../lib/scope';
import { ProjectRowsTable } from './ExplorePage';

export default function DatasetPage() {
  const { dataset } = useParams({ strict: false }) as { dataset: string };
  const { scope, overview } = usePortal();
  const valid = (DATASET_KEYS as readonly string[]).includes(dataset);
  const key = dataset as DatasetKey;
  const info = overview.status === 'ready' ? overview.value.data.datasets.find((d) => d.key === key) : undefined;

  return (
    <main className="page main">
      <p className="crumbs">
        <Link to="/infrastructure">Infrastructure</Link> <span aria-hidden="true">→</span> {info?.short ?? key.toUpperCase()}
      </p>
      <PageHead
        eyebrow={<>FY2027<span className="sep">·</span>{info?.agency ?? 'Infrastructure'}<span className="sep">·</span>Quezon City</>}
        title={info?.label ?? key.toUpperCase()}
      >
        <p>{info?.summary ?? 'Program lines for Quezon City in the FY2027 budget.'}</p>
      </PageHead>

      {!valid ? (
        <p className="state">Unknown program. The portal carries the four infrastructure programs: {DATASET_KEYS.join(', ')}.</p>
      ) : (
        <Await state={scope} what="the project rows">
          {(s) => {
            const rows = s.projects.filter((p) => p.dataset === key);
            const summary = summarise(rows);
            const readings = {
              hgab2: rows.reduce((a, p) => a + (p.hgab2_php ?? 0), 0),
              hgab3: rows.reduce((a, p) => a + (p.hgab3_php ?? 0), 0),
            };
            const largest = topRows(rows, () => true, (p) => p.house_php ?? p.nep_php ?? 0, 25);
            const changes = topRows(rows, (p) => (p.delta_php ?? 0) !== 0, (p) => Math.abs(p.delta_php ?? 0), 25);
            const geo = rows.filter((p) => p.lon != null && p.lat != null);

            return (
              <>
                <dl className="stats">
                  <div>
                    <dt className="label">Quezon City lines</dt>
                    <dd className="stat num">{count(rows.length)}</dd>
                    <dd className="stat-sub">{info?.one_row}</dd>
                  </div>
                  <div>
                    <dt className="label">NEP</dt>
                    <dd className="stat num">{php(summary.nep.php)}</dd>
                    <dd className="stat-sub" title={phpFull(summary.nep.php)}>{count(summary.nep.rows)} with a NEP amount</dd>
                  </div>
                  <div>
                    <dt className="label">House bill · {info?.house_stage_label ?? 'third reading'}</dt>
                    <dd className="stat num stat-accent">{php(summary.house.php)}</dd>
                    <dd className="stat-sub" title={phpFull(summary.house.php)}>{count(summary.house.rows)} with a House amount · compared, not added</dd>
                  </div>
                  <div>
                    <dt className="label">With coordinates</dt>
                    <dd className="stat num">{count(geo.length)}</dd>
                    <dd className="stat-sub">geolocated in the API</dd>
                  </div>
                </dl>

                <section className="section" aria-labelledby="ds-readings-h">
                  <h2 id="ds-readings-h" className="section-h">Second reading against third reading</h2>
                  <p className="section-lede">
                    {info?.label ?? key.toUpperCase()} sums over the same Quezon City lines: second reading{' '}
                    <strong title={phpFull(readings.hgab2)}>{php(readings.hgab2)}</strong>, third reading{' '}
                    <strong title={phpFull(readings.hgab3)}>{php(readings.hgab3)}</strong>. The versions are compared, never added.
                  </p>
                </section>

                <section className="section" aria-labelledby="ds-largest-h">
                  <div className="list-head">
                    <h2 id="ds-largest-h" className="section-h">Largest projects</h2>
                    <button type="button" className="button button-quiet" onClick={() => downloadText(`quezon-city-${key}-fy2027.csv`, projectsCsv(rows))}>
                      Download CSV ({count(rows.length)})
                    </button>
                  </div>
                  <ProjectRowsTable rows={largest} caption={`Largest Quezon City ${info?.short ?? key} lines`} />
                </section>

                {changes.length > 0 && (
                  <section className="section" aria-labelledby="ds-changes-h">
                    <h2 id="ds-changes-h" className="section-h">Lines whose amount changed</h2>
                    <ProjectRowsTable rows={changes} caption="Quezon City lines with a NEP-to-House-bill change, biggest first" />
                  </section>
                )}

                {geo.length > 0 && (
                  <section className="section" aria-labelledby="ds-map-h">
                    <h2 id="ds-map-h" className="section-h">On the map ({count(geo.length)})</h2>
                    <ul className="flags">
                      {geo.slice(0, 20).map((p) => (
                        <li key={p.key}>
                          <External href={`https://www.google.com/maps?q=${p.lat},${p.lon}`}>{p.title}</External> — {php(p.house_php ?? p.nep_php)}
                        </li>
                      ))}
                    </ul>
                  </section>
                )}

                <p className="fine">
                  Full filtered list:{' '}
                  <Link to="/" search={{ program: key }} hash="projects">all {count(rows.length)} lines on the project list</Link>.
                  {info && (
                    <>
                      {' '}National program record: <External href={`https://budget.bettergov.ph/hgab/2027/${key}`}>budget.bettergov.ph</External>.
                    </>
                  )}
                </p>
              </>
            );
          }}
        </Await>
      )}
    </main>
  );
}
