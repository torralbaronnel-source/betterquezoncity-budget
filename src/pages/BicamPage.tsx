/**
 * /bicam — the FY2027 bicameral conference, in public.
 *
 * Two transparency sources side by side, both live:
 * - INQUIRER.net's official livestream of Day 1 (Dec 12, 2026, PICC) —
 *   embedded playback stays on YouTube (youtube-nocookie), with Day 2
 *   linked. The bicam was historically closed-door; since 2026 it is
 *   livestreamed and civil-society observers are admitted.
 * - BetterGov's Live Bicam tracker (budget.bettergov.ph/bicam/2027),
 *   synced here through its API: national totals as they stand, lines the
 *   conference has actually approved (decided), the newest decisions feed,
 *   and — specifically for this portal — decided lines naming Quezon City
 *   (DPWH district engineering offices 1 & 2, plus DOH/DA lines), linked
 *   to this portal's project pages where the ids match.
 *
 * Amounts are in-progress: a line carries its starting (House bill) amount
 * until the conference decides it, and anything may still change until the
 * conference report is signed and both chambers ratify it.
 *
 * Data sections use useSuspenseQuery (the PortalProvider/Project pattern):
 * the route loader warms the same queries during SSR, server and client
 * suspend identically, and hydration matches. Each section has its own
 * error boundary so one failed feed never takes down the livestream.
 */
import { Component, Suspense, type ReactNode } from "react";
import { useSuspenseQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";

import { PageHead } from "../components/Chrome";
import { External } from "../components/Bits";
import {
  bicamChangesQueryOptions,
  bicamQcDecidedQueryOptions,
  bicamSummaryQueryOptions,
  type BicamRow,
} from "../lib/bicam";
import { count, php, phpDelta, phpFull } from "../lib/format";
import type { DatasetKey } from "../config";

/** INQUIRER.net official channel recordings (verified via YouTube oEmbed). */
const INQUIRER_DAY1 = "d3ExBzY5msE"; // LIVE: Bicameral Conference Committee Meeting | December 12, 2026
const INQUIRER_DAY2 = "emo3WftPiD0"; // LIVE: Bicameral Conference Committee hearing (Day 2) | December 13, 2026
const BETTERGOV_BICAM = "https://budget.bettergov.ph/bicam/2027";

const QC_DEPT_LABELS: Record<string, string> = {
  "department-of-public-works-and-highways": "DPWH",
  "department-of-health": "Department of Health",
  "department-of-agriculture": "Department of Agriculture",
};

function manilaDateTime(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? "—"
    : new Intl.DateTimeFormat("en-PH", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Manila" }).format(d);
}

function cleanWhat(what: string): string {
  return what.replace(/\s*\?\?\?\s*/g, " › ").replace(/\s+/g, " ").trim();
}

function Loading({ what }: { what: string }) {
  return (
    <div className="state" role="status">
      <span className="spinner" aria-hidden="true" /> Loading {what} from the BetterGov bicam tracker…
    </div>
  );
}

class SectionBoundary extends Component<{ label: string; children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="state" role="alert">
        <p>
          {this.props.label} could not be loaded right now. The livestream above and the{" "}
          <External href={BETTERGOV_BICAM}>national tracker</External> remain available.
        </p>
        <button type="button" className="button" onClick={() => window.location.reload()}>
          Try again
        </button>
      </div>
    );
  }
}

function qcRowTitle(r: BicamRow): string {
  if (r.title) return r.title;
  const heads = r.headings ?? [];
  const tail = heads.slice(-2).join(" › ");
  return r.expense_class ? `${tail} (${r.expense_class})` : tail || r.id;
}

/** Portal project link when a bicam project id is an HGAB id (dpwh:house-reading:N). */
function portalProject(r: BicamRow): { dataset: DatasetKey; id: string } | null {
  if (r.kind !== "project") return null;
  const idx = r.id.indexOf(":");
  if (idx <= 0) return null;
  const dataset = r.id.slice(0, idx);
  if (!["dpwh", "fmr", "hfep", "nia"].includes(dataset)) return null;
  return { dataset: dataset as DatasetKey, id: r.id.slice(idx + 1) };
}

