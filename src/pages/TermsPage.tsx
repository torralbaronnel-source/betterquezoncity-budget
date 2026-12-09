import { Link } from '@tanstack/react-router';
import { PageHead } from '../components/Chrome';

/** /terms — this portal's own terms, in short third-person civic language. */
export default function TermsPage() {
  return (
    <main className="page main">
      <PageHead eyebrow={<>Terms<span className="sep">·</span>Quezon City</>} title="Terms of use">
        <p>
          Better Quezon City — Budget is a free, independent, public-record portal for Quezon City. No account, no
          paywall, no tracking beyond what the host needs to serve the pages.
        </p>
      </PageHead>
      <section className="section" aria-labelledby="t-use-h">
        <h2 id="t-use-h" className="section-h">Reuse</h2>
        <ul className="plain-list">
          <li>Pages and downloadable tables may be reused freely, for any purpose, with attribution to the original source named on the page (the published budget documents, via the BetterGov.ph Budget API).</li>
          <li>Figures stay as published: exact pesos in downloads, with the source page for each amount where the API gives one.</li>
          <li>Candidate changes (“in the House bill only”, unconfirmed matches) are leads for checking, not findings; reuse keeps that label.</li>
        </ul>
      </section>
      <section className="section" aria-labelledby="t-data-h">
        <h2 id="t-data-h" className="section-h">The data</h2>
        <ul className="plain-list">
          <li>Budget figures come live from the BetterGov.ph Budget API; Senate figures from BetterGov’s published Senate files. Nothing here is an official government record.</li>
          <li>Where a figure and a published document differ, the published document governs. Errors are corrected against the cited source; reports go through the main portal’s <a href="https://betterquezoncity.org/feedback" target="_blank" rel="noopener">feedback page ↗</a>.</li>
          <li>See the <Link to="/disclaimer">disclaimer</Link> and <Link to="/methodology">methodology</Link> before citing.</li>
        </ul>
      </section>
    </main>
  );
}
