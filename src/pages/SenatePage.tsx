/**
 * /senate — the Senate's versions of HB 10858 for the Quezon City scope:
 * Committee Report (Nov 2026) and second reading for third reading
 * (Dec 2026), from the build-time snapshot (src/lib/senate.ts). The Budget
 * API has no Senate endpoints; the snapshot script downloads BetterGov's
 * Senate parquet files and keeps only Quezon City rows. Neither version is
 * enacted; amounts are compared per version, never added across versions.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearch } from '@tanstack/react-router';
import { PageHead } from '../components/Chrome';
import { External } from '../components/Bits';
import { downloadText } from '../lib/csv';
import { count, php, phpDelta, phpFull } from '../lib/format';
import {
  SENATE,
  SENATE_STATUS_LABELS,
  SENATE_VERSIONS,
  senateCsv,
  senatePdfUrl,
  senateProjectTarget,
  senateRows,
  senateSnapshotDate,
  type SenateRow,
  type SenateVersion,
} from '../lib/senate';

const PAGE = 100;

function shortOffice(office: string): string {
  return office.replace(/ District Engineering Office$/, ' DEO');
}

/** Sentinel office-filter value for rows with no DEO (Central Office lines have offices; null-office rows may appear). */
const NONE_OFFICE = '__none__';
const officeLabel = (key: string) =>
  key === NONE_OFFICE ? 'Not listed under a district engineering office' : key;

