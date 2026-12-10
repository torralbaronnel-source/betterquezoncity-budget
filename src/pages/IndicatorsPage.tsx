/**
 * /indicators — Quezon City beside its budget. Population figures are the
 * PSA census counts the main portal publishes (2024 POPCEN and earlier
 * censuses, via PSA OpenSTAT); budget figures are this portal's Budget API
 * scope totals. Per-person amounts divide those scope totals by the 2024
 * population and are labelled as partial (infrastructure lines only), never
 * as the whole city budget.
 */
import { useSuspenseQuery } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Await, External } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { count, php, phpFull } from '../lib/format';
import { gaaYearTotals } from '../lib/gaa';
import { usePortal } from '../lib/portal-context';
import { gaaQueryOptions } from '../lib/queries';
import { summarise } from '../lib/scope';

/** PSA census counts for Quezon City (main portal Statistics page, PSA OpenSTAT). */
const POPULATION = [
  { year: 2010, count: 2761720 },
  { year: 2015, count: 2936116 },
  { year: 2020, count: 2960048 },
  { year: 2024, count: 3084270 },
] as const;

const POP_2024 = POPULATION[POPULATION.length - 1].count;

export default function IndicatorsPage() {
  const { scope } = usePortal();
  const gaa = useSuspenseQuery(gaaQueryOptions()).data;
  const yearTotals = gaaYearTotals(gaa.rows);

  return (
    <main className="page main">
      <PageHead eyebrow={<>Indicators<span className="sep">·</span>Quezon City</>} title="Quezon City katabi ng budget nito">
        <p>
          Tao muna, tapos pesos: ang PSA census counts para sa Quezon City katabi ng Budget API totals
          na saklaw ng portal na ito. Hinahati ng per-person figures ang in-scope infrastructure lines
          sa 2024 population — scale marker ito, hindi ang buong city budget.
        </p>
      </PageHead>

      <Await state={scope} what="the project rows">
        {(s) => {
          const sum = summarise(s.projects);
          const perPerson = (phpAmount: number) => phpAmount / POP_2024;
          return (
            <>
              <section className="section" aria-labelledby="ind-pop-h">
                <h2 id="ind-pop-h" className="section-h">Population — PSA censuses</h2>
                <table className="amounts">
                  <caption>Quezon City population by census (PSA, via the main portal’s Statistics page)</caption>
                  <thead>
                    <tr>
                      <th scope="col">Census</th>
                      <th scope="col">Population</th>
                      <th scope="col">Change from previous census</th>
                    </tr>
                  </thead>
                  <tbody>
                    {POPULATION.map((p, i) => {
                      const prev = POPULATION[i - 1];
                      const growth = prev ? ((p.count - prev.count) / prev.count) * 100 : null;
                      return (
                        <tr key={p.year}>
                          <th scope="row">{p.year}</th>
                          <td className="num">{count(p.count)}</td>
                          <td className="num">{growth == null ? '—' : `${growth >= 0 ? '+' : ''}${growth.toFixed(2)}%`}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <p className="fine">
                  2024 is the POPCEN count (3,084,270); barangay-level counts and the full PSA series are on{' '}
                  <a href="https://betterquezoncity.org/statistics" target="_blank" rel="noopener">betterquezoncity.org/statistics ↗</a>.
                </p>
              </section>

              <section className="section" aria-labelledby="ind-per-h">
                <h2 id="ind-per-h" className="section-h">FY2027 infrastructure per resident</h2>
                <table className="amounts">
                  <caption>Quezon City scope totals per 2024 resident — infrastructure lines in this portal only, compared per version</caption>
                  <thead>
                    <tr>
                      <th scope="col">Version</th>
                      <th scope="col">Scope total</th>
                      <th scope="col">Per 2024 resident</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <th scope="row">NEP ({count(sum.nep.rows)} lines)</th>
                      <td className="num r" title={phpFull(sum.nep.php)}>{php(sum.nep.php)}</td>
                      <td className="num r" title={phpFull(perPerson(sum.nep.php))}>{php(perPerson(sum.nep.php))}</td>
                    </tr>
                    <tr>
                      <th scope="row">House bill ({count(sum.house.rows)} lines)</th>
                      <td className="num r" title={phpFull(sum.house.php)}>{php(sum.house.php)}</td>
                      <td className="num r" title={phpFull(perPerson(sum.house.php))}>{php(perPerson(sum.house.php))}</td>
                    </tr>
                  </tbody>
                </table>
                <p className="fine">
                  Scope = the two QC district engineering offices’ lines plus titles naming Quezon City in NCR, across
                  DPWH, farm-to-market roads, health facilities and irrigation. The two versions are compared, never added.
                </p>
              </section>

              <section className="section" aria-labelledby="ind-gaa-h">
                <h2 id="ind-gaa-h" className="section-h">Enacted programs naming Quezon City, per year</h2>
                <p className="section-lede">
                  Appropriations in the signed budgets (2020–2026) for programs whose names name Quezon City — a partial
                  view by construction (a program not naming the city is not here), shown per year, never summed across years.
                </p>
                <table className="amounts">
                  <caption>GAA programs naming Quezon City by year (Budget API), with the 2024-population scale in the last column</caption>
                  <thead>
                    <tr>
                      <th scope="col">Year</th>
                      <th scope="col">Programs funded</th>
                      <th scope="col">Appropriation</th>
                      <th scope="col">Per 2024 resident (scale only)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {yearTotals.map((t) => (
                      <tr key={t.year}>
                        <th scope="row">{t.year}</th>
                        <td className="num">{count(t.programs)}</td>
                        <td className="num r" title={phpFull(t.amount)}>{php(t.amount)}</td>
                        <td className="num r" title={phpFull(perPerson(t.amount))}>{php(perPerson(t.amount))}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                <p className="fine">
                  Detail and downloads: <Link to="/gaa">Budgets 2020–2026</Link>. Full PSA indicator set (barangay
                  populations, growth rates) on the main portal’s <External href="https://betterquezoncity.org/statistics">Statistics page</External>;
                  the national indicator-by-region views are at <External href="https://budget.bettergov.ph/indicators">budget.bettergov.ph/indicators</External>.
                </p>
              </section>

              <section className="section" aria-labelledby="ind-cite-h">
                <h2 id="ind-cite-h" className="section-h">What to cite, and how</h2>
                <ul className="plain-list">
                  <li><strong>Population:</strong> cite PSA (2024 POPCEN: 3,084,270) — barangay detail is on the main portal’s Statistics page.</li>
                  <li><strong>Per-resident budget:</strong> cite the scope with the number (“infrastructure lines in the QC scope, per 2024 resident”) — never as the whole city budget.</li>
                  <li><strong>Enacted totals:</strong> cite as “programs naming Quezon City” — a name-matched subset of the GAA, per year, never summed across years.</li>
                </ul>
              </section>
            </>
          );
        }}
      </Await>
    </main>
  );
}
