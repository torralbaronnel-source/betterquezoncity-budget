/**
 * /redflags — the Quezon City lines that need a second look first:
 * unconfirmed matches, the largest House-only candidates, scope-review
 * lines, and the biggest increases. Candidates for checking, never
 * findings; the documents do not say who asked for any project.
 */
import { Link } from '@tanstack/react-router';
import { Await } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { themeRows, topRows } from '../lib/boards';
import { count, php } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { summarise } from '../lib/scope';
import { ProjectRowsTable } from './ExplorePage';

export default function RedFlagsPage() {
  const { scope } = usePortal();
  return (
    <main className="page main">
      <PageHead eyebrow={<>Red flags<span className="sep">·</span>Quezon City FY2027</>} title="I-check muna ang lines na ito">
        <p>
          Ang Quezon City lines na dapat i-verify muna ng researcher bago ang lahat: pairings na hindi
          ma-confirm ng API, pinakamalalaking lines na walang NEP match, lines na naka-hold for scope
          review, at pinakamalalaking pagtaas. Bawat isa ay candidate for review — ang project na wala
          sa NEP ay hindi, sa sarili nito, patunay ng maling gawa, at hindi nag-aakusa ang portal na ito
          kaninuman. Ginagawa ng <Link to="/letter">letter page</Link> ang listahan ito bilang mga tanong
          para sa representative ng district.
        </p>
      </PageHead>
      <Await state={scope} what="the project rows">
        {(s) => {
          const rows = s.projects;
          const summary = summarise(rows);
          const unconfirmed = topRows(rows, (p) => p.held, (p) => p.house_php ?? p.nep_php ?? 0, 50);
          const added = topRows(rows, (p) => p.bridge_group === 'house_only', (p) => p.house_php ?? 0, 25);
          const scopeReview = rows.filter((p) => p.bridge_group === 'scope_review');
          const increases = topRows(rows, (p) => (p.delta_php ?? 0) > 0, (p) => p.delta_php ?? 0, 15);
          const floodAdded = themeRows(added, /flood|drainage/i);

          return (
            <>
              <section className="section" aria-labelledby="rf-summary-h">
                <h2 id="rf-summary-h" className="section-h">Ang maikling listahan</h2>
                <ul className="flags">
                  <li>{count(summary.unconfirmed)} unconfirmed matches — pairings na nakabatay sa magkatulad na pangalan, hindi eksakto.</li>
                  <li>
                    {count(summary.groups.house_only.rows)} House-only candidates na nagkakahalaga ng {php(summary.groups.house_only.house_php)},
                    {floodAdded.length > 0 ? ` kung saan ${count(floodAdded.length)} ang flood o drainage lines sa top 25` : ''}.
                  </li>
                  <li>{count(scopeReview.length)} lines na naka-hold for scope review — maaaring hindi parehong project ang nakalista sa dalawang dokumento.</li>
                  <li>Pinakamalaking pagtaas: {increases[0] ? `${php(increases[0].delta_php)} sa ${increases[0].title}` : 'wala'}.</li>
                </ul>
              </section>

              <section className="section" aria-labelledby="rf-unconf-h">
                <h2 id="rf-unconf-h" className="section-h">Unconfirmed matches ({count(unconfirmed.length)} ipinapakita)</h2>
                <p className="section-lede">Hindi ma-confirm ang posibleng match, kaya provisional ang pagbasa sa lines na ito kahit alinman.</p>
                <ProjectRowsTable rows={unconfirmed} caption="Unconfirmed-match lines, largest first" />
              </section>

              <section className="section" aria-labelledby="rf-added-h">
                <h2 id="rf-added-h" className="section-h">Largest lines with no NEP match</h2>
                <p className="section-lede">Insertion candidates: in the House bill, with no match in the NEP. Renamed or re-scoped lines can land here.</p>
                <ProjectRowsTable rows={added} caption="House-only lines, largest House bill amounts" />
              </section>

              {scopeReview.length > 0 && (
                <section className="section" aria-labelledby="rf-scope-h">
                  <h2 id="rf-scope-h" className="section-h">Held for scope review ({count(scopeReview.length)})</h2>
                  <p className="section-lede">The pairing itself is unsettled — check the two documents’ pages before reading an amount change into these.</p>
                  <ProjectRowsTable rows={scopeReview} caption="Scope-review lines" />
                </section>
              )}

              <section className="section" aria-labelledby="rf-inc-h">
                <h2 id="rf-inc-h" className="section-h">Biggest increases</h2>
                <ProjectRowsTable rows={increases} caption="Largest peso increases, NEP to House bill" />
                <p className="fine">
                  Full rankings: <Link to="/leaderboard">Leaderboards</Link>. Breakdowns: <Link to="/explore">Explore</Link>.{' '}
                  Pairing rules and sources: <Link to="/methodology">Methodology</Link>.
                </p>
              </section>
            </>
          );
        }}
      </Await>
    </main>
  );
}
