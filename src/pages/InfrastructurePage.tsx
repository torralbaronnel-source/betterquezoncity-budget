/**
 * /infrastructure — DPWH projects in each stage of the FY2027 budget for
 * Quezon City, the four programs, and the themes (flood control,
 * multi-purpose buildings, roads and bridges) matched on the API's own
 * fields. Enacted years live on /gaa; Senate versions on /senate.
 */
import { Link } from '@tanstack/react-router';
import { DATASET_KEYS } from '../config';
import { Await, External, ProjectLink } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { shortOffice, themeRows, topRows } from '../lib/boards';
import { count, php, phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { summarise, type ScopedProject } from '../lib/scope';
import { senateRows } from '../lib/senate';
import { ProjectRowsTable } from './ExplorePage';

export default function InfrastructurePage() {
  const { scope, overview } = usePortal();
  return (
    <main className="page main">
      <PageHead eyebrow={<>Infrastructure<span className="sep">·</span>Quezon City</>} title="DPWH projects in each stage of the budget">
        <p>
          Every Quezon City line in the four infrastructure programs — DPWH, farm-to-market roads, health facilities and
          irrigation — as it moves from the NEP to the House bill, the Senate, and the enacted budgets. Amounts are
          compared per version, never added.
        </p>
      </PageHead>
      <Await state={scope} what="the project rows">
        {(s) => {
          const rows = s.projects;
          const summary = summarise(rows);
          const datasets = overview.status === 'ready' ? overview.value.data.datasets : [];
          const senateCr = senateRows('cr');
          const senateR2 = senateRows('r2');
          const themes: { id: string; title: string; pattern: RegExp; blurb: string; preset?: string }[] = [
            {
              id: 'flood',
              title: 'Flood control and drainage',
              pattern: /flood|drainage/i,
              blurb: 'Matched on the words flood/drainage in the title, program or sub-line, as the API publishes them.',
              preset: 'Flood',
            },
            {
              id: 'mpb',
              title: 'Multi-purpose buildings',
              pattern: /multi-purpose/i,
              blurb: 'Matched on “multi-purpose” in the published title or lines.',
              preset: 'Multi-Purpose',
            },
            {
              id: 'roads',
              title: 'Roads and bridges',
              pattern: /road|bridge|viaduct|flyover/i,
              blurb: 'Matched on road/bridge wording in the published fields.',
            },
            {
              id: 'schools',
              title: 'Schools',
              pattern: /school/i,
              blurb: 'School lines named in the 2027 lists. Enacted school buildings by year are on the budgets page, searched the same way.',
              preset: 'School',
            },
          ];

          return (
            <>
              <section className="section" aria-labelledby="inf-stages-h">
                <h2 id="inf-stages-h" className="section-h">The 2027 stages</h2>
                <ol className="plain-list numbered-list">
                  <li><strong>NEP (submitted)</strong> — the President’s proposal; every later amount is measured against it.</li>
                  <li><strong>House bill (approved)</strong> — HB 10858 against the NEP: insertions, deletions and amount changes, each traced to its page.</li>
                  <li><strong>Senate (committee report, then second reading)</strong> — the Senate’s amendments against the House bill; still proposals.</li>
                  <li><strong>Bicameral conference, then signing</strong> — one settled text becomes the GAA, the budget that is law. Enacted years sit on the <Link to="/gaa">budgets page</Link>.</li>
                </ol>
                <div className="ogrid">
                  <StageCard
                    label="NEP · submitted"
                    value={`${php(summary.nep.php)} in ${count(summary.nep.rows)} lines`}
                    to="/"
                    hash="projects"
                    text="The President’s proposal: every Quezon City line as submitted."
                  />
                  <StageCard
                    label="House bill · approved"
                    value={`${php(summary.house.php)} in ${count(summary.house.rows)} lines`}
                    to="/"
                    hash="projects"
                    text="House Bill 10858 against the NEP — insertions, deletions and amount changes, each traced to its page."
                  />
                  <StageCard
                    label="Senate · second reading"
                    value={`${count(senateR2.length)} lines carry Senate amounts`}
                    to="/senate"
                    text="The Senate’s committee report and second reading, against the House bill. Not enacted yet."
                  />
                  <StageCard
                    label="Senate · committee report"
                    value={`${count(senateCr.length)} lines checked`}
                    to="/senate"
                    search={{ v: 'cr' }}
                    text="The first Senate version (November 2026), kept beside second reading."
                  />
                </div>
              </section>

              <section className="section" aria-labelledby="inf-programs-h">
                <h2 id="inf-programs-h" className="section-h">The four programs</h2>
                <div className="ogrid">
                  {DATASET_KEYS.map((k) => {
                    const info = datasets.find((d) => d.key === k);
                    const cell = summary.byDataset[k];
                    return (
                      <article className="ocard" key={k}>
                        <header className="ocard-head">
                          <div>
                            <p className="label">{info?.agency ?? k}</p>
                            <h3>
                              <Link to="/infrastructure/$dataset" params={{ dataset: k }}>{info?.label ?? k.toUpperCase()}</Link>
                            </h3>
                          </div>
                          <span className="tag tag-place">{cell ? `${count(cell.rows)} QC lines` : 'none in QC scope'}</span>
                        </header>
                        <p>{info?.summary}</p>
                        {cell && (
                          <p className="small">
                            NEP {php(cell.nep_php)} · House bill <strong>{php(cell.house_php)}</strong> (title={phpFull(cell.house_php)}) — compared, never added.
                          </p>
                        )}
                      </article>
                    );
                  })}
                </div>
              </section>

              {themes.map((t) => {
                const matched = themeRows(rows, t.pattern);
                const top = topRows(matched, () => true, (p) => p.house_php ?? p.nep_php ?? 0, 10);
                const sum = summarise(matched);
                return (
                  <section className="section" id={t.id} key={t.id} aria-labelledby={`inf-${t.id}-h`}>
                    <div className="list-head">
                      <h2 id={`inf-${t.id}-h`} className="section-h">{t.title} ({count(matched.length)})</h2>
                      {t.preset && (
                        <Link to="/gaa" search={{ q: t.preset }} className="button button-quiet">
                          Enacted years for this theme
                        </Link>
                      )}
                    </div>
                    <p className="section-lede">
                      {t.blurb} Quezon City 2027: NEP {php(sum.nep.php)} · House bill {php(sum.house.php)} — compared, never added.
                      Offices in these lines: {[...new Set(matched.map((p) => p.office).filter(Boolean) as string[])].map(shortOffice).join('; ') || 'none listed'}.
                    </p>
                    {top.length ? (
                      <ProjectRowsTable rows={top} caption={`${t.title} in Quezon City, largest first`} />
                    ) : (
                      <p className="fine">No Quezon City line matches this theme in the 2027 lists.</p>
                    )}
                  </section>
                );
              })}

              <section className="section" aria-labelledby="inf-years-h">
                <h2 id="inf-years-h" className="section-h">Over the years</h2>
                <p className="section-lede">
                  The enacted budgets (2020–2026) list these works by name, not by office. The{' '}
                  <Link to="/gaa">budgets page</Link> searches every department for programs naming Quezon City — flood
                  control, multi-purpose buildings, roads and schools included — and shows each DPWH office’s whole yearly
                  budget beside the 2027 proposals. Procurement awards for these works are on the main portal’s{' '}
                  <External href="https://betterquezoncity.org/procurement">procurement page</External> (PhilGEPS); the Budget
                  API carries no contractor field.
                </p>
              </section>
            </>
          );
        }}
      </Await>
    </main>
  );
}

function StageCard({
  label,
  value,
  to,
  hash,
  search,
  text,
}: {
  label: string;
  value: string;
  to: string;
  hash?: string;
  search?: Record<string, string>;
  text: string;
}) {
  return (
    <article className="ocard">
      <header className="ocard-head">
        <div>
          <p className="label">{label}</p>
          <h3>{value}</h3>
        </div>
      </header>
      <p>{text}</p>
      {/* @ts-expect-error search is optional per card */}
      <p className="small"><Link to={to} hash={hash} search={search}>Open →</Link></p>
    </article>
  );
}

export function ThemeTopRows({ rows }: { rows: ScopedProject[] }) {
  return (
    <ul className="flags">
      {rows.map((p) => (
        <li key={p.key}>
          <ProjectLink dataset={p.dataset} id={p.id}>{p.title}</ProjectLink> — {php(p.house_php ?? p.nep_php)}
        </li>
      ))}
    </ul>
  );
}
