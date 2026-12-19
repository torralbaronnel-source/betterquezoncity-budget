import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from '@tanstack/react-router';
import { useSuspenseQuery, useQuery } from '@tanstack/react-query';
import type { Envelope, ProjectDetail, Version } from '../api/types';
import { DATASET_KEYS, shortNameOf, type DatasetKey } from '../config';
import { Disclaimers, External, ReasonTags, StatusChip } from '../components/Bits';
import { count, php, phpDelta, phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { projectKey } from '../lib/scope';
import { reportHref } from '../lib/report';
import { projectQueryOptions } from '../lib/queries';
import {
  SENATE,
  SENATE_STATUS_LABELS,
  senateForProject,
  senatePdfUrl,
  senateSnapshotDate,
} from '../lib/senate';
import { memberVerdictLabel, reviewerForProject } from '../lib/reviews';
import { bicamProjectQueryOptions } from '../lib/bicam';

const VERSIONS: Version[] = ['nep', 'hgab2', 'hgab3', 'api'];
const FALLBACK_VERSION_LABELS: Record<Version, string> = {
  nep: 'NEP',
  hgab2: 'House bill, second reading',
  hgab3: 'House bill, third reading',
  api: 'DPWH transparency website listing',
};

export default function Project() {
  const { dataset = '', id = '' } = useParams({ strict: false });
  const valid = (DATASET_KEYS as readonly string[]).includes(dataset);

  if (!valid) {
    return (
      <main className="page main">
        <p className="state">There is no program called “{dataset}”. <Link to="/">Back to every project</Link></p>
      </main>
    );
  }
  return <ProjectData dataset={dataset as DatasetKey} id={id} />;
}

function ProjectData({ dataset, id }: { dataset: DatasetKey; id: string }) {
  const env = useSuspenseQuery(projectQueryOptions(dataset, id)).data;
  return (
    <main className="page main">
      <p className="crumbs"><Link to="/">← Every project</Link></p>
      <ProjectView env={env} />
    </main>
  );
}

function ProjectView({ env }: { env: Envelope<ProjectDetail> }) {
  const { config, overview, scope, client } = usePortal();
  const location = useLocation();
  const p = env.data;
  const [pageUrl, setPageUrl] = useState('');
  useEffect(() => setPageUrl(window.location.origin + location.pathname), [location.pathname]);

  const ov = overview.status === 'ready' ? overview.value.data : null;
  const bicam = useQuery(bicamProjectQueryOptions(p.dataset, p.id, p.title));
  const program = ov?.datasets.find((d) => d.key === p.dataset);
  const versionLabel = (v: Version) => ov?.record_versions.find((r) => r.key === v)?.label ?? FALLBACK_VERSION_LABELS[v];
  const inScope = scope.status === 'ready' ? scope.value.projects.find((x) => x.key === projectKey(p.dataset, p.id)) : undefined;
  const versions = VERSIONS.filter((v) => v !== 'api' || p.dataset === 'dpwh');
  const report = reportHref(config, p, pageUrl);

  const details: [string, string | null][] = [
    ['Program', program?.label ?? p.dataset.toUpperCase()],
    ['Program line', p.program],
    ['Sub-line', p.pap],
    ['DPWH office', p.office],
    ['Region', p.region],
    ['How the two versions were matched', p.labels.match?.label ?? null],
    ['Between the House readings', p.labels.reading?.label ?? null],
    ['DPWH transparency website', p.labels.dpwh_site?.label ?? null],
    ['Length', p.length_m != null ? `${Math.round(p.length_m).toLocaleString('en-US')} m` : null],
  ];

  return (
    <article className="project">
      <p className="eyebrow">
        {program?.short ?? p.dataset.toUpperCase()}<span className="sep">·</span>FY 2027
        {p.office && <><span className="sep">·</span>{p.office}</>}
      </p>
      <h1 className="project-h">{p.title}</h1>
      <div className="project-status">
        <StatusChip group={p.bridge_group} label={p.status_label} held={p.held} />
        {p.labels.status.help && <p className="muted">{p.labels.status.help}</p>}
      </div>

      <div className="project-grid">
        <section aria-labelledby="amounts-h">
          <h2 id="amounts-h" className="section-h">Amount in each version, with the page it is on</h2>
          <table className="amounts">
            <tbody>
              {versions.map((v) => {
                const amount = p[`${v}_php` as const];
                const pdf = p.pdf_url[v];
                const page = v === 'api' ? null : p[`${v}_page` as const];
                return (
                  <tr key={v}>
                    <th scope="row">{versionLabel(v)}</th>
                    <td className="num r" title={phpFull(amount)}>{amount == null ? <span className="muted">not listed</span> : php(amount)}</td>
                    <td className="r">
                      {pdf ? <External href={pdf}>{page ? `Page ${page}` : 'Open the document'}</External> : <span className="muted">—</span>}
                    </td>
                  </tr>
                );
              })}
              {(() => {
                const senate = senateForProject(p.dataset, p.id);
                if (!senate) {
                  return SENATE.rows.some((r) => r.dataset === p.dataset) ? (
                    <tr>
                      <th scope="row">Senate second reading (Dec 2026)</th>
                      <td className="muted" colSpan={2}>
                        No matching QC line in the Senate snapshot checked {senateSnapshotDate()}
                      </td>
                    </tr>
                  ) : null;
                }
                const pdf = senatePdfUrl(p.dataset, senate.senate_page, senate.version ?? 'r2');
                return (
                  <tr>
                    <th scope="row">
                      Senate second reading (Dec 2026)
                      <span className="muted"> — {SENATE_STATUS_LABELS[senate.status] ?? senate.status}</span>
                    </th>
                    <td className="num r" title={phpFull(senate.senate_php)}>
                      {senate.senate_php === 0 ? '₱0' : php(senate.senate_php)}
                    </td>
                    <td className="r">
                      {pdf ? (
                        <External href={pdf}>
                          {senate.senate_page ? `Page ${senate.senate_page}` : 'Open the report'}
                        </External>
                      ) : (
                        <span className="muted">—</span>
                      )}
                    </td>
                  </tr>
                );
              })()}
              {(() => {
                const row = bicam.data ?? null;
                if (bicam.isPending && bicam.fetchStatus === 'fetching') {
                  return (
                    <tr>
                      <th scope="row">Bicam conference (Dec 2026)</th>
                      <td className="muted" colSpan={2}>Loading the conference decision…</td>
                    </tr>
                  );
                }
                if (bicam.isError) {
                  return (
                    <tr>
                      <th scope="row">Bicam conference (Dec 2026)</th>
                      <td className="muted" colSpan={2}>
                        Could not load the conference decision. See the <Link to="/bicam">bicam page</Link>.
                      </td>
                    </tr>
                  );
                }
                if (bicam.isPending) {
                  return (
                    <tr>
                      <th scope="row">Bicam conference (Dec 2026)</th>
                      <td className="muted" colSpan={2}>
                        Not available for this program. See the <Link to="/bicam">bicam page</Link>.
                      </td>
                    </tr>
                  );
                }
                if (!row) {
                  return (
                    <tr>
                      <th scope="row">Bicam conference (Dec 2026)</th>
                      <td className="muted" colSpan={2}>
                        No matching line found (searched by title). See the <Link to="/bicam">bicam page</Link>.
                      </td>
                    </tr>
                  );
                }
                return (
                  <tr>
                    <th scope="row">
                      Bicam conference (Dec 2026)
                      <span className="muted">
                        {row.decided
                          ? ` — decision${row.decided_at ? ` ${row.decided_at.slice(0, 10)}` : ''}`
                          : ' — no decision yet (carries the starting amount)'}
                      </span>
                    </th>
                    <td className="num r" title={phpFull(row.bicam_php)}>
                      {row.bicam_php == null ? <span className="muted">not listed</span> : php(row.bicam_php)}
                    </td>
                    <td className="r">
                      <External href="https://budget.bettergov.ph/bicam/2027">Open the tracker</External>
                    </td>
                  </tr>
                );
              })()}
              <tr className="amounts-total">
                <th scope="row">Change, House bill against the NEP</th>
                <td className="num r">{phpDelta(p.delta_php)}</td>
                <td />
              </tr>
            </tbody>
          </table>
          <p className="fine">
            The NEP and the House bill are two versions of one budget, so the amounts are compared, never added. Open the
            page to check the figure against the document itself.
          </p>

          {(() => {
            const rv = reviewerForProject(p.dataset, p.id);
            if (!rv) return null;
            return (
              <>
                <h3 className="sub-h">National reviewer</h3>
                {rv.member ? (
                  <p className="small">
                    <strong>Members:</strong> {memberVerdictLabel(rv.member.verdict) ?? 'review in progress'} ·{' '}
                    {count(rv.member.reviews)} review(s)
                    {rv.member.verdicts && (
                      <>
                        {' '}— satisfactory {rv.member.verdicts.satisfactory} · needs attention{' '}
                        {rv.member.verdicts.needs_attention} · needs immediate attention{' '}
                        {rv.member.verdicts.needs_immediate_attention}
                      </>
                    )}
                    {rv.member.updatedAt && <span className="muted"> · updated {rv.member.updatedAt.slice(0, 10)}</span>}
                  </p>
                ) : (
                  <p className="small">
                    In the national reviewer dataset ({count(rv.redFlagCount)} red flags) — no member review yet.{' '}
                    <Link to="/review">Review it here</Link> or{' '}
                    <External href="https://budget.bettergov.ph/hgab/2027/review">on the national reviewer</External>.
                  </p>
                )}
              </>
            );
          })()}

          {p.labels.flags.length > 0 && (
            <>
              <h3 className="sub-h">Notes on this line</h3>
              <ul className="flags">
                {p.labels.flags.map((f) => <li key={f.code}>{f.label}{f.help ? <span className="muted"> {f.help}</span> : null}</li>)}
              </ul>
            </>
          )}
        </section>

        <aside className="project-side">
          <dl className="details">
            {details.filter(([, v]) => v).map(([k, v]) => (
              <div key={k}>
                <dt className="label">{k}</dt>
                <dd>{v}</dd>
              </div>
            ))}
            {p.lat != null && p.lon != null && (
              <div>
                <dt className="label">Coordinates in the document</dt>
                <dd>
                  <External href={`https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lon}#map=15/${p.lat}/${p.lon}`}>
                    {p.lat.toFixed(5)}, {p.lon.toFixed(5)} on the map
                  </External>
                </dd>
              </div>
            )}
            <div>
              <dt className="label">Why it is in this portal</dt>
              <dd>
                {inScope ? (
                  <ReasonTags reasons={inScope.reasons} />
                ) : (
                  <span className="muted">It is not among this portal’s projects; it is shown because you followed a link to it.</span>
                )}
              </dd>
            </div>
          </dl>

          <div className="report">
            <p className="label">Seen this project on the ground?</p>
            {report ? (
              <a className="button button-primary" href={report}>Report on this project ↗</a>
            ) : (
              <p className="small">
                Citizen reports will go to one place for every portal, budget.bettergov.ph. Reporting is not open yet.
              </p>
            )}
          </div>

          <p className="small links">
            <External href="https://betterquezoncity.org/budget">This project in the Quezon City budget</External>
            <br />
            <External href={client.href(p.api_url)}>The API record (JSON)</External>
          </p>
        </aside>
      </div>

      <Disclaimers items={env.disclaimers} />
    </article>
  );
}
