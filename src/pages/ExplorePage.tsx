/**
 * /explore — Quezon City breakdowns of the FY2027 comparison, rolled up
 * live from the API rows the portal scope already fetched: by status,
 * program, office, program line and sub-line, plus the unconfirmed matches
 * and the geolocated lines. Nothing is hard-coded; every bar and total is
 * derived from those responses and links back to the filtered list.
 */
import { Link } from '@tanstack/react-router';
import type { BridgeGroup } from '../api/types';
import { BRIDGE_GROUPS } from '../api/types';
import { DATASET_KEYS, type DatasetKey } from '../config';
import { Await, External, ProjectLink } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { rollup, shortOffice, themeRows, topRows } from '../lib/boards';
import { count, php, phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { summarise, type ScopedProject } from '../lib/scope';

function Bar({ value, max }: { value: number; max: number }) {
  const pct = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0;
  return (
    <span className="hbar" aria-hidden="true">
      <i style={{ width: `${pct}%` }} />
    </span>
  );
}

export default function ExplorePage() {
  const { scope, overview } = usePortal();
  return (
    <main className="page main">
      <PageHead eyebrow={<>Explore<span className="sep">·</span>Quezon City FY2027</>} title="Quezon City, hatiin sa bawat paraang pinapayagan ng documents">
        <p>
          Breakdowns ng parehong API rows sa likod ng project list — ayon sa status, program, office,
          at budget line. Kada version ang amounts (inihambing ang NEP at House bill, hindi pinagsama);
          ipinapakita ng bars ang share ng pinakamalaking grupo.
        </p>
      </PageHead>
      <Await state={scope} what="the project rows">
        {(s) => {
          const rows = s.projects;
          const summary = summarise(rows);
          const datasets = overview.status === 'ready' ? overview.value.data.datasets : [];
          const programName = (k: string) => datasets.find((d) => d.key === k)?.short ?? k.toUpperCase();
          const byStatus = BRIDGE_GROUPS.map((g) => ({ g, cell: summary.groups[g] }));
          const maxStatusRows = Math.max(1, ...byStatus.map((b) => b.cell.rows));
          const byDataset = DATASET_KEYS.map((k) => ({ k, cell: summary.byDataset[k] })).filter((b) => b.cell);
          const maxDatasetHouse = Math.max(1, ...byDataset.map((b) => b.cell!.house_php));
          const byOffice = rollup(rows, (p) => p.office).sort((a, b) => b.house - a.house);
          const maxOfficeHouse = Math.max(1, ...byOffice.map((b) => b.house));
          const byProgramLine = rollup(rows, (p) => p.program).sort((a, b) => b.house - a.house).slice(0, 12);
          const byPap = rollup(rows, (p) => p.pap).sort((a, b) => b.house - a.house).slice(0, 12);
          const byZone = rollup(rows, (p) => p.zone);
          const unconfirmed = topRows(rows, (p) => p.held, (p) => p.house_php ?? p.nep_php ?? 0, 25);
          const geolocated = rows.filter((p) => p.lon != null && p.lat != null);
          const flood = themeRows(rows, /flood|drainage/i);
          const roads = themeRows(rows, /road|bridge/i);
          const groups = datasets[0]?.bridge.groups;

          return (
            <>
              <section className="section" aria-labelledby="ex-status-h">
                <h2 id="ex-status-h" className="section-h">By status — what the House bill did</h2>
                <table className="amounts">
                  <caption>Quezon City lines by comparison status, with the group the API words it</caption>
                  <thead>
                    <tr>
                      <th scope="col">Status</th>
                      <th scope="col">Lines</th>
                      <th scope="col">Share</th>
                      <th scope="col">NEP</th>
                      <th scope="col">House bill</th>
                    </tr>
                  </thead>
                  <tbody>
                    {byStatus.map(({ g, cell }: { g: BridgeGroup; cell: (typeof summary.groups)[BridgeGroup] }) => (
                      <tr key={g}>
                        <th scope="row">
                          <span className={`status-dot g-${g}`} aria-hidden="true" /> {groups?.[g]?.label ?? g}
                          <span className="project-meta"><span>{groups?.[g]?.sub}</span></span>
                        </th>
                        <td className="num">
                          {cell.rows ? (
                            <Link to="/" search={{ status: g }} hash="projects">{count(cell.rows)}</Link>
                          ) : (
                            count(cell.rows)
                          )}
                        </td>
                        <td><Bar value={cell.rows} max={maxStatusRows} /></td>
                        <td className="num r" title={phpFull(cell.nep_php)}>{cell.nep_php ? php(cell.nep_php) : '—'}</td>
                        <td className="num r" title={phpFull(cell.house_php)}>{cell.house_php ? php(cell.house_php) : '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>

              <div className="section two-col">
                <section aria-labelledby="ex-programs-h">
                  <h2 id="ex-programs-h" className="section-h">By program</h2>
                  <table className="amounts">
                    <caption>The four FY2027 programs present in Quezon City</caption>
                    <thead>
                      <tr>
                        <th scope="col">Program</th>
                        <th scope="col">Lines</th>
                        <th scope="col">House share</th>
                        <th scope="col">House bill</th>
                      </tr>
                    </thead>
                    <tbody>
                      {byDataset.map(({ k, cell }) => (
                        <tr key={k}>
                          <th scope="row">
                            <Link to="/" search={{ program: k as DatasetKey }} hash="projects">{programName(k)}</Link>
                          </th>
                          <td className="num">{count(cell!.rows)}</td>
                          <td><Bar value={cell!.house_php} max={maxDatasetHouse} /></td>
                          <td className="num r" title={phpFull(cell!.house_php)}>{php(cell!.house_php)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>

                <section aria-labelledby="ex-office-h">
                  <h2 id="ex-office-h" className="section-h">By DPWH office</h2>
                  <table className="amounts">
                    <caption>Quezon City lines by the office the documents list them under</caption>
                    <thead>
                      <tr>
                        <th scope="col">Office</th>
                        <th scope="col">Lines</th>
                        <th scope="col">House share</th>
                        <th scope="col">House bill</th>
                      </tr>
                    </thead>
                    <tbody>
                      {byOffice.map((c) => (
                        <tr key={c.key}>
                          <th scope="row">
                            {c.key === 'Not listed' ? (
                              c.key
                            ) : (
                              <Link to="/" search={{ office: c.key }} hash="projects">{shortOffice(c.key)}</Link>
                            )}
                          </th>
                          <td className="num">{count(c.rows)}</td>
                          <td><Bar value={c.house} max={maxOfficeHouse} /></td>
                          <td className="num r" title={phpFull(c.house)}>{php(c.house)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p className="fine">Whole-office figures, never split between legislative districts.</p>
                </section>
              </div>

              <div className="section two-col">
                <section aria-labelledby="ex-line-h">
                  <h2 id="ex-line-h" className="section-h">By program line <span className="muted small">(top 12)</span></h2>
                  <BreakdownTable cells={byProgramLine} caption="Quezon City lines by program (the documents' program field)" />
                </section>
                <section aria-labelledby="ex-pap-h">
                  <h2 id="ex-pap-h" className="section-h">By sub-line / PAP <span className="muted small">(top 12)</span></h2>
                  <BreakdownTable cells={byPap} caption="Quezon City lines by PAP (the documents' sub-line field)" />
                </section>
              </div>

              <section className="section" aria-labelledby="ex-zone-h">
                <h2 id="ex-zone-h" className="section-h">Zone and place</h2>
                <p className="section-lede">
                  {count(geolocated.length)} of {count(rows.length)} Quezon City lines carry coordinates in the API
                  {byZone.length > 0 && (
                    <>
                      {' '}; by zone: {byZone.map((c) => `${c.key} ${count(c.rows)}`).join(' · ')}
                    </>
                  )}
                  {flood.length > 0 && <>; flood and drainage lines: {count(flood.length)}</>}
                  {roads.length > 0 && <>; road and bridge lines: {count(roads.length)}</>}. Geolocated lines, largest first:
                </p>
                <ul className="flags">
                  {[...geolocated]
                    .sort((a, b) => (b.house_php ?? b.nep_php ?? 0) - (a.house_php ?? a.nep_php ?? 0))
                    .slice(0, 15)
                    .map((p) => (
                      <li key={p.key}>
                        <ProjectLink dataset={p.dataset} id={p.id}>{p.title}</ProjectLink>{' '}
                        <External href={`https://www.google.com/maps?q=${p.lat},${p.lon}`}>map</External>
                      </li>
                    ))}
                </ul>
                {geolocated.length === 0 && <p className="fine">No Quezon City line in this scope carries coordinates.</p>}
              </section>

              <section className="section" aria-labelledby="ex-unconf-h">
                <h2 id="ex-unconf-h" className="section-h">Unconfirmed matches ({count(summary.unconfirmed)})</h2>
                <p className="section-lede">
                  Pairings made on a similar name rather than an exact one — a possible match could not be confirmed, so
                  the House-only/NEP-only reading of these lines is provisional. Largest first:
                </p>
                <ProjectRowsTable rows={unconfirmed} caption="Unconfirmed-match Quezon City lines, largest first" />
                <p className="fine">
                  See also <Link to="/redflags">Red flags</Link> and the <Link to="/leaderboard">leaderboards</Link>.
                </p>
              </section>
            </>
          );
        }}
      </Await>
    </main>
  );
}

function BreakdownTable({ cells, caption }: { cells: { key: string; rows: number; nep: number; house: number }[]; caption: string }) {
  const max = Math.max(1, ...cells.map((c) => c.house));
  return (
    <table className="amounts">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Line</th>
          <th scope="col">Lines</th>
          <th scope="col">Share</th>
          <th scope="col">House bill</th>
        </tr>
      </thead>
      <tbody>
        {cells.map((c) => (
          <tr key={c.key}>
            <th scope="row">{c.key}</th>
            <td className="num">{count(c.rows)}</td>
            <td><Bar value={c.house} max={max} /></td>
            <td className="num r" title={phpFull(c.house)}>{php(c.house)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function ProjectRowsTable({ rows, caption }: { rows: ScopedProject[]; caption: string }) {
  return (
    <table className="amounts">
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Project</th>
          <th scope="col">Status</th>
          <th scope="col">NEP</th>
          <th scope="col">House bill</th>
          <th scope="col">Change</th>
        </tr>
      </thead>
      <tbody>
        {rows.map((p) => (
          <tr key={p.key}>
            <th scope="row">
              <ProjectLink dataset={p.dataset} id={p.id}>{p.title}</ProjectLink>
              <span className="project-meta">
                <span className="label">{p.dataset.toUpperCase()}</span>
                {p.office && <span>{shortOffice(p.office)}</span>}
                {p.held && <span className="tag tag-warn">unconfirmed match</span>}
              </span>
            </th>
            <td>{p.status_label}</td>
            <td className="num r" title={phpFull(p.nep_php)}>{php(p.nep_php)}</td>
            <td className="num r" title={phpFull(p.house_php)}>{php(p.house_php)}</td>
            <td className="num r" title={phpFull(p.delta_php)}>{p.delta_php == null ? '—' : p.delta_php === 0 ? 'no change' : php(p.delta_php)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