export default function SenatePage() {
  const params = useSearch({ strict: false }) as Record<string, unknown>;
  const navigate = useNavigate();
  const textParam = (key: string) => (typeof params[key] === 'string' ? (params[key] as string) : '');
  const versionParam = textParam('v');
  const version: SenateVersion = versionParam === 'cr' ? 'cr' : 'r2';
  const q = textParam('q');
  const office = textParam('office');
  const status = textParam('status');
  const [shown, setShown] = useState(PAGE);

  const setParam = (key: string, value: string) => {
    void navigate({ to: '.', search: { ...params, [key]: value || undefined }, replace: true });
    setShown(PAGE);
  };

  // Draft search box: local typing state, URL commits after a pause.
  const [draftQ, setDraftQ] = useState(q);
  const paramsRef = useRef(params);
  useEffect(() => {
    paramsRef.current = params;
  });
  useEffect(() => {
    if (draftQ !== q) setDraftQ(q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  useEffect(() => {
    if (draftQ === q) return;
    const t = setTimeout(() => {
      void navigate({ to: '.', search: { ...paramsRef.current, q: draftQ || undefined }, replace: true });
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draftQ]);

  /** Switch version, dropping office/status filters that don't exist there. */
  const switchVersion = (next: SenateVersion) => {
    const other = senateRows(next);
    const statusOk = !status || other.some((r) => r.status === status);
    const officeOk =
      !office ||
      (office === NONE_OFFICE ? other.some((r) => r.office == null) : other.some((r) => r.office === office));
    void navigate({
      to: '.',
      search: {
        ...params,
        v: next === 'r2' ? undefined : next,
        status: statusOk ? status || undefined : undefined,
        office: officeOk ? office || undefined : undefined,
      },
      replace: true,
    });
    setShown(PAGE);
  };

  const clearFilters = () => {
    void navigate({
      to: '.',
      search: { v: version === 'r2' ? undefined : version },
      replace: true,
    });
    setShown(PAGE);
  };

  const rows = useMemo(() => senateRows(version), [version]);
  const ver = SENATE_VERSIONS.find((v) => v.key === version)!;

  const byOffice = useMemo(() => {
    const by = new Map<string, { n: number; changed: number; nep: number; house: number; senate: number }>();
    for (const r of rows) {
      const officeName = r.office ?? NONE_OFFICE;
      const cur = by.get(officeName) ?? { n: 0, changed: 0, nep: 0, house: 0, senate: 0 };
      cur.n += 1;
      if (r.status !== 'unchanged' && r.status !== 'renamed') cur.changed += 1;
      cur.nep += r.nep_php ?? 0;
      cur.house += r.house_php ?? 0;
      cur.senate += r.senate_php ?? 0;
      by.set(officeName, cur);
    }
    return by;
  }, [rows]);

  const totals = useMemo(
    () =>
      [...byOffice.values()].reduce(
        (acc, v) => ({
          n: acc.n + v.n,
          changed: acc.changed + v.changed,
          nep: acc.nep + v.nep,
          house: acc.house + v.house,
          senate: acc.senate + v.senate,
        }),
        { n: 0, changed: 0, nep: 0, house: 0, senate: 0 },
      ),
    [byOffice],
  );

  const offices = useMemo(() => [...byOffice.entries()].sort((a, b) => b[1].house - a[1].house), [byOffice]);
  const statuses = useMemo(
    () => [...new Set(rows.map((r) => r.status))].sort(),
    [rows],
  );

  const filtered = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    return rows.filter((r) => {
      if (office === NONE_OFFICE ? r.office != null : office && r.office !== office) return false;
      if (status && r.status !== status) return false;
      if (words.length) {
        const hay = `${r.title} ${r.hb_title ?? ''} ${r.program ?? ''} ${r.pap ?? ''}`.toLowerCase();
        if (!words.every((w) => hay.includes(w))) return false;
      }
      return true;
    });
  }, [rows, q, office, status]);

  const topChanges = useMemo(
    () => [...rows].filter((r) => r.change_php !== 0).sort((a, b) => Math.abs(b.change_php) - Math.abs(a.change_php)).slice(0, 10),
    [rows],
  );

  const sourceUrls = Object.entries(SENATE.source).filter(([k]) => k.startsWith(`${version}:`));
  const manifestUrl = ver.key === 'r2'
    ? 'https://budget-assets.bettergov.ph/senate/2027/r2/manifest.json'
    : 'https://budget-assets.bettergov.ph/senate/2027/manifest.json';

  return (
    <main className="page main">
      <PageHead
        eyebrow={<>FY 2027<span className="sep">·</span>Senate<span className="sep">·</span>Quezon City</>}
        title="Ano ang ginawa ng Senate sa Quezon City lines"
      >
        <p>
          Binabago ng Senate ang House Bill 10858 muna sa committee, tapos sa second reading; susunod
          ang third-reading vote at bicameral conference nito, kaya wala pa rito ang enacted. {count(totals.changed)} sa {count(totals.n)} Quezon
          City lines sa {ver.label.toLowerCase()} ({ver.date}) ang nagbago ng amount o tinanggal, laban sa House bill.
          Inihahambing ang amounts kada version, hindi kailanman pinagsasama.
        </p>
      </PageHead>

      <div className="toolbar" role="group" aria-label="Version ng Senate">
        {SENATE_VERSIONS.map((v) => (
          <button
            key={v.key}
            type="button"
            className={`button${v.key === version ? ' button-primary' : ' button-quiet'}`}
            aria-pressed={v.key === version}
            onClick={() => switchVersion(v.key)}
          >
            {v.label} · {v.date}
          </button>
        ))}
      </div>

      <section className="section" aria-labelledby="senate-read-h">
        <h2 id="senate-read-h" className="section-h">Paano basahin ang page na ito</h2>
        <ol className="plain-list numbered-list">
          <li><strong>Piliin muna ang version</strong> — committee report (November) o second reading (December). Hindi kailanman pinagsasama ang dalawa.</li>
          <li><strong>Basahin ang “Change vs House” laban sa House bill column</strong> — ang cut line ay nagpapakita ng ₱0 sa Senate, katabi ang House amount nito.</li>
          <li><strong>Buksan ang source page</strong> para sa anumang line na i-cite mo; ang annex PDF page ang mismong dokumento ng Senate.</li>
          <li><strong>Tandaan ang stage</strong> — committee report at second reading ay proposals pa lang. Susunod pa ang bicameral conference at signing.</li>
        </ol>
      </section>

      <section className="section" aria-labelledby="senate-totals-h">
        <h2 id="senate-totals-h" className="section-h">Quezon City lines by office — {ver.label}</h2>
        <table className="amounts">
          <caption>Quezon City lines by office — NEP, House bill, Senate {ver.label.toLowerCase()} (compared, never added)</caption>
          <thead>
            <tr>
              <th scope="col">Office</th>
              <th scope="col">Lines</th>
              <th scope="col">Changed in Senate</th>
              <th scope="col">NEP</th>
              <th scope="col">House bill</th>
              <th scope="col">Senate</th>
            </tr>
          </thead>
          <tbody>
            {offices.map(([officeName, v]) => (
              <tr key={officeName}>
                <th scope="row">{officeLabel(officeName)}</th>
                <td className="num">{count(v.n)}</td>
                <td className="num">{count(v.changed)}</td>
                <td className="num r" title={phpFull(v.nep)}>{php(v.nep)}</td>
                <td className="num r" title={phpFull(v.house)}>{php(v.house)}</td>
                <td className="num r strong" title={phpFull(v.senate)}>{php(v.senate)}</td>
              </tr>
            ))}
            <tr className="amounts-total">
              <th scope="row">Quezon City scope, total</th>
              <td className="num">{count(totals.n)}</td>
              <td className="num">{count(totals.changed)}</td>
              <td className="num r" title={phpFull(totals.nep)}>{php(totals.nep)}</td>
              <td className="num r" title={phpFull(totals.house)}>{php(totals.house)}</td>
              <td className="num r strong" title={phpFull(totals.senate)}>{php(totals.senate)}</td>
            </tr>
          </tbody>
        </table>
        <p className="fine">
          Lines under the DPWH Central Office name Quezon City in their titles; the two district engineering offices carry
          the rest. Office totals are whole and never split between legislative districts.
        </p>
      </section>

      {topChanges.length > 0 && (
        <section className="section" aria-labelledby="senate-top-h">
          <h2 id="senate-top-h" className="section-h">Biggest Senate changes, {ver.label.toLowerCase()}</h2>
          <ul className="flags">
            {topChanges.map((r) => (
              <li key={`${r.dataset}:${r.id}`}>
                <ProjectLink row={r} /> — {SENATE_STATUS_LABELS[r.status] ?? r.status}: {phpDelta(r.change_php)} vs the House
                bill (Senate {php(r.senate_php)})
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="section" aria-labelledby="senate-list-h">
        <div className="list-head">
          <h2 id="senate-list-h" className="section-h">
            Every Quezon City line ({count(filtered.length)})
          </h2>
          <button
            type="button"
            className="button button-quiet"
            onClick={() => downloadText(`quezon-city-senate-${version}.csv`, senateCsv(filtered))}
          >
            Download CSV{filtered.length !== rows.length ? ` (${count(filtered.length)})` : ''}
          </button>
        </div>

        <div className="toolbar">
          <label className="field field-grow">
            <span className="label">Search</span>
            <input type="search" value={draftQ} placeholder="Road, barangay, school…" onChange={(e) => setDraftQ(e.target.value)} />
          </label>
          <label className="field">
            <span className="label">Office</span>
            <select value={office} onChange={(e) => setParam('office', e.target.value)}>
              <option value="">Any office</option>
              {offices.map(([o]) => (
                <option key={o} value={o}>{o === NONE_OFFICE ? officeLabel(o) : shortOffice(o)}</option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="label">Status</span>
            <select value={status} onChange={(e) => setParam('status', e.target.value)}>
              <option value="">Any status</option>
              {statuses.map((s) => (
                <option key={s} value={s}>{SENATE_STATUS_LABELS[s] ?? s}</option>
              ))}
            </select>
          </label>
          {(q || office || status) && (
            <button type="button" className="button button-quiet" onClick={clearFilters}>
              Clear filters
            </button>
          )}
        </div>

        {filtered.length > 0 ? (
          <table className="amounts">
            <caption>Quezon City lines in the Senate {ver.label.toLowerCase()}: NEP, House bill and Senate amounts, with the source page</caption>
            <thead>
              <tr>
                <th scope="col">Project</th>
                <th scope="col">Status</th>
                <th scope="col">NEP</th>
                <th scope="col">House bill</th>
                <th scope="col">Senate</th>
                <th scope="col">Change vs House</th>
                <th scope="col">Source</th>
              </tr>
            </thead>
            <tbody>
              {filtered.slice(0, shown).map((r) => (
                <tr key={`${r.dataset}:${r.id}`}>
                  <th scope="row">
                    <ProjectLink row={r} />
                    <span className="project-meta">
                      <span className="label">{r.dataset.toUpperCase()}</span>
                      {r.office && <span>{shortOffice(r.office)}</span>}
                      {r.renamed && <span>renamed</span>}
                      {r.listed === false && <span>not printed in annex</span>}
                    </span>
                  </th>
                  <td>{SENATE_STATUS_LABELS[r.status] ?? r.status}</td>
                  <td className="num r" title={phpFull(r.nep_php)}>{php(r.nep_php)}</td>
                  <td className="num r" title={phpFull(r.house_php)}>{php(r.house_php)}</td>
                  <td className="num r strong" title={phpFull(r.senate_php)}>{r.senate_php === 0 ? '₱0' : php(r.senate_php)}</td>
                  <td className="num r" title={phpFull(r.change_php)}>{phpDelta(r.change_php)}</td>
                  <td>
                    {senatePdfUrl(r.dataset, r.senate_page, version) ? (
                      <External href={senatePdfUrl(r.dataset, r.senate_page, version)!}>
                        {r.senate_page ? `Senate p. ${r.senate_page}` : 'Senate annex'}
                      </External>
                    ) : (
                      '—'
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="state">No line matches. Try fewer words or clear the filters.</p>
        )}

        {filtered.length > shown && (
          <div className="more">
            <span className="muted">Showing {count(shown)} of {count(filtered.length)}</span>
            <button type="button" className="button" onClick={() => setShown((n) => n + PAGE)}>
              Show {count(Math.min(PAGE, filtered.length - shown))} more
            </button>
            <button type="button" className="button button-quiet" onClick={() => setShown(filtered.length)}>
              Show all
            </button>
          </div>
        )}
      </section>

      <section className="section" aria-labelledby="senate-src-h">
        <h2 id="senate-src-h" className="section-h">Sources and method</h2>
        <p className="section-lede">
          The Budget API has no Senate endpoints (checked against its OpenAPI spec), so this page uses BetterGov's Senate
          parquet files on the budget-assets host, filtered to the Quezon City scope at build time. Snapshot checked{' '}
          {senateSnapshotDate()}. {SENATE.note}
        </p>
        <ul className="docs">
          {sourceUrls.map(([key, url]) => (
            <li key={key}>
              <External href={url}>{key.replace(':', ' — ')} project rows (parquet)</External>
            </li>
          ))}
          <li>
            <External href={manifestUrl}>Senate {ver.label.toLowerCase()} manifest and documents</External>
          </li>
          <li>
            <Link to="/methodology">How the NEP and House bill figures are paired on this portal</Link>
          </li>
        </ul>
      </section>
    </main>
  );
}

function ProjectLink({ row }: { row: SenateRow }) {
  const target = senateProjectTarget(row);
  const title = row.title || row.hb_title || row.id;
  if (!target) return <span className="project-title">{title}</span>;
  return (
    <Link to={`/projects/${target.dataset}/${encodeURIComponent(target.id)}`} className="project-title">
      {title}
    </Link>
  );
}
