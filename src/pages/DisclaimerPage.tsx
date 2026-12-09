/**
 * /disclaimer — the API's disclaimers verbatim (printed from the responses,
 * so the wording cannot drift) plus the overview rules, with this portal's
 * standing notes.
 */
import { Link } from '@tanstack/react-router';
import { Await, Disclaimers } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { usePortal } from '../lib/portal-context';

export default function DisclaimerPage() {
  const { scope, overview } = usePortal();
  return (
    <main className="page main">
      <PageHead eyebrow={<>Disclaimer<span className="sep">·</span>Quezon City</>} title="Read this before you cite a figure">
        <p>
          This is an independent citizen portal for Quezon City. It is not a government website and speaks for no agency,
          office or official. Its figures are the published budget documents as the BetterGov.ph Budget API reads them;
          where a figure and an official document differ, the official document governs.
        </p>
      </PageHead>

      <Await state={scope} what="the notices">
        {(s) => (
          <>
            <section className="section" aria-labelledby="d-notices-h">
              <h2 id="d-notices-h" className="section-h">The notices, in full</h2>
              <Disclaimers items={s.disclaimers} />
            </section>
            <Await state={overview} what="the rules">
              {(ov) => (
                <section className="section" aria-labelledby="d-rules-h">
                  <h2 id="d-rules-h" className="section-h">How to read the comparison</h2>
                  <ul className="plain-list">
                    {ov.data.rules.map((r) => (
                      <li key={r}>{r}</li>
                    ))}
                  </ul>
                </section>
              )}
            </Await>
          </>
        )}
      </Await>

      <section className="section" aria-labelledby="d-notes-h">
        <h2 id="d-notes-h" className="section-h">Standing notes</h2>
        <ul className="plain-list">
          <li>
            “In the House bill only” and “in the NEP only” are candidates for review, not findings. The documents do
            not say who asked for any project, and this portal accuses no one.
          </li>
          <li>
            A DPWH office serving several legislative districts (Tier B) is shown whole; its totals are shared and never
            split. Money under the DPWH Central Office or a regional office is on no district card.
          </li>
          <li>
            The Senate amounts are committee-report and second-reading figures — proposals, not law — from BetterGov’s
            published Senate files, not the Budget API. Each Senate page names its source files and check date.
          </li>
          <li>
            Amounts are appropriations in the documents, not money spent. Released, obligated and disbursed amounts are
            execution records, published elsewhere.
          </li>
        </ul>
        <p className="fine">
          Found an error? Corrections are checked against the cited source before anything changes: see the main portal’s{' '}
          <a href="https://betterquezoncity.org/feedback" target="_blank" rel="noopener">feedback page ↗</a>. Methods and
          sources are on the <Link to="/methodology">methodology page</Link>.
        </p>
      </section>
    </main>
  );
}
