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
    title: 'Paghahanda — ang NEP',
    body: 'Tuwing August, isinusumite ng Presidente ang National Expenditure Program: ang proposed budget ng executive, agency by agency, hanggang sa mga pinangalanang DPWH projects. Proposal ito, hindi pa batas, at hindi ito dinidibatihan line by line.',
  },
  {
    n: '02',
    title: 'Legislation — ang House bill, ang Senate, ang bicameral conference',
    body: 'Ipinapasa ng House ang version nito (para sa FY2027, House Bill 10858), bina-bago ito ng Senate sa committee report at second reading, tapos pinagkakasundo ng dalawang chambers ang iisang text sa bicameral conference. Ang signed General Appropriations Act lang ang batas.',
  },
  {
    n: '03',
    title: 'Execution — ang appropriation ay hindi spending',
    body: 'Ang appropriation ay awtoridad gumastos. Ang pera ay dumadaan sa allotment, obligation, at disbursement — apat na steps, bawat isa ay hiwalay na inilalathala. Ang amounts sa portal na ito ay ang unang step.',
  },
  {
    n: '04',
    title: 'Accountability — audit at pagtatanong',
    body: 'Ini-audit ng Commission on Audit ang agencies pagkatapos ng taon. Bago iyon, puwedeng magtanong ang sinuman: ipinapakita ng hearing transcripts kung ano ang sinabi, at ang letters sa portal na ito ay humihingi sa bawat Quezon City representative na ipaliwanag, dokumento por dokumento, ang projects para sa district.',
  },
];

const HABITS = [
  'Ikumpara ang NEP at House bill; huwag pagsamahin — dalawang version ito ng iisang budget.',
  'Ang dash ay nangangahulugang walang ganung line sa dokumentong iyon. Hindi ito nangangahulugang zero.',
  'Ang “In the House bill only” ay candidate, hindi kumpirmadong insertion. Ang ilan dito ay renamed o re-scoped lines.',
  'Ang DPWH office na nagsisilbi sa ilang districts ay ipinapakita nang buo; hindi kailanman hinahati ang pera nito sa pagitan nila.',
  'I-check ang source page sa likod ng amount bago ito i-cite — bawat project page ay naka-link sa document page nito.',
];

export default function LearnPage() {
  const { scope } = usePortal();
  return (
    <main className="page main">
      <PageHead eyebrow={<>Learn<span className="sep">·</span>Quezon City</>} title="Paano basahin ang budget">
        <p>
          Mga dalawang taon ang inaabot ng isang budget, at tatlo lagi ang sabay na gumagalaw: habang
          ina-execute ang isang taon, isinusulat ang susunod at ina-audit ang huli. Nasa legislation
          ngayon ang FY2027 budget — isinumite ang NEP noong August 2026, inaprubahan ng House ang
          HB 10858, iniulat ito ng Senate at binasa sa second time; susunod ang bicameral conference
          at ang signed GAA.
        </p>
      </PageHead>

      <section className="section" aria-labelledby="learn-cycle-h">
        <h2 id="learn-cycle-h" className="section-h">Ang budget cycle sa apat na phases</h2>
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
        <h2 id="learn-now-h" className="section-h">Nasaan na ang FY2027 budget ngayon</h2>
        <ol className="plain-list numbered-list">
          <li>
            <strong>August 2026 — ang NEP.</strong> Isinumite ng Presidente ang proposed budget.{' '}
            <Link to="/nep">Ang NEP lines ng Quezon City</Link> ang starting point.
          </li>
          <li>
            <strong>House approval — HB 10858, third reading.</strong> Ipinasa ng House ang version nito laban sa NEP,
            line by line. Ang comparison na iyon ang <Link to="/">listahan ng projects</Link>.
          </li>
          <li>
            <strong>November 2026 — Senate committee report.</strong> Iniulat ng Senate Committee on Finance ang mga
            amendments nito; itinatago sa <Link to="/senate" search={{ v: 'cr' }}>committee-report version</Link> ang bawat pagbabago mula sa House bill.
          </li>
          <li>
            <strong>December 2026 — Senate second reading.</strong> Pinagtibay ng Senate ang amendments nito sa second reading,
            para sa third reading. Default sa pinakabagong version na ito ang <Link to="/senate">Senate page</Link>.
          </li>
          <li>
            <strong>Susunod — bicameral conference, tapos signing.</strong> Pinagkakasundo ng dalawang chambers ang iisang text; ang signed
            General Appropriations Act lang ang batas. Ang enacted years ay nasa <Link to="/gaa">2020–2026 page</Link>.
          </li>
        </ol>
      </section>

      <Await state={scope} what="the Quezon City projects">
        {(s) => {
          const sum = summarise(s.projects);
          const senateR2 = senateRows('r2');
          return (
            <section className="section" aria-labelledby="learn-qc-h">
              <h2 id="learn-qc-h" className="section-h">Quezon City sa kasalukuyang cycle</h2>
              <p className="section-lede">
                Naka-lista sa NEP ang {count(sum.nep.rows)} Quezon City projects na nagkakahalaga ng {php(sum.nep.php)}; sa House bill ay{' '}
                {count(sum.house.rows)} na nagkakahalaga ng {php(sum.house.php)} — inihambing, hindi pinagsama. Sa second reading ng Senate,{' '}
                {count(senateR2.length)} Quezon City lines ang may Senate amounts, at {count(senateR2.filter((r) => r.status === 'cut').length)} sa
                kanila ang tinanggal. Bawat stage ay may sariling page, hiwalay ang amounts:
              </p>
              <ul className="plain-list">
                <li>
                  <Link to="/">2027 projects</Link> — NEP laban sa House bill, line by line, kasama ang source pages.
                </li>
                <li>
                  <Link to="/senate">Senate 2027</Link> — committee report at second reading laban sa House bill.
                </li>
                <li>
                  <Link to="/gaa">Budgets 2020–2026</Link> — ang enacted GAAs na bumabanggit sa Quezon City, taon-taon.
                </li>
                <li>
                  <Link to="/hearings">Hearings</Link> — kung ano ang sinabi sa deliberation, topic by topic, kasama ang videos.
                </li>
                <li>
                  <Link to="/letter">Magsulat ng letter</Link> — tanungin ang representative ng district tungkol sa documents sa likod ng projects.
                </li>
              </ul>
            </section>
          );
        }}
      </Await>

      <section className="section two-col" aria-labelledby="learn-habits-h">
        <div>
          <h2 id="learn-habits-h" className="section-h">Limang habit na pumipigil sa maling konklusyon</h2>
          <ul className="plain-list">
            {HABITS.map((h) => (
              <li key={h}>{h}</li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="section-h">Mga salita ng documents</h2>
          <p>
            NEP, insertion candidate, Tier B, programmed appropriation — binibigyang-kahulugan ng <Link to="/glossary">glossary</Link> ang
            bawat terminong ginagamit ng portal na ito, sa sariling salita ng API. Ang paraan ng pairing ay nasa{' '}
            <Link to="/methodology">methodology page</Link>.
          </p>
        </div>
      </section>
    </main>
  );
}
