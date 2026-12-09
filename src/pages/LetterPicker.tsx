import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Await } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { usePortal } from '../lib/portal-context';
import { letterSlug } from '../lib/letter';

export default function LetterPicker() {
  const { districts, config } = usePortal();
  const [find, setFind] = useState('');

  const filtered = useMemo(() => {
    const q = find.trim().toLowerCase();
    return (cards: import('../api/types').DistrictCard[]) =>
      q === ''
        ? cards
        : cards.filter((c) =>
            [c.label, c.representative?.name ?? '', ...c.offices.map((o) => o.name)]
              .join(' ')
              .toLowerCase()
              .includes(q),
          );
  }, [find]);

  return (
    <main className="page main">
      <PageHead
        eyebrow={<>FY2027<span className="sep">·</span>House Bill 10858<span className="sep">·</span>Write to your representative<span className="sep">·</span>{config.name}</>}
        title="Write to your representative"
      >
        <p>
          Pick your district: the letter asks your House member to explain the DPWH projects
          for your district in the 2027 budget, give the documents behind them, and account for
          the changes between the NEP and the House bill — with the project lists attached as
          annexes. Download it, fill in your name and address, sign, and send it.
        </p>
      </PageHead>

      <Await state={districts} what="districts">
        {(list) => {
          const cards = filtered(list.map((e) => e.data));
          const byOffice = new Map<string, typeof cards>();
          for (const c of cards) {
            const office = c.offices[0]?.name ?? 'No DPWH district engineering office listed';
            const group = byOffice.get(office) ?? [];
            group.push(c);
            byOffice.set(office, group);
          }
          return (
            <>
              <div className="lt-find">
                <label htmlFor="letter-find">Find your district</label>
                <input
                  id="letter-find"
                  type="search"
                  value={find}
                  onChange={(e) => setFind(e.target.value)}
                  placeholder="District, representative, or office…"
                />
                <span className="stat-note">{cards.length} of 6 districts</span>
              </div>
              {cards.length === 0 && <p className="state">No districts match “{find}”.</p>}
              {[...byOffice.entries()].map(([office, group]) => (
                <section key={office} className="lt-region" aria-label={office}>
                  <h2>
                    {office}
                    <span>{group.length} districts</span>
                  </h2>
                  <ul>
                    {group.map((c) => (
                      <li key={c.id}>
                        <Link to={`/letter/${letterSlug(c.id)}`}>{c.label}</Link>
                        <span className="lt-meta">
                          {c.representative?.name ?? 'No representative listed'} ·{' '}
                          {c.attribution.code === 'B' || c.attribution.code === 'mixed'
                            ? 'shared office'
                            : c.attribution.code === 'A'
                              ? 'lone office'
                              : 'no office listed'}
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </>
          );
        }}
      </Await>
    </main>
  );
}
