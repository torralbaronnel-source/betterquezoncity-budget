/**
 * /glossary — the API's own terms for the 2027 comparison, searchable.
 * Every definition comes from the overview response, so the words cannot drift.
 */
import { useMemo, useState } from 'react';
import { Await } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { count } from '../lib/format';
import { usePortal } from '../lib/portal-context';

export default function Glossary() {
  const { overview } = usePortal();
  const [q, setQ] = useState('');
  return (
    <main className="page main">
      <PageHead eyebrow={<>Glossary<span className="sep">·</span>Quezon City</>} title="The words the budget assumes you know">
        <p>
          Plain-language definitions, as the Budget API publishes them for the FY2027 comparison. Amounts are in pesos; a
          dash means the document has no such line — never zero.
        </p>
      </PageHead>
      <Await state={overview} what="the glossary">
        {(ov) => {
          const entries = Object.entries(ov.data.terms);
          const words = q.toLowerCase().split(/\s+/).filter(Boolean);
          const filtered = words.length
            ? entries.filter(([, t]) => words.every((w) => `${t.term} ${t.meaning}`.toLowerCase().includes(w)))
            : entries;
          return (
            <>
              <div className="toolbar">
                <label className="field field-grow">
                  <span className="label">Search the glossary ({count(entries.length)} terms)</span>
                  <input type="search" value={q} placeholder="NEP, insertion, Tier B…" onChange={(e) => setQ(e.target.value)} />
                </label>
              </div>
              {filtered.length ? (
                <dl className="terms">
                  {filtered.map(([k, t]) => (
                    <div key={k}>
                      <dt>{t.term}</dt>
                      <dd>{t.meaning}</dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="state">No term matches. Try fewer words.</p>
              )}
              <p className="fine">Definitions: BetterGov.ph Budget API overview. The national site’s fuller glossary (226 terms) is at budget.bettergov.ph/glossary.</p>
            </>
          );
        }}
      </Await>
    </main>
  );
}
