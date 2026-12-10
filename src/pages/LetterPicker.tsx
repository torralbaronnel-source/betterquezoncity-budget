import { useMemo, useState } from 'react';
import { Link } from '@tanstack/react-router';
import { Await } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { usePortal } from '../lib/portal-context';
import { letterSlug } from '../lib/letter-slug';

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
        title="Magsulat sa representative mo"
      >
        <p>
          Piliin ang district mo: hinihiling sa letter ang House member mo na ipaliwanag ang DPWH
          projects para sa district mo sa 2027 budget, ibigay ang documents sa likod nito, at
          i-account ang mga pagbabago sa pagitan ng NEP at House bill — kasama ang project lists
          bilang annexes. I-download ito, punan ang pangalan at address mo, lagdaan, at ipadala.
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
                <label htmlFor="letter-find">Hanapin ang district mo</label>
                <input
                  id="letter-find"
                  type="search"
                  value={find}
                  onChange={(e) => setFind(e.target.value)}
                  placeholder="District, representative, o office…"
                />
                <span className="stat-note">{cards.length} sa 6 districts</span>
              </div>
              {cards.length === 0 && <p className="state">Walang districts na tumugma sa “{find}”.</p>}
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
                          {c.representative?.name ?? 'Walang representative na nakalista'} ·{' '}
                          {c.attribution.code === 'B' || c.attribution.code === 'mixed'
                            ? 'shared office (maraming districts)'
                            : c.attribution.code === 'A'
                              ? 'lone office (iisang district)'
                              : 'walang office na nakalista'}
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
