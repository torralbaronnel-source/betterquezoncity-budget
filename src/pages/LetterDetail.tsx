import { useEffect, useMemo, useState } from 'react';
import { downloadText } from '../lib/csv';
import { Link, useParams } from '@tanstack/react-router';
import type { DistrictCard } from '../api/types';
import { Await, External } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { phpFull } from '../lib/format';
import { usePortal } from '../lib/portal-context';
import {
  composeLetter,
  letterDownloadName,
  letterHtml,
  letterSlug,
  letterText,
  type LetterInput,
  type LetterRowIn,
} from '../lib/letter';
import type { QueryReport, ScopedProject } from '../lib/scope';

function toRow(r: ScopedProject): LetterRowIn {
  return {
    title: r.title,
    nepPhp: r.nep_php,
    housePhp: r.house_php,
    deltaPhp: r.delta_php,
    nepPage: r.nep_page,
    housePage: r.hgab3_page,
    held: r.held,
    dataset: r.dataset,
    id: r.id,
    nepPdf: r.pdf_url.nep ?? null,
    housePdf: r.pdf_url.hgab3 ?? r.pdf_url.hgab2 ?? null,
  };
}

export default function LetterDetail() {
  const { slug = '' } = useParams({ strict: false });
  const { districts, scope, config } = usePortal();

  return (
    <main className="page main">
      <p className="crumbs">
        <Link to="/letter">← All letters</Link>
      </p>
      <Await state={districts} what="districts">
        {(list) => {
          const cards = list.map((e) => e.data);
          const card = cards.find((c) => letterSlug(c.id) === slug) ?? null;
          if (!card) {
            return (
              <p className="state">
                No letter for “{slug}”. <Link to="/letter">Pick your district</Link>.
              </p>
            );
          }
          return (
            <Await state={scope} what="projects">
              {(s) => <LetterBody card={card} cards={cards} scope={s} slug={slug} portalUrl={config.siteUrl ?? ''} />}
            </Await>
          );
        }}
      </Await>
    </main>
  );
}

