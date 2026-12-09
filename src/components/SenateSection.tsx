import { Link } from '@tanstack/react-router';
import { php, phpDelta, phpFull } from '../lib/format';
import {
  SENATE_STATUS_LABELS,
  senateProjectTarget,
  senateRows,
  senateSnapshotDate,
} from '../lib/senate';

/**
 * Quezon City lines in the Senate Committee Report on HB 10858 (Nov 2026),
 * from the build-time QC snapshot (src/lib/senate.ts). Committee-report
 * stage — the Senate still votes and bicameral conference follows; amounts
 * are compared per version, never added.
 */
export default function SenateSection() {
  const rows = senateRows('cr');
  if (rows.length === 0) return null;

  const byOffice = new Map<string, { n: number; changed: number; nep: number; house: number; senate: number }>();
  for (const r of rows) {
    const office = r.office ?? 'Not listed under a district engineering office';
    const cur = byOffice.get(office) ?? { n: 0, changed: 0, nep: 0, house: 0, senate: 0 };
    cur.n += 1;
    if (r.status !== 'unchanged' && r.status !== 'renamed') cur.changed += 1;
    cur.nep += r.nep_php ?? 0;
    cur.house += r.house_php ?? 0;
    cur.senate += r.senate_php ?? 0;
    byOffice.set(office, cur);
  }
  const totals = [...byOffice.values()].reduce(
    (acc, v) => ({ n: acc.n + v.n, changed: acc.changed + v.changed, nep: acc.nep + v.nep, house: acc.house + v.house, senate: acc.senate + v.senate }),
    { n: 0, changed: 0, nep: 0, house: 0, senate: 0 },
  );
  const topChanges = rows
    .filter((r) => r.change_php !== 0)
    .sort((a, b) => Math.abs(b.change_php) - Math.abs(a.change_php))
    .slice(0, 5);

  return (
    <section className="section" aria-labelledby="senate-h">
      <h2 id="senate-h" className="section-h">
        Senate Committee Report — what changed for Quezon City
      </h2>
      <p className="section-lede">
        The Senate Committee on Finance report on HB 10858 (November 2026) rechecked every
        line: {totals.changed} of the {totals.n} Quezon City lines in this portal changed
        amount or were removed. This is committee-report stage — the Senate still votes in
        plenary and bicameral conference follows — so these are proposed amounts, compared
        per version, never added. Snapshot checked {senateSnapshotDate()}; full Senate
        analysis on{' '}
        <a href="https://betterquezoncity.org/budget" target="_blank" rel="noopener">
          betterquezoncity.org/budget ↗
        </a>
        . <Link to="/senate">Open the Quezon City Senate page →</Link>
      </p>
      <div>
        <table className="amounts">
          <caption>Quezon City lines by office — NEP, House bill, Senate committee report (compared, never added)</caption>
          <thead>
            <tr>
              <th scope="col">Office</th>
              <th scope="col">Lines</th>
              <th scope="col">Changed in Senate</th>
              <th scope="col">NEP</th>
              <th scope="col">House bill</th>
              <th scope="col">Senate report</th>
            </tr>
          </thead>
          <tbody>
            {[...byOffice.entries()].map(([office, v]) => (
              <tr key={office}>
                <th scope="row">{office}</th>
                <td className="num">{v.n.toLocaleString('en-US')}</td>
                <td className="num">{v.changed.toLocaleString('en-US')}</td>
                <td className="num r" title={phpFull(v.nep)}>{php(v.nep)}</td>
                <td className="num r" title={phpFull(v.house)}>{php(v.house)}</td>
                <td className="num r strong" title={phpFull(v.senate)}>{php(v.senate)}</td>
              </tr>
            ))}
            <tr className="amounts-total">
              <th scope="row">Quezon City scope, total</th>
              <td className="num">{totals.n.toLocaleString('en-US')}</td>
              <td className="num">{totals.changed.toLocaleString('en-US')}</td>
              <td className="num r" title={phpFull(totals.nep)}>{php(totals.nep)}</td>
              <td className="num r" title={phpFull(totals.house)}>{php(totals.house)}</td>
              <td className="num r strong" title={phpFull(totals.senate)}>{php(totals.senate)}</td>
            </tr>
          </tbody>
        </table>
      </div>
      {topChanges.length > 0 && (
        <>
          <h3 className="sub-h">Biggest Senate changes in Quezon City lines</h3>
          <ul className="flags">
            {topChanges.map((r) => {
              const target = senateProjectTarget(r);
              return (
                <li key={`${r.dataset}:${r.id}`}>
                  {target ? (
                    <Link to="/projects/$dataset/$id" params={{ dataset: target.dataset, id: target.id }}>
                      {r.title || r.hb_title}
                    </Link>
                  ) : (
                    r.title || r.hb_title
                  )}{' '}
                  — {SENATE_STATUS_LABELS[r.status] ?? r.status}: {phpDelta(r.change_php)} vs the
                  House bill (Senate {php(r.senate_php)})
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
