/**
 * /learn — a citizen's guide to reading the budget, tied to Quezon City's
 * own FY2027 lines. Stage facts are the published budget calendar; counts
 * and amounts come live from the portal scope.
 */
import { Link } from '@tanstack/react-router';
import { Await } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { count, php } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { summarise } from '../lib/scope';
import { senateRows } from '../lib/senate';

const PHASES = [
  {
    n: '01',
    title: 'Preparation — the NEP',
    body: 'Each August the President submits the National Expenditure Program: the executive’s proposed budget, agency by agency, down to named DPWH projects. It is a proposal, not yet a law, and it is never debated line by line.',
  },
  {
    n: '02',
    title: 'Legislation — the House bill, the Senate, the bicameral conference',
    body: 'The House passes its version (for FY2027, House Bill 10858), the Senate amends it in committee report and on second reading, then both chambers settle one text in bicameral conference. Only the signed General Appropriations Act is law.',
  },
  {
    n: '03',
    title: 'Execution — appropriation is not spending',
    body: 'An appropriation is authority to spend. Money then moves through allotment, obligation and disbursement — four steps, each published separately. The amounts on this portal are the first step.',
  },
  {
    n: '04',
    title: 'Accountability — audit and questions',
    body: 'The Commission on Audit audits agencies after the year ends. Before that, anyone may ask: the hearing transcripts show what was said, and the letters on this portal ask each Quezon City representative to explain, document by document, the projects for the district.',
  },
];

const HABITS = [
  'Compare the NEP and the House bill; never add them — they are two versions of one budget.',
  'A dash means that document has no such line. It does not mean zero.',
  '“In the House bill only” is a candidate, not a confirmed insertion. Some are renamed or re-scoped lines.',
  'A DPWH office serving several districts is shown whole; its money is never split between them.',
  'Check the source page behind an amount before citing it — every project page links its document page.',
];

export default function LearnPage() {
  const { scope } = usePortal();
  return (
    <main className="page main">
      <PageHead eyebrow={<>Learn<span className="sep">·</span>Quezon City</>} title="How to read the budget">
        <p>
          One budget takes about two years, and three are always in motion: while one year is executed, the next is
          written and the last is audited. The FY2027 budget is in legislation now — the NEP was submitted in August 2026,
          the House approved HB 10858, the Senate has reported it out and read it a second time; the bicameral conference
          and the signed GAA follow.
        </p>
      </PageHead>

      <section className="section" aria-labelledby="learn-cycle-h">
        <h2 id="learn-cycle-h" className="section-h">The budget cycle in four phases</h2>
        <div className="ogrid">
          {PHASES.map((p) => (
            <article className="ocard" key={p.n}>
              <header className="ocard-head">
                <div>
                  <p className="label">Phase {p.n}</p>
                  <h3>{p.title}</h3>
                </div>
              </header>
              <p>{p.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="section" aria-labelledby="learn-now-h">
        <h2 id="learn-now-h" className="section-h">Where the FY2027 budget is now</h2>
        <ol className="plain-list numbered-list">
          <li>
            <strong>August 2026 — the NEP.</strong> The President submitted the proposed budget.{' '}
            <Link to="/nep">Quezon City’s NEP lines</Link> are the starting point.
          </li>
          <li>
            <strong>House approval — HB 10858, third reading.</strong> The House passed its version against the NEP,
            line by line. That comparison is the <Link to="/">project list</Link>.
          </li>
          <li>
            <strong>November 2026 — Senate committee report.</strong> The Senate Committee on Finance reported its
            amendments; <Link to="/senate" search={{ v: 'cr' }}>the committee-report version</Link> keeps every change from the House bill.
          </li>
          <li>
            <strong>December 2026 — Senate second reading.</strong> The Senate adopted its amendments on second reading,
            for third reading. The <Link to="/senate">Senate page</Link> defaults to this latest version.
          </li>
          <li>
            <strong>Next — bicameral conference, then signing.</strong> Both chambers settle one text; only the signed
            General Appropriations Act is law. Enacted years are on the <Link to="/gaa">2020–2026 page</Link>.
          </li>
        </ol>
      </section>

      <Await state={scope} what="the Quezon City projects">
        {(s) => {
          const sum = summarise(s.projects);
          const senateR2 = senateRows('r2');
          return (
            <section className="section" aria-labelledby="learn-qc-h">
              <h2 id="learn-qc-h" className="section-h">Quezon City in the current cycle</h2>
              <p className="section-lede">
                The NEP lists {count(sum.nep.rows)} Quezon City projects worth {php(sum.nep.php)}; the House bill lists{' '}
                {count(sum.house.rows)} worth {php(sum.house.php)} — compared, never added. In the Senate’s second reading,{' '}
                {count(senateR2.length)} Quezon City lines carry Senate amounts, {count(senateR2.filter((r) => r.status === 'cut').length)} of
                them removed. Each stage is on its own page, amounts apart:
              </p>
              <ul className="plain-list">
                <li>
                  <Link to="/">2027 projects</Link> — NEP against House bill, line by line, with source pages.
                </li>
                <li>
                  <Link to="/senate">Senate 2027</Link> — committee report and second reading against the House bill.
                </li>
                <li>
                  <Link to="/gaa">Budgets 2020–2026</Link> — the enacted GAAs naming Quezon City, year by year.
                </li>
                <li>
                  <Link to="/hearings">Hearings</Link> — what was said in deliberation, topic by topic, with the videos.
                </li>
                <li>
                  <Link to="/letter">Write a letter</Link> — ask the district’s representative for the documents behind the projects.
                </li>
              </ul>
            </section>
          );
        }}
      </Await>

      <section className="section two-col" aria-labelledby="learn-habits-h">
        <div>
          <h2 id="learn-habits-h" className="section-h">Five habits that prevent wrong conclusions</h2>
          <ul className="plain-list">
            {HABITS.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="section-h">Words of the documents</h2>
          <p>
            NEP, insertion candidate, Tier B, programmed appropriation — the <Link to="/glossary">glossary</Link> defines
            every term this portal uses, in the API’s own words. How the pairing works is on the{' '}
            <Link to="/methodology">methodology page</Link>.
          </p>
        </div>
      </section>
    </main>
  );
}