function StatusSection() {
  const { data } = useSuspenseQuery(bicamSummaryQueryOptions());
  const { summary, notice } = data;
  const totals = summary.totals;
  const ceiling = totals.ceiling;
  const overCeiling = -ceiling.under_ceiling_php;
  const decidedDepts = summary.departments.filter((d) => d.decided > 0);
  return (
    <>
      <section className="section" aria-labelledby="bicam-status-h">
        <h2 id="bicam-status-h" className="section-h">
          Where the bill stands, as of the latest approved decisions
        </h2>
        <dl className="stats">
          <div>
            <dt className="label">Bicam total (programmed, as it stands)</dt>
            <dd className="stat num" title={phpFull(totals.programmed.bicam_php)}>
              {php(totals.programmed.bicam_php)}
            </dd>
            <dd className="stat-sub">Decided lines at their decisions; the rest at House bill amounts</dd>
          </div>
          <div>
            <dt className="label">{ceiling.status === "over" ? "Over the NEP ceiling" : "Under the NEP ceiling"}</dt>
            <dd className="stat num stat-accent" title={phpFull(Math.abs(overCeiling))}>
              {php(Math.abs(overCeiling))}
            </dd>
            <dd className="stat-sub">
              NEP programmed {php(ceiling.nep_programmed_php)} — Congress cannot appropriate more
            </dd>
          </div>
          <div>
            <dt className="label">Lines decided</dt>
            <dd className="stat num">{count(summary.decided.lines)}</dd>
            <dd className="stat-sub">approved and posted by BetterGov’s encoders</dd>
          </div>
          <div>
            <dt className="label">Last decision posted</dt>
            <dd className="stat-sub" style={{ fontSize: 17, lineHeight: 1.35 }}>
              {manilaDateTime(summary.decided.last_decision_at)}
            </dd>
            <dd className="stat-sub">Manila time; this page refreshes every 5 minutes</dd>
          </div>
        </dl>
        <p className="fine">
          Versions compared, never added: NEP {php(totals.programmed.nep_php)} · House bill{" "}
          {php(totals.programmed.house_php)} · Senate (third reading) {php(totals.programmed.senate_php)} ·
          Bicam as it stands {php(totals.programmed.bicam_php)}. Undecided lines carry their House bill
          amount (grey in the national tracker) until the conference settles them.
        </p>
        {notice && (
          <aside className="disclaimers" aria-label="Bicam tracker notice">
            <p>{notice}</p>
          </aside>
        )}
      </section>

      <section className="section" aria-labelledby="bicam-depts-h">
        <h2 id="bicam-depts-h" className="section-h">
          Departments with approved bicam decisions
        </h2>
        <div>
          <table className="amounts">
            <caption>
              National departments by approved (decided) bicam lines — the bicam standing total against the
              House bill and Senate versions
            </caption>
            <thead>
              <tr>
                <th scope="col">Department</th>
                <th scope="col" className="r">Decided lines</th>
                <th scope="col" className="r">Bicam vs House bill</th>
                <th scope="col" className="r">Bicam vs Senate</th>
              </tr>
            </thead>
            <tbody>
              {[...decidedDepts]
                .sort((a, b) => b.decided - a.decided)
                .map((d) => (
                  <tr key={d.id}>
                    <th scope="row">
                      <External href={d.url}>{d.name}</External>
                    </th>
                    <td className="num r">{count(d.decided)}</td>
                    <td className="num r">{phpDelta(d.bicam_minus_house_php)}</td>
                    <td className="num r">{phpDelta(d.bicam_minus_senate_php)}</td>
                  </tr>
                ))}
            </tbody>
          </table>
          <p className="fine">
            Departments not listed have no approved bicam lines yet — including DPWH, Agriculture, Health,
            and Education, the contentious budgets deferred from Day 1. Full line-by-line detail is in{" "}
            <External href={BETTERGOV_BICAM}>BetterGov’s Live Bicam tracker</External>.
          </p>
        </div>
      </section>
    </>
  );
}

