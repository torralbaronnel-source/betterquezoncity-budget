/**
 * /leaderboard — Quezon City rankings from the FY2027 API rows: largest
 * amounts, insertions, cuts, increases and decreases, by office and by
 * sub-line. Each board states its rule; amounts belong to DPWH offices,
 * never to people, and the documents do not say who asked for a project.
 */
import { useMemo } from 'react';
import { Await, ProjectLink } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { rollup, shortOffice, topRows } from '../lib/boards';
import { downloadText, projectsCsv } from '../lib/csv';
import { count, php, phpDelta, phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import type { ScopedProject } from '../lib/scope';
import { ProjectRowsTable } from './ExplorePage';

export default function LeaderboardPage() {
  const { scope } = usePortal();
  return (
    <main className="page main">
      <PageHead eyebrow={<>Leaderboards<span className="sep">·</span>Quezon City FY2027</>} title="Quezon City, ranked">
        <p>
          The Quezon City lines ranked by the API’s amounts — insertions, cuts, increases and decreases against the NEP.
          Amounts belong to DPWH offices, not to people; office totals are whole, never split between districts. Every
          board opens its project pages, and the full list downloads as CSV.
        </p>
      </PageHead>
      <Await state={scope} what="the project rows">
        {(s) => <Boards rows={s.projects} />}
      </Await>
    </main>
  );
}

function Boards({ rows }: { rows: ScopedProject[] }) {
  const largestHouse = useMemo(() => topRows(rows, (p) => p.house_php != null, (p) => p.house_php ?? 0), [rows]);
  const added = useMemo(() => topRows(rows, (p) => p.bridge_group === 'house_only', (p) => p.house_php ?? 0), [rows]);
  const dropped = useMemo(() => topRows(rows, (p) => p.bridge_group === 'nep_only', (p) => p.nep_php ?? 0), [rows]);
  const increases = useMemo(() => topRows(rows, (p) => (p.delta_php ?? 0) > 0, (p) => p.delta_php ?? 0), [rows]);
  const decreases = useMemo(() => topRows(rows, (p) => (p.delta_php ?? 0) < 0, (p) => -(p.delta_php ?? 0)), [rows]);
  const increasesPct = useMemo(
    () =>
      rows
        .filter((p) => p.nep_php != null && p.nep_php > 0 && p.delta_php != null && p.delta_php > 0)
        .sort((a, b) => (b.delta_php! / b.nep_php!) - (a.delta_php! / a.nep_php!))
        .slice(0, 10),
    [rows],
  );
  const byOfficeAdded = useMemo(
    () =>
      rollup(rows.filter((p) => p.bridge_group === 'house_only'), (p) => p.office).sort((a, b) => b.rows - a.rows || b.house - a.house),
    [rows],
  );
  const byOfficeTotal = useMemo(() => rollup(rows, (p) => p.office).sort((a, b) => b.house - a.house), [rows]);
  const byPapChange = useMemo(() => {
    const cells = rollup(rows, (p) => p.pap).map((c) => ({ ...c, delta: c.house - c.nep }));
    return {
      up: [...cells].sort((a, b) => b.delta - a.delta).slice(0, 5),
      down: [...cells].sort((a, b) => a.delta - b.delta).slice(0, 5),
    };
  }, [rows]);

  return (
    <>
      <Board title="Largest amounts in the House bill" caption="Quezon City lines by House bill amount">
        <ProjectRowsTable rows={largestHouse} caption="Largest Quezon City House bill amounts" />
      </Board>

      <Board title="Largest budget in projects the House added" caption="House-only lines (no NEP match), by House bill amount">
        <ProjectRowsTable rows={added} caption="Largest House-only amounts — insertion candidates, not confirmed insertions" />
      </Board>

      <Board title="Most projects the House added, by office" caption="House-only line counts by DPWH office">
        <table className="amounts">
          <caption>Insertion-candidate counts by office</caption>
          <thead>
            <tr>
              <th scope="col">Office</th>
              <th scope="col">Added lines</th>
              <th scope="col">House bill</th>
            </tr>
          </thead>
          <tbody>
            {byOfficeAdded.map((c) => (
              <tr key={c.key}>
                <th scope="row">{shortOffice(c.key)}</th>
                <td className="num">{count(c.rows)}</td>
                <td className="num r" title={phpFull(c.house)}>{php(c.house)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Board>

      <Board title="Biggest increases over the NEP" caption="Paired lines by peso increase">
        <ProjectRowsTable rows={increases} caption="Biggest peso increases, NEP to House bill" />
      </Board>

      <Board title="Biggest increases over the NEP, in percent" caption="Paired lines by percentage increase">
        <table className="amounts">
          <caption>Biggest percentage increases (lines with a NEP amount)</caption>
          <thead>
            <tr>
              <th scope="col">Project</th>
              <th scope="col">NEP</th>
              <th scope="col">House bill</th>
              <th scope="col">Change</th>
            </tr>
          </thead>
          <tbody>
            {increasesPct.map((p) => (
              <tr key={p.key}>
                <th scope="row">
                  <ProjectLink dataset={p.dataset} id={p.id}>{p.title}</ProjectLink>
                  <span className="project-meta"><span className="label">{p.dataset.toUpperCase()}</span></span>
                </th>
                <td className="num r" title={phpFull(p.nep_php)}>{php(p.nep_php)}</td>
                <td className="num r" title={phpFull(p.house_php)}>{php(p.house_php)}</td>
                <td className="num r" title={phpFull(p.delta_php)}>
                  {p.nep_php && p.delta_php != null ? `+${((p.delta_php / p.nep_php) * 100).toFixed(1)}% · ${phpDelta(p.delta_php)}` : phpDelta(p.delta_php)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Board>

      <Board title="Biggest cuts from the NEP" caption="Paired lines by peso decrease">
        <ProjectRowsTable rows={decreases} caption="Biggest peso decreases, NEP to House bill" />
      </Board>

      <Board title="Largest budget in NEP projects the House bill does not list" caption="NEP-only lines by NEP amount">
        <ProjectRowsTable rows={dropped} caption="Largest dropped amounts — deletion candidates, not confirmed deletions" />
      </Board>

      <Board title="Where the Quezon City budget sits, by office" caption="Whole-office NEP and House bill totals">
        <table className="amounts">
          <caption>Quezon City lines by office — compared, never added</caption>
          <thead>
            <tr>
              <th scope="col">Office</th>
              <th scope="col">Lines</th>
              <th scope="col">NEP</th>
              <th scope="col">House bill</th>
              <th scope="col">Change</th>
            </tr>
          </thead>
          <tbody>
            {byOfficeTotal.map((c) => (
              <tr key={c.key}>
                <th scope="row">{shortOffice(c.key)}</th>
                <td className="num">{count(c.rows)}</td>
                <td className="num r" title={phpFull(c.nep)}>{php(c.nep)}</td>
                <td className="num r" title={phpFull(c.house)}>{php(c.house)}</td>
                <td className="num r" title={phpFull(c.house - c.nep)}>{phpDelta(c.house - c.nep)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Board>

      <Board title="Sub-lines with the biggest increases and cuts" caption="PAP totals, House bill against NEP">
        <table className="amounts">
          <caption>Sub-lines (PAP) by net change, largest increase first, then largest cut</caption>
          <thead>
            <tr>
              <th scope="col">Sub-line (PAP)</th>
              <th scope="col">Lines</th>
              <th scope="col">Net change</th>
            </tr>
          </thead>
          <tbody>
            {[...byPapChange.up, ...byPapChange.down].map((c) => (
              <tr key={c.key}>
                <th scope="row">{c.key}</th>
                <td className="num">{count(c.rows)}</td>
                <td className="num r" title={phpFull(c.delta)}>{phpDelta(c.delta)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="fine">
          Net change is the House-bill sum minus the NEP sum over the same lines’ sub-line group — insertions and drops
          included. Download the full Quezon City list instead of ranking from memory:{' '}
          <button type="button" className="link-button" onClick={() => downloadText('quezon-city-fy2027-projects.csv', projectsCsv(rows))}>
            CSV
          </button>
          .
        </p>
      </Board>
    </>
  );
}

function Board({ title, caption, children }: { title: string; caption: string; children: React.ReactNode }) {
  const id = `board-${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`;
  return (
    <section className="section" aria-labelledby={id}>
      <h2 id={id} className="section-h">{title}</h2>
      <p className="section-lede">{caption}.</p>
      {children}
    </section>
  );
}
