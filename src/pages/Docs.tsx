/**
 * /docs — the Budget API catalogue: datasets, documents and every endpoint
 * from the API's own OpenAPI spec, with live links. The endpoint list is
 * fetched from /api/v1/openapi.json at runtime, so it cannot drift from
 * the API; Quezon City counts beside the national totals come from this
 * portal's scope queries.
 */
import { Link } from '@tanstack/react-router';
import { useSuspenseQuery } from '@tanstack/react-query';
import { Await, External } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { count, php, phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import { summarise } from '../lib/scope';
import { datasetsQueryOptions, openApiQueryOptions } from '../lib/queries';

const GROUPS: { key: string; label: string; match: (p: string) => boolean }[] = [
  { key: 'hgab', label: 'House bill FY2027 — the House version against the NEP', match: (p) => p.includes('/hgab/2027') },
  { key: 'nep', label: 'NEP FY2027 — the National Expenditure Program', match: (p) => p.includes('/nep/2027') },
  { key: 'gaa', label: 'GAA FY2020–2026 — the enacted budgets', match: (p) => p.includes('/gaa') && !p.includes('hgab') },
  { key: 'hearings', label: 'Budget hearings — what was said, topic by topic', match: (p) => p.includes('/hearings') },
  { key: 'cycle', label: 'Budget cycle — coverage by department', match: (p) => p.includes('/budget-cycle') },
  { key: 'root', label: 'Root', match: (p) => p === '/api/v1' },
];

export default function DocsPage() {
  const { client, scope } = usePortal();
  const datasets = useSuspenseQuery(datasetsQueryOptions()).data.data;
  const spec = useSuspenseQuery(openApiQueryOptions()).data;
  const paths = Object.entries(spec.paths).sort(([a], [b]) => a.localeCompare(b));
  const grouped = GROUPS.map((g) => ({ ...g, paths: paths.filter(([p]) => g.match(p)) })).filter((g) => g.paths.length);

  return (
    <main className="page main">
      <PageHead eyebrow={<>API docs<span className="sep">·</span>Quezon City</>} title="The Budget API behind this portal">
        <p>
          A free, public, read-only API over Philippine national budget data — the enacted budgets, the 2027 NEP against
          House Bill 10858, and the budget hearings. This portal reads it live; every figure can be re-asked from the
          same endpoints. Full documentation and the MCP server are on the{' '}
          <External href={`${client.base}/docs`}>API docs page</External>.
        </p>
      </PageHead>

      <section className="section" aria-labelledby="api-conv-h">
        <h2 id="api-conv-h" className="section-h">Conventions</h2>
        <ul className="plain-list">
          <li><strong>Amounts are integer pesos.</strong> <code>null</code> means that version has no such line — never zero.</li>
          <li><strong>Compare, never add.</strong> The NEP and the House bill are two versions of one budget.</li>
          <li><strong>Pagination.</strong> Project lists page with <code>limit</code>/<code>offset</code>; GAA lists page with <code>limit</code>/<code>cursor</code>.</li>
          <li><strong>Pairings are candidates.</strong> “House-only” and “NEP-only” lines are leads to check, not confirmed insertions or deletions.</li>
          <li><strong>Public and read-only.</strong> No key, no account; every GET above can be re-asked from the links on this page.</li>
        </ul>
      </section>

      <Await state={scope} what="the Quezon City queries">
        {(s) => {
          const summary = summarise(s.projects);
          return (
            <section className="section" aria-labelledby="api-datasets-h">
              <h2 id="api-datasets-h" className="section-h">Datasets</h2>
              <table className="amounts">
                <caption>The four FY2027 programs: national totals, and Quezon City’s share as this portal scopes it</caption>
                <thead>
                  <tr>
                    <th scope="col">Program</th>
                    <th scope="col">Quezon City lines here</th>
                    <th scope="col">National NEP</th>
                    <th scope="col">National House bill</th>
                    <th scope="col">JSON</th>
                  </tr>
                </thead>
                <tbody>
                  {datasets.map((d) => {
                    const qc = summary.byDataset[d.key];
                    return (
                      <tr key={d.key}>
                        <th scope="row">
                          {d.label}
                          <span className="project-meta"><span>{d.summary}</span></span>
                        </th>
                        <td className="num">{qc ? `${count(qc.rows)} lines` : '—'}</td>
                        <td className="num r" title={phpFull(d.totals?.nep_php ?? null)}>{php(d.totals?.nep_php ?? null)}</td>
                        <td className="num r" title={phpFull(d.totals?.hgab3_php ?? null)}>{php(d.totals?.hgab3_php ?? null)}</td>
                        <td>
                          <External href={client.href(`/datasets/${d.key}`)}>API</External>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              <p className="fine">
                National totals are the API’s; Quezon City lines are this portal’s scope (two DPWH offices plus titles
                naming Quezon City in NCR). The source <Link to="/methodology" hash="documents">documents</Link> are catalogued
                on the methodology page.
              </p>
            </section>
          );
        }}
      </Await>

      <section className="section" aria-labelledby="api-endpoints-h">
        <h2 id="api-endpoints-h" className="section-h">Endpoints ({count(paths.length)} paths in the live spec)</h2>
        <p className="section-lede">
          Listed from the API’s OpenAPI spec, fetched as this page loads. Amounts are integer pesos; <code>null</code>{' '}
          means that version has no such line — never zero. The NEP and the House bill are compared, never added.
        </p>
        {grouped.map((g) => (
          <div key={g.key}>
            <h3 className="sub-h">{g.label}</h3>
            <table className="amounts">
              <caption>{g.label}</caption>
              <thead>
                <tr>
                  <th scope="col">Method</th>
                  <th scope="col">Path</th>
                  <th scope="col">What it returns</th>
                  <th scope="col">Try it</th>
                </tr>
              </thead>
              <tbody>
                {g.paths.flatMap(([path, ops]) =>
                  Object.entries(ops).map(([method, op]) => (
                    <tr key={`${method}:${path}`}>
                      <td>{method.toUpperCase()}</td>
                      <th scope="row"><code>{path}</code></th>
                      <td>{op.summary ?? op.operationId ?? ''}</td>
                      <td>
                        {path.includes('{') ? (
                          <span className="muted">needs an id</span>
                        ) : (
                          <External href={client.href(path)}>JSON</External>
                        )}
                      </td>
                    </tr>
                  )),
                )}
              </tbody>
            </table>
          </div>
        ))}
        <p className="fine">
          Spec: <External href={`${client.base}/api/v1/openapi.json`}>openapi.json</External> · AI clients:{' '}
          <External href={`${client.base}/docs#mcp`}>MCP server</External> · Example — Quezon City DPWH rows:{' '}
          <External
            href={client.href('/datasets/dpwh/projects', { office: 'Quezon City 1st District Engineering Office', limit: 5 })}
          >
            JSON
          </External>
          .
        </p>
      </section>
    </main>
  );
}
