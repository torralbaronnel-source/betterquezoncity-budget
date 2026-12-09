import { useMemo, useState } from 'react';
import { Link, useParams } from '@tanstack/react-router';
import type { DistrictCard } from '../api/types';
import { Await, External } from '../components/Bits';
import { PageHead } from '../components/Chrome';
import { usePortal } from '../lib/portal-context';
import {
  composeLetterText,
  letterDownloadName,
  letterSlug,
  type LetterInput,
  type LetterRowIn,
} from '../lib/letter';

function toRow(r: {
  title: string;
  nep_php: number | null;
  house_php: number | null;
  delta_php: number | null;
  nep_page: number | null;
  hgab3_page: number | null;
  held: boolean;
}): LetterRowIn {
  return {
    title: r.title,
    nepPhp: r.nep_php,
    housePhp: r.house_php,
    deltaPhp: r.delta_php,
    nepPage: r.nep_page,
    housePage: r.hgab3_page,
    held: r.held,
  };
}

export default function LetterDetail() {
  const { slug = '' } = useParams({ strict: false });
  const { districts, scope, config } = usePortal();
  const [copied, setCopied] = useState(false);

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
              {(s) => <LetterBody card={card} cards={cards} s={s} slug={slug} copied={copied} setCopied={setCopied} portalUrl={config.siteUrl ?? ''} />}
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
  s,
  slug,
  copied,
  setCopied,
  portalUrl,
}: {
  card: DistrictCard;
  cards: DistrictCard[];
  s: { projects: import('../lib/scope').ScopedProject[]; queries: import('../lib/scope').QueryReport[] };
  slug: string;
  copied: boolean;
  setCopied: (v: boolean) => void;
  portalUrl: string;
}) {
  const text = useMemo(() => {
    const cardById = new Map(cards.map((c) => [c.id, c]));
    const queryByOffice = new Map<string, string>();
    for (const q of s.queries) for (const o of q.officeLens?.offices ?? []) queryByOffice.set(o.id, q.label);
    const printedNames = card.offices.map(
      (o) =>
        queryByOffice.get(o.id) ??
        o.years?.find((y) => y.fy === 2027 && y.stage === 'hgab3' && y.matched_label)?.matched_label ??
        o.name,
    );

    const officeProjects = s.projects.filter((p) => p.office != null && printedNames.includes(p.office));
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

    const coServed = new Map<string, string>();
    for (const o of card.offices) for (const d of o.co_served_districts) coServed.set(d.id, d.label);
    const recipients: LetterInput['recipients'] = [
      { name: card.representative?.name ?? null, districtLabel: card.label, own: true },
      ...[...coServed.entries()]
        .filter(([id]) => id !== card.id)
        .map(([id, label]) => ({
          name: cardById.get(id)?.representative?.name ?? null,
          districtLabel: label,
          own: false,
        })),
    ];

    return composeLetterText({
      districtLabel: card.label,
      officeNames: printedNames,
      tier: card.attribution.code === 'A' || card.attribution.code === 'B' ? card.attribution.code : null,
      recipients,
      figures,
      inserted,
      adjusted,
      dropped,
      portalUrl: portalUrl || 'https://quezon-city-budget.lovable.app',
    });
  }, [card, cards, s, portalUrl]);

  const download = () => {
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = letterDownloadName(slug);
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <PageHead
        eyebrow={<>FY 2027<span className="sep">·</span>Write to your representative</>}
        title={`Letter to the representative of ${card.label}`}
      >
        <p>
          Download the letter as text, fill in your name and address, sign with your barangay
          mates on the signature sheet, and send it to the House address printed in the letter.
          Figures are the office&apos;s as published — shared totals are never split, and a
          project with no NEP match is a candidate to explain, not proof of wrongdoing.
        </p>
      </PageHead>
      <p>
        <button type="button" className="button button-primary" onClick={download}>
          Download letter (.txt)
        </button>{' '}
        <button
          type="button"
          className="button"
          onClick={() => {
            void navigator.clipboard
              .writeText(text)
              .then(() => setCopied(true))
              .catch(() => setCopied(false));
          }}
        >
          {copied ? 'Copied' : 'Copy text'}
        </button>{' '}
        <span className="muted">
          Print from your browser (Ctrl/Cmd+P) to save as PDF and sign.
        </span>
      </p>
      <pre className="letter-text">{text}</pre>
      <p className="fine">
        Source: NEP FY2027 and House Bill 10858 via the BetterGov.ph Budget API. This portal
        prepared the letter text; sending it is yours to do. Official complaints and requests
        for records also go through the House, the DPWH, and the Freedom of Information portal.
      </p>
      <p>
        <External href={card.url}>This district on budget.bettergov.ph</External>
      </p>
    </>
  );
}
