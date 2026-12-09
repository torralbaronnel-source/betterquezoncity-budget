import { phpFull } from './format';

/**
 * "Write to your representative" for Quezon City districts: one formal letter
 * per legislative district, generated from this portal's scope data (the
 * same API data behind budget.bettergov.ph). Composition and wording follow
 * the main site's letter (budget.bettergov.ph/hgab/2027/letter) so every
 * portal's letter reads the same; the credit line adds Better Quezon City
 * without removing the People's Budget Coalition and BetterGov.ph credit.
 *
 * A letter goes to the district's seat holder. When the DPWH office that
 * serves the district also serves other legislative districts (shared
 * office), it goes to every one of those districts' representatives, because
 * the office's figures are shared and never split. It asks them to explain
 * their programs for the district, to give the documents behind the projects
 * the House bill lists for the office but the NEP does not, and to account
 * for the changes. The annexes list those projects as published, with the
 * page of each. The documents do not say who asked for a project, so the
 * letter asks.
 */

export function letterSlug(districtId: string): string {
  return districtId
    .replace(/^leg:/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export const LETTER_CREDIT = 'People’s Budget Coalition and BetterGov.ph · Better Quezon City';

const HOUSE_ADDRESS = [
  'House of Representatives',
  'Batasang Pambansa Complex',
  'Constitution Hills, Quezon City 1126',
];

const COPY_FURNISHED = [
  'The Speaker of the House of Representatives',
  'The Majority Leader, House of Representatives',
  'The Chairperson, Committee on Appropriations, House of Representatives',
];

const SIGNATURE_ROWS = 20;

export interface LetterRowIn {
  title: string;
  nepPhp: number | null;
  housePhp: number | null;
  deltaPhp: number | null;
  nepPage: number | null;
  housePage: number | null;
  held: boolean;
  dataset: string;
  id: string;
  nepPdf: string | null;
  housePdf: string | null;
}

export interface LetterFigures {
  nepPhp: number | null;
  nepRows: number;
  housePhp: number | null;
  houseRows: number;
  insertedRows: number;
  insertedPhp: number;
  unconfirmedRows: number;
  unconfirmedPhp: number;
  increasedRows: number;
  increasedPhp: number;
  decreasedRows: number;
  decreasedPhp: number;
  droppedRows: number;
  droppedPhp: number;
}

export interface LetterRecipientIn {
  name: string | null;
  districtLabel: string;
  own: boolean;
}

export interface LetterInput {
  districtLabel: string;
  officeNames: string[];
  tier: 'A' | 'B' | null;
  recipients: LetterRecipientIn[];
  figures: LetterFigures | null;
  inserted: LetterRowIn[];
  adjusted: LetterRowIn[];
  dropped: LetterRowIn[];
  portalUrl: string;
  /** Base for annex project links (this deployment's origin); defaults to portalUrl. */
  projectBaseUrl?: string;
  slug: string;
}

/** "Atayde, Juan Carlos \"Arjo\" C." -> "Juan Carlos “Arjo” C. Atayde". */
export function formalName(name: string): { full: string; surname: string } {
  const clean = name.trim();
  const m = /^([^,]+),\s*(.+)$/.exec(clean);
  if (!m) return { full: clean, surname: clean.split(/\s+/).pop() ?? clean };
  const surname = m[1].trim();
  const [first = '', ...post] = m[2].split(',').map((s) => s.trim()).filter(Boolean);
  let given = first;
  let tail = '';
  const suffix = /\s+(Jr\.?|Sr\.?|II|III|IV|V)(?=\s|$)/.exec(given);
  if (suffix) {
    tail = ` ${suffix[1]}`;
    given = given.replace(suffix[0], '');
  }
  given = given.replace(/^(?:Atty|Dr|Engr|Hon)\.\s+/, '');
  const full = `${given} ${surname}${tail}${post.length ? `, ${post.join(', ')}` : ''}`
    .replace(/"([^"]+)"/g, '“$1”')
    .replace(/\s+/g, ' ')
    .trim();
  return { full, surname };
}

function joinAnd(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

function letterOfficeText(offices: readonly string[]): string {
  return offices.length ? `DPWH ${joinAnd(offices)}` : '';
}

const peso = (v: number | null) => (v == null ? '—' : phpFull(v));
const signedPeso = (v: number) => (v > 0 ? `+${phpFull(v)}` : phpFull(v));
const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const Count = (n: number, one: string, many = `${one}s`) => (n === 1 ? `One ${one}` : count(n, one, many));

export interface LetterPart {
  text: string;
  href?: string | undefined;
  flag?: boolean;
}

export type LetterBlock =
  | { kind: 'letterhead'; title: string; lines: string[] }
  | { kind: 'recipients'; items: string[][] }
  | { kind: 'subject'; text: string }
  | { kind: 'salutation'; text: string }
  | { kind: 'heading'; text: string }
  | { kind: 'paragraph'; text: string }
  | { kind: 'bullets'; items: string[] }
  | { kind: 'requests'; items: Array<{ text: string; sub?: string[] }> }
  | { kind: 'closing'; lines: string[] }
  | { kind: 'enclosures'; items: string[] }
  | { kind: 'copies'; items: string[] }
  | { kind: 'signatures'; title: string; intro: string; columns: string[]; rows: number }
  | {
      kind: 'annex';
      id: 'A' | 'B' | 'C';
      title: string;
      intro: string;
      columns: Array<{ label: string; num?: boolean; pages?: boolean }>;
      rows: LetterPart[][][];
      total: string;
    }
  | { kind: 'notes'; title: string; items: string[] };

export interface LetterDoc {
  title: string;
  footer: string;
  blocks: LetterBlock[];
}

function recipientLines(r: LetterRecipientIn): string[] {
  const lines: string[] = [];
  if (r.name) {
    lines.push(`HON. ${formalName(r.name).full.toLocaleUpperCase('en-US')}`);
  } else {
    lines.push('HON. [NAME OF THE REPRESENTATIVE]');
  }
  lines.push(`Representative, ${r.districtLabel}`, ...HOUSE_ADDRESS);
  return lines;
}

function salutation(recipients: readonly LetterRecipientIn[]): string {
  if (recipients.length > 1) return 'Dear Representatives:';
  const r = recipients[0];
  if (r?.name) return `Dear Representative ${formalName(r.name).surname}:`;
  return 'Dear Representative:';
}

function titleCell(r: LetterRowIn, portalUrl: string): LetterPart[] {
  const parts: LetterPart[] = [
    {
      text: r.title.replace(/\s+/g, ' ').trim(),
      href: `${portalUrl}/projects/${r.dataset}/${encodeURIComponent(r.id)}`,
    },
  ];
  if (r.held) parts.push({ text: 'match unconfirmed', flag: true });
  return parts;
}

function pagesCell(r: LetterRowIn): LetterPart[] {
  const out: LetterPart[] = [];
  if (r.nepPhp != null && r.nepPage != null) out.push({ text: `NEP p. ${r.nepPage}`, href: r.nepPdf ?? undefined });
  if (r.housePhp != null && r.housePage != null) out.push({ text: `HB p. ${r.housePage}`, href: r.housePdf ?? undefined });
  return out;
}

const DOCS = {
  nep: 'the 2027 NEP, Volume II-B (DPWH)',
  house: 'House Bill No. 10858, third reading, Volume I-C (DPWH)',
};

/** The letter for one district. Every figure comes from `input`. */
export function composeLetter(input: LetterInput): LetterDoc {
  const { districtLabel, officeNames, recipients, figures: f } = input;
  const many = recipients.length > 1;
  const plural = officeNames.length > 1;
  const office = letterOfficeText(officeNames);
  const others = recipients.filter((r) => !r.own).map((r) => r.districtLabel);
  const ins = input.inserted.length;
  const adj = input.adjusted.length;
  const drop = input.dropped.length;
  const any = ins + adj + drop > 0;
  const blocks: LetterBlock[] = [];

  blocks.push({
    kind: 'letterhead',
    title: `Constituents of ${districtLabel}`,
    lines: [`Prepared with the ${LETTER_CREDIT}`],
  });
  blocks.push({ kind: 'recipients', items: recipients.map(recipientLines) });
  blocks.push({
    kind: 'subject',
    text: `Subject: DPWH projects for ${districtLabel} in House Bill No. 10858, the 2027 budget: request for explanation, documents and accountability`,
  });
  blocks.push({ kind: 'salutation', text: salutation(recipients) });

  let opening = `We are residents and voters of ${districtLabel}.`;
  opening += others.length
    ? ` Our district is served by the ${office}, which also ${plural ? 'serve' : 'serves'} ${joinAnd(others)}.` +
      ` We write to our representative, and to the representatives of those districts, about the 2027 budget for the projects ${plural ? 'these offices carry' : 'this office carries'} out.`
    : ' We write to you as our representative about the 2027 budget for our district.';
  opening += ' We ask for an explanation, for documents, and for accountability.';
  blocks.push({ kind: 'paragraph', text: opening });

  blocks.push({ kind: 'heading', text: 'What the published documents show' });
  if (!f) {
    blocks.push({
      kind: 'paragraph',
      text:
        'The House of Representatives has approved House Bill No. 10858, the General Appropriations Bill for 2027, on third reading. ' +
        'Its list of DPWH projects names no DPWH district engineering office for our district, so the projects meant for our district cannot be told apart from the rest. ' +
        'No project list is attached for that reason. We ask you to tell us what they are.',
    });
  } else {
    blocks.push({
      kind: 'paragraph',
      text:
        'The House of Representatives has approved House Bill No. 10858, the General Appropriations Bill for 2027, on third reading. ' +
        'BetterGov.ph compared its list of DPWH projects with the NEP, the budget the President submitted to Congress. ' +
        `For the ${office}, which ${plural ? 'carry' : 'carries'} out DPWH projects in our district:`,
    });
    const bullets: string[] = [
      f.nepRows ? `The NEP lists ${count(f.nepRows, 'project')} worth ${peso(f.nepPhp)}.` : 'The NEP lists no projects for this office.',
      f.houseRows ? `The House bill lists ${count(f.houseRows, 'project')} worth ${peso(f.housePhp)}.` : 'The House bill lists no projects for this office.',
    ];
    if (ins) {
      bullets.push(
        `${Count(ins, 'project')} in the House bill, worth ${peso(f.insertedPhp)}, ${ins === 1 ? 'has' : 'have'} no match in the NEP (Annex A).` +
          (f.unconfirmedRows
            ? ` For ${f.unconfirmedRows === 1 ? 'one' : f.unconfirmedRows.toLocaleString('en-US')} of them, worth ${peso(f.unconfirmedPhp)}, a possible match could not be confirmed.`
            : ''),
      );
    } else {
      bullets.push('Every project the House bill lists for this office has a match in the NEP.');
    }
    if (adj) {
      const parts: string[] = [];
      const moved = (n: number, how: string, php: number) =>
        `${count(n, 'project')} ${n === 1 ? 'was' : 'were'} ${how}, by ${peso(php)}${n === 1 ? '' : ' in all'}`;
      if (f.increasedRows) parts.push(moved(f.increasedRows, 'increased', f.increasedPhp));
      if (f.decreasedRows) parts.push(moved(f.decreasedRows, 'decreased', -f.decreasedPhp));
      bullets.push(`${joinAnd(parts)} (Annex B).`.replace(/^1 project/, 'One project'));
    }
    if (drop) {
      bullets.push(`${Count(drop, 'project')} in the NEP, worth ${peso(f.droppedPhp)}, ${drop === 1 ? 'is' : 'are'} not in the House bill (Annex C).`);
    }
    blocks.push({ kind: 'bullets', items: bullets });
    blocks.push({
      kind: 'paragraph',
      text: any
        ? `The documents do not say who asked for these changes. The House of Representatives, of which you are ${many ? 'members' : 'a member'}, approved them. We therefore ask you to explain them.`
        : 'The documents do not say who asked for any of these projects. We ask you to explain the programs behind them.',
    });
  }

  blocks.push({ kind: 'heading', text: 'Our requests' });
  blocks.push({ kind: 'paragraph', text: 'Within fifteen (15) working days of receiving this letter, please:' });
  const requests: Array<{ text: string; sub?: string[] }> = [
    { text: 'Explain the programs and projects you have proposed or supported for our district in the 2027 budget, and the needs each one is meant to meet.' },
  ];
  const documentsAsked = [
    'the written request, proposal or endorsement for the project;',
    'the program of work and the detailed cost estimate;',
    'the exact location, and the barangays and people it will serve;',
    'the feasibility study or detailed engineering design, or when it will be ready;',
    'the implementing office, the schedule, and how we can follow its progress.',
  ];
  if (ins) {
    requests.push({ text: 'For each project in Annex A, tell us who proposed adding it to the House bill, when, and why. Please give us:', sub: documentsAsked });
  } else if (!f) {
    requests.push({ text: 'List the 2027 projects for our district, with their amounts, and give us for each one:', sub: documentsAsked });
  }
  if (adj) requests.push({ text: 'For each project in Annex B, explain why its amount was changed.' });
  if (drop) {
    requests.push({
      text: `For each project in Annex C, explain why it is not in the House bill: was it dropped, renamed, or merged into another project${ins ? ' in Annex A' : ''}? Tell us whether it will still be carried out.`,
    });
  }
  const annexes = [ins && 'A', adj && 'B', drop && 'C'].filter(Boolean) as string[];
  if (any) requests.push({ text: `Tell us whether you requested, endorsed or sponsored any of the projects in ${annexes.length === 1 ? `Annex ${annexes[0]}` : `Annexes ${joinAnd(annexes)}`}.` });
  requests.push({ text: 'Make your answers and these documents public, and report to us regularly on how each project is carried out.' });
  requests.push({ text: 'Meet with us in a public forum in our district to discuss these projects.' });
  blocks.push({ kind: 'requests', items: requests });

  blocks.push({ kind: 'heading', text: 'Our basis' });
  blocks.push({
    kind: 'paragraph',
    text:
      'The Constitution recognizes the right of the people to information on matters of public concern (Article III, Section 7). ' +
      'It adopts a policy of full public disclosure of all transactions involving public interest (Article II, Section 28). ' +
      'Public office is a public trust, and public officers must at all times be accountable to the people (Article XI, Section 1). ' +
      'Republic Act No. 6713 requires public officials to respond to letters from the public within fifteen (15) working days (Section 5(a)).',
  });
  blocks.push({
    kind: 'paragraph',
    text:
      (any ? 'We ask in good faith. A project missing from the NEP is not, by itself, proof of wrongdoing, and we accuse no one. ' : 'We ask in good faith, and we accuse no one. ') +
      'But every peso for our district should be explained to the people it is meant to serve.',
  });
  blocks.push({ kind: 'paragraph', text: 'Please send your written reply to the address below. We will share it with our community.' });
  blocks.push({
    kind: 'closing',
    lines: [
      'Respectfully yours,', '',
      '[Signature over printed name]',
      '[Name of your group or organization, if any]',
      '[Address]',
      '[Email] · [Mobile number]',
      '[Date]',
      `For the undersigned constituents of ${districtLabel} (signatures on the attached sheet)`,
    ],
  });
  const enclosures = ['Signature sheet'];
  if (ins) enclosures.push(`Annex A: ${count(ins, 'project')} in the House bill with no match in the NEP`);
  if (adj) enclosures.push(`Annex B: ${count(adj, 'project')} whose amount changed`);
  if (drop) enclosures.push(`Annex C: ${count(drop, 'project')} in the NEP that the House bill does not list`);
  enclosures.push('About these figures');
  blocks.push({ kind: 'enclosures', items: enclosures });
  blocks.push({ kind: 'copies', items: [...COPY_FURNISHED] });

  const names = recipients.map((r) => (r.name ? `Hon. ${formalName(r.name).full}` : `the Representative of ${r.districtLabel}`));
  blocks.push({
    kind: 'signatures',
    title: 'Signature sheet',
    intro: `We, the undersigned constituents of ${districtLabel}, support this letter to ${joinAnd(names)} on the DPWH projects for our district in House Bill No. 10858, dated [date].`,
    columns: ['No.', 'Full name', 'Barangay, city or municipality', 'Mobile number or email (optional)', 'Signature'],
    rows: SIGNATURE_ROWS,
  });

  const where = `Listed under the ${office}.`;
  if (ins) {
    blocks.push({
      kind: 'annex', id: 'A',
      title: 'Annex A. Projects in the House bill with no match in the NEP',
      intro: `${where} House bill amount, largest first.${f?.unconfirmedRows ? ' “Match unconfirmed”: a possible match in the NEP could not be confirmed.' : ''}`,
      columns: [{ label: 'No.' }, { label: 'Project, as published' }, { label: 'House bill', num: true }, { label: 'Pages', pages: true }],
      rows: input.inserted.map((r, k) => [[{ text: `${k + 1}` }], titleCell(r, input.projectBaseUrl ?? input.portalUrl), [{ text: peso(r.housePhp) }], pagesCell(r)]),
      total: `${count(ins, 'project')}, ${peso(f?.insertedPhp ?? 0)} in the House bill.`,
    });
  }
  if (adj) {
    blocks.push({
      kind: 'annex', id: 'B',
      title: 'Annex B. Projects whose amount changed',
      intro: `${where} Largest change first.`,
      columns: [{ label: 'No.' }, { label: 'Project, as published' }, { label: 'NEP', num: true }, { label: 'House bill', num: true }, { label: 'Change', num: true }, { label: 'Pages', pages: true }],
      rows: input.adjusted.map((r, k) => [[{ text: `${k + 1}` }], titleCell(r, input.projectBaseUrl ?? input.portalUrl), [{ text: peso(r.nepPhp) }], [{ text: peso(r.housePhp) }], [{ text: r.deltaPhp == null ? '—' : signedPeso(r.deltaPhp) }], pagesCell(r)]),
      total: [
        f?.increasedRows ? `${count(f.increasedRows, 'increase')}, ${signedPeso(f.increasedPhp)}` : '',
        f?.decreasedRows ? `${count(f.decreasedRows, 'decrease')}, ${signedPeso(-f.decreasedPhp)}` : '',
      ].filter(Boolean).join('; ') + '.',
    });
  }
  if (drop) {
    blocks.push({
      kind: 'annex', id: 'C',
      title: 'Annex C. Projects in the NEP that the House bill does not list',
      intro: `${where} NEP amount, largest first.`,
      columns: [{ label: 'No.' }, { label: 'Project, as published' }, { label: 'NEP', num: true }, { label: 'Pages', pages: true }],
      rows: input.dropped.map((r, k) => [[{ text: `${k + 1}` }], titleCell(r, input.projectBaseUrl ?? input.portalUrl), [{ text: peso(r.nepPhp) }], pagesCell(r)]),
      total: `${count(drop, 'project')}, ${peso(f?.droppedPhp ?? 0)} in the NEP.`,
    });
  }

  const served = recipients.map((r) => r.districtLabel);
  const notes: string[] = [
    `Sources: ${DOCS.nep}, and ${DOCS.house}, as published. “NEP p.” and “HB p.” are page numbers in their PDF files.`,
  ];
  if (f) {
    notes.push(
      `The amounts are the allocations these documents list under the ${office}. They belong to the ${plural ? 'offices' : 'office'}, not to any representative. ` +
        (input.tier === 'B'
          ? `${plural ? 'These offices serve' : 'The office serves'} ${served.length} legislative districts (${joinAnd(served)}). ${plural ? 'Their' : 'Its'} totals are shared and not split among them, and a project listed under ${plural ? 'them' : 'it'} may be in any of these districts.`
          : `${plural ? 'These offices serve' : 'The office serves'} only ${districtLabel}.`),
    );
    notes.push(
      '“No match in the NEP” and “not in the House bill” describe a comparison of the two documents. Each is a candidate for review, not a finding of wrongdoing. ' +
        'The documents do not say who asked for any project.' +
        (ins && drop ? ' A project in Annex C may be one in Annex A under a new title or amount, where the comparison could not pair the two.' : ''),
    );
  } else {
    notes.push('The documents list DPWH projects by DPWH office. No district engineering office is listed for this district, so no project can be linked to it. The documents do not say who asked for any project.');
  }
  notes.push(`This letter online, with the record of every project in it: ${input.portalUrl}/letter/${input.slug}. The full disclaimer: https://betterquezoncity.org/budget.`);
  notes.push(`Prepared with the ${LETTER_CREDIT}.`);
  blocks.push({ kind: 'notes', title: 'About these figures', items: notes });

  const to = many ? `the ${recipients.length} representatives` : 'the representative';
  return {
    title: `Letter to ${to} of ${many ? `the districts served by the ${office}` : districtLabel}`,
    footer: `Constituents of ${districtLabel} · Prepared with the ${LETTER_CREDIT}`,
    blocks,
  };
}

// ---------------------------------------------------------------------------
// Renderers
// ---------------------------------------------------------------------------

const partText = (parts: readonly LetterPart[]) =>
  parts.map((p, k) => (p.flag ? ` (${p.text})` : `${k ? ' · ' : ''}${p.text}`)).join('');

/** Plain text, to edit in any word processor. Placeholders keep their square brackets. */
export function letterText(doc: LetterDoc): string {
  const out: string[] = [];
  const rule = '—'.repeat(40);
  for (const b of doc.blocks) {
    switch (b.kind) {
      case 'letterhead':
        out.push(b.title.toLocaleUpperCase('en-US'), ...b.lines, '');
        break;
      case 'recipients':
        for (const r of b.items) out.push(...r, '');
        break;
      case 'subject':
      case 'salutation':
      case 'paragraph':
        out.push(b.text, '');
        break;
      case 'heading':
        out.push(b.text.toLocaleUpperCase('en-US'), '');
        break;
      case 'bullets':
        out.push(...b.items.map((t) => `  • ${t}`), '');
        break;
      case 'requests':
        b.items.forEach((r, k) => {
          out.push(`  ${k + 1}. ${r.text}`);
          r.sub?.forEach((s, j) => out.push(`     ${String.fromCharCode(97 + j)}. ${s}`));
        });
        out.push('');
        break;
      case 'closing':
        out.push(b.lines[0], '', '', ...b.lines.slice(2), '');
        break;
      case 'enclosures':
        out.push('Enclosures:', ...b.items.map((t) => `  ${t}`), '');
        break;
      case 'copies':
        out.push('Copy furnished:', ...b.items.map((t) => `  ${t}`), '');
        break;
      case 'signatures':
        out.push(rule, b.title.toLocaleUpperCase('en-US'), '', b.intro, '');
        for (let k = 1; k <= b.rows; k++) {
          out.push(`${String(k).padStart(2)}. ${b.columns[1]}: ______________________________   ${b.columns[2]}: ______________________________`);
          out.push(`    ${b.columns[3]}: ____________________   ${b.columns[4]}: ____________________`, '');
        }
        break;
      case 'annex': {
        out.push(rule, b.title.toLocaleUpperCase('en-US'), b.intro, '');
        for (const row of b.rows) {
          const [n, title, ...rest] = row;
          out.push(`${partText(n)}. ${partText(title)}`);
          const detail = rest
            .map((cell, k) => {
              const col = b.columns[k + 2];
              const text = partText(cell);
              if (!text) return '';
              return col?.pages ? text : `${col?.label}: ${text}`;
            })
            .filter(Boolean)
            .join(' · ');
          out.push(`   ${detail}`, '');
        }
        out.push(`Total: ${b.total}`, '');
        break;
      }
      case 'notes':
        out.push(rule, b.title.toLocaleUpperCase('en-US'), '', ...b.items.flatMap((t) => [`  • ${t}`, '']));
        break;
    }
  }
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

const esc = (s: string) =>
  s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);

/** Escaped text; each [placeholder] becomes a fill-in blank. */
function inline(s: string): string {
  let html = '';
  let at = 0;
  for (const m of s.matchAll(/\[[^\]]+\]/g)) {
    html += esc(s.slice(at, m.index)) + `<span class="lt-fill">${esc(m[0].slice(1, -1))}</span>`;
    at = (m.index ?? 0) + m[0].length;
  }
  return html + esc(s.slice(at));
}

function cellHtml(parts: readonly LetterPart[], pages: boolean): string {
  return parts
    .map((p) => {
      if (p.flag) return ` <span class="lt-flag">${esc(p.text)}</span>`;
      const t = esc(p.text);
      // Only web-safe schemes become links; anything else (e.g. a poisoned
      // javascript: URL from upstream data) renders as plain text.
      const safe = p.href != null && (/^(https?:)?\/\//i.test(p.href) || p.href.startsWith('/') || p.href.startsWith('#'));
      return safe ? `<a href="${esc(p.href!)}">${t}</a>` : t;
    })
    .join(pages ? '<br>' : '');
}

/** The letter as HTML for the paper preview (classes prefixed `lt-`). */
export function letterHtml(doc: LetterDoc): string {
  const h: string[] = [];
  let afterSheet = false;
  const page = () => {
    const starts = afterSheet;
    afterSheet = false;
    return starts ? ' lt-page' : '';
  };
  for (const b of doc.blocks) {
    switch (b.kind) {
      case 'letterhead':
        h.push(`<header class="lt-head"><p class="lt-head-title">${inline(b.title)}</p>${b.lines.map((l) => `<p class="lt-head-line">${inline(l)}</p>`).join('')}</header>`);
        break;
      case 'recipients':
        h.push(`<div class="lt-to${b.items.length > 1 ? ' is-many' : ''}">${b.items.map((r) => `<address class="lt-addr">${r.map((l, k) => (k === 0 ? `<strong>${inline(l)}</strong>` : inline(l))).join('<br>')}</address>`).join('')}</div>`);
        break;
      case 'subject':
        h.push(`<p class="lt-subject">${inline(b.text)}</p>`);
        break;
      case 'salutation':
        h.push(`<p class="lt-salutation">${inline(b.text)}</p>`);
        break;
      case 'heading':
        h.push(`<h3 class="lt-h">${inline(b.text)}</h3>`);
        break;
      case 'paragraph':
        h.push(`<p>${inline(b.text)}</p>`);
        break;
      case 'bullets':
        h.push(`<ul class="lt-bullets">${b.items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul>`);
        break;
      case 'requests':
        h.push(`<ol class="lt-requests">${b.items.map((r) => `<li>${inline(r.text)}${r.sub ? `<ol class="lt-sub">${r.sub.map((s) => `<li>${inline(s)}</li>`).join('')}</ol>` : ''}</li>`).join('')}</ol>`);
        break;
      case 'closing':
        h.push(`<div class="lt-closing"><p>${inline(b.lines[0])}</p><div class="lt-sign-space"></div>${b.lines.slice(2).map((l) => `<p>${inline(l)}</p>`).join('')}</div>`);
        break;
      case 'enclosures':
        h.push(`<div class="lt-enc"><p>Enclosures:</p><ul>${b.items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul></div>`);
        break;
      case 'copies':
        h.push(`<div class="lt-enc lt-cc"><p>Copy furnished:</p><ul>${b.items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul></div>`);
        break;
      case 'signatures':
        h.push(
          `<section class="lt-page lt-sheet"><h2 class="lt-annex-title">${inline(b.title)}</h2><p class="lt-annex-intro">${inline(b.intro)}</p>` +
            `<table class="lt-table lt-sig"><thead><tr>${b.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>` +
            Array.from({ length: b.rows }, (_, k) => `<tr><td class="lt-n">${k + 1}</td>${b.columns.slice(1).map(() => '<td></td>').join('')}</tr>`).join('') +
            `</tbody></table></section>`,
        );
        afterSheet = true;
        break;
      case 'annex':
        h.push(
          `<section class="lt-annex${page()}" id="annex-${b.id.toLowerCase()}"><h2 class="lt-annex-title">${inline(b.title)}</h2><p class="lt-annex-intro">${inline(b.intro)}</p>` +
            `<table class="lt-table"><thead><tr>${b.columns.map((c) => `<th${c.num ? ' class="lt-num"' : ''}>${esc(c.label)}</th>`).join('')}</tr></thead><tbody>` +
            b.rows
              .map((row) => `<tr>${row.map((cell, k) => {
                const col = b.columns[k];
                const cls = k === 0 ? 'lt-n' : col?.num ? 'lt-num' : col?.pages ? 'lt-pages' : 'lt-title';
                return `<td class="${cls}">${cellHtml(cell, Boolean(col?.pages))}</td>`;
              }).join('')}</tr>`)
              .join('') +
            `</tbody></table><p class="lt-total">Total: ${inline(b.total)}</p></section>`,
        );
        break;
      case 'notes':
        h.push(`<section class="lt-notes${page()}"><h2 class="lt-annex-title">${inline(b.title)}</h2><ul>${b.items.map((t) => `<li>${inline(t)}</li>`).join('')}</ul></section>`);
        break;
    }
  }
  return h.join('\n');
}

export function letterDownloadName(slug: string): string {
  return `letter-to-your-representative-${slug}-2027.txt`;
}
