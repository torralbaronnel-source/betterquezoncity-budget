/**
 * /glossary — the API's own terms for the 2027 comparison, searchable.
 * Every definition comes from the overview response, so the words cannot drift.
 */
import { useMemo, useState } from 'react';
import { Await } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { count } from '../lib/format';
import { usePortal } from '../lib/portal-context';

/** One-line Taglish glosses added by this portal; the API definitions above stay verbatim. */
const GLOSSES: Record<string, string> = {
  nep: 'Sa madaling salita: ang proposed budget ng Presidente.',
  hgab: 'Sa madaling salita: version ng House ng budget (HB 10858 para sa 2027).',
  reading: 'Sa madaling salita: dalawang beses bumoboto ang House; ang third-reading text ang ipinapadala sa Senate.',
  pap: 'Sa madaling salita: heading sa budget kung saan naka-lista ang projects.',
  deo: 'Sa madaling salita: ang DPWH field office na nagsasagawa ng projects sa isang lugar.',
  fap: 'Sa madaling salita: project na bahagyang binabayaran ng loan o grant mula sa ibang bansa.',
  candidate: 'Sa madaling salita: lead na i-check, hindi kumpirmadong pagbabago.',
  tier: 'Sa madaling salita: Tier A = iisang district lang ang sakop; Tier B = maraming districts ang sakop.',
  residual: 'Sa madaling salita: pera sa Central Office o regional office — hindi lumalabas sa anumang district card.',
  stages: 'Sa madaling salita: dalawang version ng iisang budget — ikumpara, huwag pagsamahin.',
};

export default function Glossary() {
  const { overview } = usePortal();
  const [q, setQ] = useState('');
  return (
    <main className="page main">
      <PageHead eyebrow={<>Glossary<span className="sep">·</span>Quezon City</>} title="Mga salitang assumed alam ng budget">
        <p>
          Plain-language definitions, gaya ng inilalathala ng Budget API para sa FY2027 comparison,
          plus isang Taglish gloss bawat termino mula sa portal na ito. Ang amounts ay nasa pesos;
          ang dash ay nangangahulugang walang ganung line ang dokumento — hindi kailanman zero.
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
                  <span className="label">Mag-search sa glossary ({count(entries.length)} terms)</span>
                  <input type="search" value={q} placeholder="NEP, insertion, Tier B…" onChange={(e) => setQ(e.target.value)} />
                </label>
              </div>
              {filtered.length ? (
                <dl className="terms">
                  {filtered.map(([k, t]) => (
                    <div key={k}>
                      <dt>{t.term}</dt>
                      <dd>
                        {t.meaning}
                        {GLOSSES[k] && <span className="stat-note"> {GLOSSES[k]}</span>}
                      </dd>
                    </div>
                  ))}
                </dl>
              ) : (
                <p className="state">Walang terminong tumugma. Subukan ang mas kaunting salita.</p>
              )}
              <p className="fine">Definitions: BetterGov.ph Budget API overview (verbatim), plus Taglish glosses from this portal. Ang mas buong glossary ng national site (226 terms) ay nasa budget.bettergov.ph/glossary.</p>
            </>
          );
        }}
      </Await>
    </main>
  );
}
