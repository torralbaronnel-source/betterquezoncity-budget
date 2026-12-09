import { Link } from '@tanstack/react-router';
import { Await } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { usePortal } from '../lib/portal-context';
import { letterSlug } from '../lib/letter';

export default function LetterPicker() {
  const { districts, config } = usePortal();
  return (
    <main className="page main">
      <PageHead
        eyebrow={<>FY 2027<span className="sep">·</span>Write to your representative<span className="sep">·</span>{config.name}</>}
        title="Write to your representative"
      >
        <p>
          A ready-to-send letter asking your House member to explain the DPWH projects for your
          district in the 2027 budget, give the documents behind them, and account for the
          changes between the NEP and the House bill. Pick your district, download the text,
          fill in your name and address, sign, and send it. The annexes list the projects as
          published — a project missing from the NEP is a candidate to check, not proof of
          wrongdoing, and the letter asks rather than accuses.
        </p>
      </PageHead>
      <Await state={districts} what="districts">
        {(list) => {
          const cards = list.map((e) => e.data);
          return (
            <div className="ogrid">
              {cards.map((c) => (
                <article key={c.id} className="ocard">
                  <p className="label">Legislative district</p>
                  <h3>
                    <Link to={`/letter/${letterSlug(c.id)}`}>{c.label}</Link>
                  </h3>
                  <p className="small">
                    {c.representative?.name ?? 'No representative listed'}
                    {c.offices.length > 0 && (
                      <>
                        {' '}
                        · served by {c.offices.map((o) => o.name).join(' and ')}
                      </>
                    )}
                  </p>
                </article>
              ))}
            </div>
          );
        }}
      </Await>
    </main>
  );
}
