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
      <PageHead eyebrow={<>Contractors<span className="sep">·</span>Quezon City</>} title="Sino ang nagtatayo ng projects na ito — nasaan ang record">
        <p>
          Inilalathala ng Budget API na nagpapagana sa portal na ito ang amount, office, at source page
          ng bawat project — pero walang contractor o awardee field. Ang contractor ranking na bubuuin
          mula rito ay imbento, kaya itinuturo ng page na ito sa records na talagang nagbabanggit kung
          sino ang binayaran para magtayo.
        </p>
      </PageHead>

      <section className="section" aria-labelledby="con-where-h">
        <h2 id="con-where-h" className="section-h">Nasaan ang contractor records ng Quezon City</h2>
        <ul className="plain-list">
          <li>
            <External href="https://betterquezoncity.org/procurement">PhilGEPS awards sa main portal</External> —
            Quezon City procurement contracts mula sa Philippine Government Electronic Procurement System,
            puwedeng i-search at i-download bilang CSV, awardee by awardee.
          </li>
          <li>
            <External href="https://budget.bettergov.ph/hgab/2027/contractors">Contractors sa budget.bettergov.ph</External>{' '}
            — ang national contractors view, na nag-uugnay sa published contract list ng DPWH sa budget lines
            (national figures, hindi Quezon City lang).
          </li>
          <li>
            Ang sariling open data ng DPWH at ang PhilGEPS portal ay naglalathala ng underlying notices at
            awards; ang documents sa likod ng bawat amount sa site na ito ay naka-link mula sa{' '}
            <Link to="/methodology" hash="documents">methodology page</Link>.
          </li>
        </ul>
      </section>

      <section className="section" aria-labelledby="con-here-h">
        <h2 id="con-here-h" className="section-h">Ano ang masasabi ng portal na ito — at paano mahanap ang builder</h2>
        <p className="section-lede">
          Kung aling office ang may hawak ng bawat project, kung magkano ang inilaan dito sa bawat version,
          at ang page ng published document sa likod ng amount. Para mahanap kung sino ang nagtayo ng
          partikular na Quezon City project:
        </p>
        <ol className="plain-list numbered-list">
          <li>Hanapin ang project at DPWH office nito rito — inililista ng <Link to="/infrastructure">infrastructure pages</Link> ang bawat line kasama ang office at amounts nito.</li>
          <li>I-search ang parehong title o office sa <External href="https://betterquezoncity.org/procurement">PhilGEPS awards sa main portal</External>.</li>
          <li>I-cross-check ang awarded amount laban sa allotment at source page dito bago i-cite ang alinman.</li>
        </ol>
        <p className="fine">Kapag nagkaroon na ng contractor field ang Budget API, magiging ranking ang page na ito; hanggang doon, pointer lang ito.</p>
      </section>
    </main>
  );
}
