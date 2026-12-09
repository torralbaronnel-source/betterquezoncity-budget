/**
 * /contractors — the Budget API publishes amounts, offices and document
 * pages, but no contractor or awardee field, so no contractor ranking can
 * be built from it honestly. This page says where Quezon City's contractor
 * records actually live, instead of inventing a board.
 */
import { Link } from '@tanstack/react-router';
import { External } from '../components/Bits';
import { PageHead } from '../components/Chrome';

export default function ContractorsPage() {
  return (
    <main className="page main">
      <PageHead eyebrow={<>Contractors<span className="sep">·</span>Quezon City</>} title="Who builds these projects — where the record is">
        <p>
          The Budget API that powers this portal publishes each project’s amount, office and source page — but no
          contractor or awardee field. A contractor ranking built from it would be invented, so this page points to the
          records that do name who was paid to build.
        </p>
      </PageHead>

      <section className="section" aria-labelledby="con-where-h">
        <h2 id="con-where-h" className="section-h">Where Quezon City contractor records live</h2>
        <ul className="plain-list">
          <li>
            <External href="https://betterquezoncity.org/procurement">PhilGEPS awards on the main portal</External> —
            Quezon City procurement contracts from the Philippine Government Electronic Procurement System, searchable
            and downloadable as CSV, awardee by awardee.
          </li>
          <li>
            <External href="https://budget.bettergov.ph/hgab/2027/contractors">Contractors on budget.bettergov.ph</External>{' '}
            — the national contractors view, joining DPWH’s published contract list to the budget lines (national
            figures, not Quezon City only).
          </li>
          <li>
            DPWH’s own open data and the PhilGEPS portal publish the underlying notices and awards; the documents behind
            each amount on this site link from the <Link to="/methodology" hash="documents">methodology page</Link>.
          </li>
        </ul>
      </section>

      <section className="section" aria-labelledby="con-here-h">
        <h2 id="con-here-h" className="section-h">What this portal can say — and how to find the builder</h2>
        <p className="section-lede">
          Which office carries each project, what it was allotted in each version, and the page of the published document
          behind the amount. To find who built a specific Quezon City project:
        </p>
        <ol className="plain-list numbered-list">
          <li>Find the project and its DPWH office here — the <Link to="/infrastructure">infrastructure pages</Link> list each line with its office and amounts.</li>
          <li>Search the same title or office in the <External href="https://betterquezoncity.org/procurement">PhilGEPS awards on the main portal</External>.</li>
          <li>Cross-check the awarded amount against the allotment and source page here before citing either.</li>
        </ol>
        <p className="fine">When a contractor field enters the Budget API, this page becomes a ranking; until then it stays a pointer.</p>
      </section>
    </main>
  );
}