function LetterBody({
  card,
  cards,
  scope,
  slug,
  portalUrl,
}: {
  card: DistrictCard;
  cards: DistrictCard[];
  scope: { projects: ScopedProject[]; queries: QueryReport[] };
  slug: string;
  portalUrl: string;
}) {
  const [copied, setCopied] = useState(false);
  const [copyFailed, setCopyFailed] = useState(false);
  // Deployment origin for annex links, set after mount so SSR matches first
  // client render (no hydration mismatch in the paper preview).
  const [origin, setOrigin] = useState<string | undefined>(undefined);
  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  // A new district's letter starts with fresh copy feedback.
  useEffect(() => {
    setCopied(false);
    setCopyFailed(false);
  }, [slug]);

  const recipients: LetterInput['recipients'] = useMemo(() => {
    const cardById = new Map(cards.map((c) => [c.id, c]));
    const coServed = new Map<string, string>();
    for (const o of card.offices) for (const d of o.co_served_districts) coServed.set(d.id, d.label);
    return [
      { name: card.representative?.name ?? null, districtLabel: card.label, own: true },
      ...[...coServed.entries()]
        .filter(([id]) => id !== card.id)
        .map(([id, label]) => ({
          name: cardById.get(id)?.representative?.name ?? null,
          districtLabel: label,
          own: false,
        })),
    ];
  }, [card, cards]);

  const { text, html } = useMemo(() => {
    const queryByOffice = new Map<string, string>();
    for (const q of scope.queries) for (const o of q.officeLens?.offices ?? []) queryByOffice.set(o.id, q.label);
    const printedNames = card.offices.map(
      (o) =>
        queryByOffice.get(o.id) ??
        o.years?.find((y) => y.fy === 2027 && y.stage === 'hgab3' && y.matched_label)?.matched_label ??
        o.name,
    );
    const officeProjects = scope.projects.filter(
      (p) => p.office != null && printedNames.includes(p.office),
    );
    const inserted = officeProjects
      .filter((p) => p.bridge_group === 'house_only')
      .sort((a, b) => (b.house_php ?? 0) - (a.house_php ?? 0))
      .map(toRow);
    const adjusted = officeProjects
      .filter((p) => p.bridge_group === 'increased' || p.bridge_group === 'decreased')
      .sort((a, b) => Math.abs(b.delta_php ?? 0) - Math.abs(a.delta_php ?? 0))
      .map(toRow);
    const dropped = officeProjects
      .filter((p) => p.bridge_group === 'nep_only')
      .sort((a, b) => (b.nep_php ?? 0) - (a.nep_php ?? 0))
      .map(toRow);

    const fy = card.offices.map((o) => o.fy2027).filter(Boolean);
    const figures =
      card.offices.length === 0 || fy.length === 0
        ? null
        : {
            nepPhp: fy.reduce((sum, x) => sum + (x!.nep_php ?? 0), 0),
            nepRows: fy.reduce((sum, x) => sum + x!.nep_records, 0),
            housePhp: fy.reduce((sum, x) => sum + (x!.hgab3_php ?? 0), 0),
            houseRows: fy.reduce((sum, x) => sum + x!.hgab3_records, 0),
            insertedRows: fy.reduce((sum, x) => sum + x!.bridge.groups.house_only.rows, 0),
            insertedPhp: fy.reduce((sum, x) => sum + x!.bridge.groups.house_only.php, 0),
            unconfirmedRows: fy.reduce((sum, x) => sum + (x!.annotations?.unconfirmed_rows ?? 0), 0),
            unconfirmedPhp: fy.reduce((sum, x) => sum + (x!.annotations?.unconfirmed_php ?? 0), 0),
            increasedRows: fy.reduce((sum, x) => sum + x!.bridge.groups.increased.rows, 0),
            increasedPhp: fy.reduce((sum, x) => sum + x!.bridge.groups.increased.php, 0),
            decreasedRows: fy.reduce((sum, x) => sum + x!.bridge.groups.decreased.rows, 0),
            decreasedPhp: fy.reduce((sum, x) => sum + x!.bridge.groups.decreased.php, 0),
            droppedRows: fy.reduce((sum, x) => sum + x!.bridge.groups.nep_only.rows, 0),
            droppedPhp: fy.reduce((sum, x) => sum + x!.bridge.groups.nep_only.php, 0),
          };

    const input: LetterInput = {
      districtLabel: card.label,
      officeNames: printedNames,
      tier: card.attribution.code === 'A' || card.attribution.code === 'B' ? card.attribution.code : null,
      recipients,
      figures,
      inserted,
      adjusted,
      dropped,
      portalUrl: portalUrl || 'https://quezon-city-budget.lovable.app',
      // Annex project links must land on this deployment, not the apex
      // domain printed in the letter notes (which forwards /letter only).
      // Origin is set after mount (see below) so SSR and first client render
      // agree — reading window.location during render breaks hydration.
      projectBaseUrl: origin,
      slug,
    };
    const doc = composeLetter(input);
    return { text: letterText(doc), html: letterHtml(doc), figures, officeNames: printedNames };
  }, [card, cards, scope, portalUrl, recipients, slug, origin]);

  const download = () => {
    downloadText(letterDownloadName(slug), text, 'text/plain;charset=utf-8');
  };

  const n = recipients.length;

  return (
    <>
      <PageHead
        eyebrow={
          <>
            FY2027<span className="sep">·</span>House Bill 10858<span className="sep">·</span>
            <Link to="/letter">Magsulat ng letter</Link>
            <span className="sep">·</span>
            {card.label}
          </>
        }
        title={`${card.label}: letter para sa ${n} representative${n === 1 ? '' : 's'}`}
      >
        <p>
          Letter para sa {n} representative{n === 1 ? '' : 's'} ng districts na pinaglilingkuran ng{' '}
          {card.offices.map((o) => o.name).join(' and ')}, tungkol sa projects na nakalista sa House bill
          para sa opisina na iyon. I-download ito, punan ang
          mga bahagi sa [square brackets], lagdaan kasama ang mga kabarangay mo sa signature sheet, at
          ipadala sa House address na nakasulat sa letter.
        </p>
      </PageHead>

      <div className="lt-layout">
        <aside className="lt-side">
          <div className="lt-box">
            <h2>I-download</h2>
            <div className="lt-btns">
              <button type="button" className="lt-btn is-primary" onClick={() => window.print()}>
                PDF<span>para i-print at lagdaan</span>
              </button>
              <button type="button" className="lt-btn" onClick={download}>
                Text<span>para i-edit</span>
              </button>
            </div>
            <p>
              Magbubukas ang text file sa Word, Google Docs, o anumang editor. Ang print ay nagse-save
              bilang PDF mula sa browser dialog mo.
            </p>
            <p>
              <button
                type="button"
                className="button button-quiet"
                onClick={async () => {
                  try {
                    if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
                    await navigator.clipboard.writeText(text);
                    setCopied(true);
                    setCopyFailed(false);
                  } catch {
                    setCopied(false);
                    setCopyFailed(true);
                  }
                }}
              >
                {copied ? 'Na-copy na' : 'I-copy ang text'}
              </button>
              <span aria-live="polite">
                {copyFailed && <span className="muted small">Hindi na-copy — gamitin na lang ang Text download.</span>}
              </span>
            </p>
          </div>

          <div className="lt-box">
            <h2>Mga pagtatanggap (recipients)</h2>
            <ul className="lt-recipients">
              {recipients.map((r) => (
                <li key={r.districtLabel}>
                  <strong>
                    {r.name ?? 'Walang nakalistang pangalan'}
                    {r.own && <span className="lt-own">district mo ito</span>}
                  </strong>
                  <span>{r.districtLabel}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="lt-box">
            <h2>Paano ipadala</h2>
            <ol className="lt-steps">
              <li>Punan bawat bahagi sa [square brackets]: pangalan mo, address, contact details, at petsa.</li>
              <li>I-print ito, o i-edit muna ang text file. Lagdaan sa ibabaw ng nakaprint mong pangalan.</li>
              <li>Papirmahin ang mga kapitbahay mo sa signature sheet (20 lines) at ikabit ito.</li>
              <li>Ipadala ang nilagdaang letter at annexes sa House address sa letter — sa pamamagitan ng mail, courier, o hand delivery sa opisina ng representative. Magtabi ng kopya.</li>
              <li>Ibahagi ang sagot sa community mo at i-post ito kung saan mababasa ng iba.</li>
            </ol>
          </div>
        </aside>

        <div className="lt-paper" dangerouslySetInnerHTML={{ __html: html }} />
      </div>

      <p className="fine lt-source-note">
        Source: NEP FY2027 at House Bill 10858 sa pamamagitan ng BetterGov.ph Budget API. Inihanda
        ng Better Quezon City budget portal; ikaw ang magpapadala ng letter. Ang opisyal na reklamo
        at records requests ay sa House, DPWH, at Freedom of Information portal din.{' '}
        <External href="https://betterquezoncity.org/government">Ang district na ito sa Better Quezon City</External>
      </p>
    </>
  );
}