function QcSection() {
  const { data } = useSuspenseQuery(bicamQcDecidedQueryOptions());
  const qcRows = data.rows;
  return (
    <section className="section" aria-labelledby="bicam-qc-h">
      <h2 id="bicam-qc-h" className="section-h">
        Quezon City lines the bicam has approved so far
      </h2>
      <p className="section-lede">
        Decided lines naming Quezon City in the DPWH, Health, and Agriculture departments, synced live from
        BetterGov’s approved decisions. Project rows link to this portal’s project pages.
      </p>
      {qcRows.length === 0 ? (
        <p className="state">
          Wala pang Quezon City line na decided sa bicam. On Day 1 (Dec 12) the panel adopted the budgets of
          smaller agencies and deferred the contentious ones — Agriculture, DPWH, Health, and Education — to
          Day 2. As each QC line is approved and posted by BetterGov, it appears here automatically.
        </p>
      ) : (
        <div>
          <table className="amounts">
            <caption>
              Quezon City lines approved by the bicameral conference so far — bicam amount against the NEP,
              House bill, and Senate versions (compared, never added)
            </caption>
            <thead>
              <tr>
                <th scope="col">Line / project</th>
                <th scope="col">Office</th>
                <th scope="col" className="r">NEP</th>
                <th scope="col" className="r">House bill</th>
                <th scope="col" className="r">Senate</th>
                <th scope="col" className="r">Bicam (approved)</th>
              </tr>
            </thead>
            <tbody>
              {qcRows.map((r) => {
                const proj = portalProject(r);
                return (
                  <tr key={`${r.departmentId}:${r.id}`}>
                    <th scope="row">
                      {proj ? (
                        <Link to="/projects/$dataset/$id" params={proj}>
                          {qcRowTitle(r)}
                        </Link>
                      ) : (
                        qcRowTitle(r)
                      )}
                      <span className="label"> {QC_DEPT_LABELS[r.departmentId] ?? r.departmentId}</span>
                    </th>
                    <td>{r.office ?? r.headings?.[r.headings.length - 1] ?? "—"}</td>
                    <td className="num r" title={phpFull(r.nep_php)}>{php(r.nep_php)}</td>
                    <td className="num r" title={phpFull(r.house_php)}>{php(r.house_php)}</td>
                    <td className="num r" title={phpFull(r.senate_php)}>{php(r.senate_php)}</td>
                    <td className="num r strong" title={phpFull(r.bicam_php)}>{php(r.bicam_php)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function ChangesSection() {
  const { data: changes } = useSuspenseQuery(bicamChangesQueryOptions());
  return (
    <section className="section" aria-labelledby="bicam-changes-h">
      <h2 id="bicam-changes-h" className="section-h">
        Latest approved decisions
      </h2>
      <ul className="flags">
        {changes.slice(0, 30).map((c) => (
          <li key={c.seq} className="small">
            <span className="muted">{manilaDateTime(c.at)}</span> — <strong>{c.department}</strong>:{" "}
            {cleanWhat(c.what)} —{" "}
            <span className="num strong" title={phpFull(c.bicam_php)}>
              {php(c.bicam_php)} bicam
            </span>{" "}
            <External href={c.url}>BetterGov</External>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function BicamPage() {
  return (
    <main className="page main">
      <PageHead
        eyebrow={
          <>
            FY 2027<span className="sep">·</span>Bicameral Conference<span className="sep">·</span>Live
            transparency
          </>
        }
        title="Bicam transparency: what Congress approved, line by line"
      >
        <p>
          The House and Senate are reconciling their versions of the P7.2-trillion FY2027 budget in the
          bicameral conference — negotiated in the open for only the second year. Watch the proceedings, then
          check every approved change as BetterGov’s encoders post it, including each Quezon City line the
          conference has actually decided. Nothing here is final until the conference report is signed and
          both chambers ratify it.
        </p>
      </PageHead>

      <section className="section" aria-labelledby="bicam-live-h">
        <h2 id="bicam-live-h" className="section-h">
          Watch: bicam livestream (INQUIRER.net)
        </h2>
        <p className="section-lede">
          Day 1 — Saturday, December 12, 2026, at the Philippine International Convention Center, Pasay.
          For the first time, civil-society budget watchdogs were admitted as observers. Playback is hosted
          by INQUIRER.net on YouTube; this portal embeds it for transparency and does not host the recording.
        </p>
        <iframe
          className="hearing-video"
          src={`https://www.youtube-nocookie.com/embed/${INQUIRER_DAY1}?rel=0`}
          title="INQUIRER.net livestream: Bicameral Conference Committee Meeting, December 12, 2026 (Day 1)"
          loading="lazy"
          allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
        <p className="more">
          <External href={`https://www.youtube.com/watch?v=${INQUIRER_DAY1}`}>
            Day 1 (Dec 12) on YouTube
          </External>{" "}
          <span className="sep">·</span>{" "}
          <External href={`https://www.youtube.com/watch?v=${INQUIRER_DAY2}`}>
            Day 2 (Dec 13) on YouTube
          </External>{" "}
          <span className="sep">·</span>{" "}
          <External href={BETTERGOV_BICAM}>BetterGov Live Bicam tracker</External>
        </p>
      </section>

      <SectionBoundary label="The bicam totals">
        <Suspense fallback={<Loading what="the bicam totals" />}>
          <StatusSection />
        </Suspense>
      </SectionBoundary>

      <SectionBoundary label="Quezon City bicam decisions">
        <Suspense fallback={<Loading what="Quezon City bicam decisions" />}>
          <QcSection />
        </Suspense>
      </SectionBoundary>

      <SectionBoundary label="The latest decisions">
        <Suspense fallback={<Loading what="the latest decisions" />}>
          <ChangesSection />
        </Suspense>
      </SectionBoundary>

      <p className="fine">
        Sources: BetterGov Live Bicam tracker &amp; API (budget.bettergov.ph/bicam/2027 — encoders post each
        decision as the conference approves it; only approved decisions are public); INQUIRER.net livestream
        recordings of the bicameral conference committee, Dec 12–13, 2026 (PICC). This Quezon City portal
        mirrors the tracker’s approved decisions for QC-named lines; amounts here may still change until the
        conference report is signed and both chambers ratify it, and until enactment.
      </p>
    </main>
  );
}
