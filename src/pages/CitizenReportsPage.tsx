/**
 * /citizen-reports — budget analyses by citizens, journalists and civic
 * groups that read the same published documents, curated like the national
 * site's page. Each site is its own work with its own methods; this portal
 * is the Quezon City workbench among them.
 */
import { Link } from '@tanstack/react-router';
import { External } from '../components/Bits';
import { PageHead } from '../components/Chrome';

const REPORTS = [
  {
    url: 'https://ajamontesa.github.io/ph-budget-analysis/',
    meta: 'FY 2018–2027 · NEP, GAA and utilization',
    title: 'Philippine Departmental Budget Reviews — AJ Montesa',
    body: 'Department reviews that follow the NEP and the GAA down to each program, activity and project, set against what agencies report they released, obligated and disbursed. Also assesses the 2027 NEP and House bill as a whole.',
  },
  {
    url: 'https://csiiiv.github.io/DPWH-NEP-HB-2027-ANALYSIS/app/#overview',
    meta: 'FY 2027 · NEP vs House bill · 4 programs',
    title: 'FY2027 Budget Workbenches — csiiiv',
    body: 'The NEP and House Bill 10858 matched record by record for DPWH, farm-to-market roads, health facilities and irrigation, each amount traced to its page in the published PDFs.',
  },
  {
    url: 'https://tordecilla.github.io/budget-hearings-2026/digests/h105/',
    meta: 'FY 2027 · House and Senate hearings',
    title: 'Working Draft: Philippine Budget Hearings — Jaemark Tordecilla',
    body: 'Digests of the budget deliberations — who asked what, and what each agency answered, hearing by hearing.',
  },
  {
    url: 'https://budgetnatin.org/',
    meta: 'FY 2027 · NEP vs House bill · by place',
    title: '2027 infrastructure budget by province: NEP vs House bill',
    body: 'The four infrastructure programs mapped province by province — the national view this Quezon City portal narrows to two district engineering offices.',
  },
  {
    url: 'https://budget.gdgt.link/',
    meta: 'FY 2027 · House bill vs NEP · 254 districts',
    title: 'Budget Pilipinas — FY2027, district by district',
    body: 'District-by-district reading of the House bill against the NEP, for every legislative district in the country.',
  },
];

export default function CitizenReportsPage() {
  return (
    <main className="page main">
      <PageHead eyebrow={<>Citizen reports<span className="sep">·</span>Quezon City</>} title="Budget analyses ng citizens at civic groups">
        <p>
          Independent analyses ng parehong published documents — department reviews, hearing digests,
          at district maps ng citizens, journalists, at civic groups. Sariling trabaho ng bawat site ang
          mga ito, may sariling methods at caveats; i-check ang sources nito bago i-cite. Ang Quezon City
          portal na ito ang local workbench sa parehong diwa.
        </p>
      </PageHead>

      <section className="section" aria-labelledby="cr-list-h">
        <h2 id="cr-list-h" className="section-h">Limang analyses na basahin katabi ng portal na ito</h2>
        <div className="ogrid">
          {REPORTS.map((r) => (
            <article className="ocard" key={r.url}>
              <header className="ocard-head">
                <div>
                  <p className="label">{r.meta}</p>
                  <h3>
                    <External href={r.url}>{r.title}</External>
                  </h3>
                </div>
              </header>
              <p>{r.body}</p>
            </article>
          ))}
          <article className="ocard">
            <header className="ocard-head">
              <div>
                <p className="label">FY 2027 · Quezon City scope</p>
                <h3>Better Quezon City — Budget (this portal)</h3>
              </div>
            </header>
            <p>
              Bawat Quezon City line sa NEP, House bill, at Senate versions, ang enacted budgets na
              bumabanggit sa lungsod mula 2020, ang hearings, at letters na puwedeng ipadala ng residents
              sa representative nila. Libre at puwedeng i-download.
            </p>
            <p className="small">
              <Link to="/">2027 projects</Link> · <Link to="/explore">Explore</Link> · <Link to="/senate">Senate</Link> ·{' '}
              <Link to="/gaa">Budgets 2020–2026</Link>
            </p>
          </article>
        </div>
      </section>

      <section className="section" aria-labelledby="cr-vet-h">
        <h2 id="cr-vet-h" className="section-h">I-vet ang citizen report sa tatlong checks</h2>
        <ol className="plain-list numbered-list">
          <li><strong>Hanapin ang documents nito.</strong> Ang magagamit na analysis ay nagbabanggit ng NEP, House bill, o GAA na binabasa nito — at ng page sa likod ng bawat figure.</li>
          <li><strong>I-check ang date at stage nito.</strong> Ang committee-report at second-reading amounts ay proposals; ang enacted GAA figures ay batas. Ang tahimik na paghahalo ng stages ang pinakakaraniwang mali.</li>
          <li><strong>I-spot-check ang isang figure.</strong> Piliin ang pinakamalaking claim nito at muling itanong dito — naka-link sa source PDF page ang bawat amount sa project pages.</li>
        </ol>
      </section>

      <section className="section" aria-labelledby="cr-own-h">
        <h2 id="cr-own-h" className="section-h">Nag-lathala ka ba ng sarili mong analysis?</h2>
        <p className="section-lede">
          Citizen reports are welcome on the national <External href="https://budget.bettergov.ph/citizen-reports">Citizen Reports page</External>{' '}
          and on the main portal’s <a href="https://betterquezoncity.org/feedback" target="_blank" rel="noopener">feedback page ↗</a>{' '}
          for Quezon City datasets and verified records. Figures from any analysis should name their source document and page.
        </p>
      </section>
    </main>
  );
}
