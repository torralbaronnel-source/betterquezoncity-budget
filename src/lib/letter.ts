import { phpFull } from './format';

/**
 * "Write to your representative" for Quezon City districts: a ready-to-send
 * letter (text download) asking Quezon City's House members to explain the
 * FY2027 DPWH projects the documents list for their office, give the
 * documents behind them, and account for the changes — with annexes of the
 * inserted/adjusted/dropped lines as published. Figures are the office's,
 * never a person's; "no match in the NEP" is a candidate, not a finding;
 * the documents do not say who asked for a project, so the letter asks.
 * Modeled on the main budget.bettergov.ph letters (hgab-letter), written for
 * this portal's scope data.
 */

export function letterSlug(districtId: string): string {
  return districtId
    .replace(/^leg:/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export interface LetterRowIn {
  title: string;
  nepPhp: number | null;
  housePhp: number | null;
  deltaPhp: number | null;
  nepPage: number | null;
  housePage: number | null;
  held: boolean;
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
}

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

/** "Atayde, Juan Carlos \"Arjo\" C." -> JUAN CARLOS "ARJO" C. ATAYDE (for the address block). */
export function formalNameUpper(name: string): string {
  const m = /^([^,]+),\s*(.+)$/.exec(name.trim());
  if (!m) return name.trim().toUpperCase();
  const surname = m[1].trim();
  const rest = m[2].trim().replace(/^(?:Atty|Dr|Engr|Hon)\.\s+/, '');
  return `${rest} ${surname}`.replace(/\s+/g, ' ').trim().toUpperCase();
}

function joinAnd(items: readonly string[]): string {
  if (items.length <= 1) return items[0] ?? '';
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`;
}

const peso = (v: number | null) => (v == null ? '—' : phpFull(v));
const signedPeso = (v: number) => (v > 0 ? `+${phpFull(v)}` : phpFull(v));
const count = (n: number, one: string, many = `${one}s`) =>
  `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const Count = (n: number, one: string, many = `${one}s`) => (n === 1 ? `One ${one}` : count(n, one, many));

function annexLines(
  title: string,
  intro: string,
  rows: LetterRowIn[],
  columns: 'inserted' | 'adjusted' | 'dropped',
  total: string,
): string[] {
  const out: string[] = ['—'.repeat(40), title.toUpperCase('en-US'), intro, ''];
  rows.forEach((r, k) => {
    out.push(`${k + 1}. ${r.title.replace(/\s+/g, ' ').trim()}${r.held ? ' (match unconfirmed)' : ''}`);
    const bits: string[] = [];
    if (columns !== 'inserted') bits.push(`NEP: ${peso(r.nepPhp)} (p. ${r.nepPage ?? '—'})`);
    if (columns !== 'dropped') bits.push(`House bill: ${peso(r.housePhp)} (p. ${r.housePage ?? '—'})`);
    if (columns === 'adjusted' && r.deltaPhp != null) bits.push(`Change: ${signedPeso(r.deltaPhp)}`);
    out.push(`   ${bits.join(' · ')}`, '');
  });
  out.push(`Total: ${total}`, '');
  return out;
}

export function composeLetterText(input: LetterInput): string {
  const { districtLabel, officeNames, recipients, figures: f } = input;
  const many = recipients.length > 1;
  const office = officeNames.length ? `DPWH ${joinAnd(officeNames)}` : 'the DPWH district engineering office';
  const others = recipients.filter((r) => !r.own).map((r) => r.districtLabel);
  const ins = input.inserted.length;
  const adj = input.adjusted.length;
  const drop = input.dropped.length;
  const any = ins + adj + drop > 0;
  const out: string[] = [];

  out.push(`CONSTITUENTS OF ${districtLabel.toLocaleUpperCase('en-US')}`, 'Prepared with the Better Quezon City budget portal', '');
  for (const r of recipients) {
    out.push(r.name ? `HON. ${formalNameUpper(r.name)}` : 'HON. [NAME OF THE REPRESENTATIVE]');
    out.push(`Representative, ${r.districtLabel}`, ...HOUSE_ADDRESS, '');
  }

  out.push(
    `Subject: DPWH projects for ${districtLabel} in House Bill No. 10858, the 2027 budget: request for explanation, documents and accountability`,
    '',
    many ? 'Dear Representatives:' : 'Dear Representative:',
    '',
  );

  let opening = `We are residents and voters of ${districtLabel}.`;
  opening += others.length
    ? ` Our district is served by the ${office}, which also serves ${joinAnd(others)}. We write to our representative, and to the representatives of those districts, about the 2027 budget for the projects this office carries out.`
    : ' We write to you as our representative about the 2027 budget for our district.';
  opening += ' We ask for an explanation, for documents, and for accountability.';
  out.push(opening, '', 'WHAT THE PUBLISHED DOCUMENTS SHOW', '');

  if (!f) {
    out.push(
      'The House of Representatives has approved House Bill No. 10858, the General Appropriations Bill for 2027, on third reading. ' +
        'Its list of DPWH projects names no DPWH district engineering office for our district, so the projects meant for our district cannot be told apart from the rest. ' +
        'No project list is attached for that reason. We ask you to tell us what they are.',
      '',
    );
  } else {
    out.push(
      'The House of Representatives has approved House Bill No. 10858, the General Appropriations Bill for 2027, on third reading. ' +
        'BetterGov.ph compared its list of DPWH projects with the NEP, the budget the President submits to Congress. ' +
        `For the ${office}, which carries out DPWH projects in our district:`,
      '',
    );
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
    out.push(...bullets.map((b) => `  • ${b}`), '');
    out.push(
      any
        ? 'The documents do not say who asked for these changes. The House of Representatives, of which you are a member, approved them. We therefore ask you to explain them.'
        : 'The documents do not say who asked for any of these projects. We ask you to explain the programs behind them.',
      '',
    );
  }

  out.push('OUR REQUESTS', '', 'Within fifteen (15) working days of receiving this letter, please:');
  const documentAsks = [
    'the written request, proposal or endorsement for the project;',
    'the program of work and the detailed cost estimate;',
    'the exact location, and the barangays and people it will serve;',
    'the feasibility study or detailed engineering design, or when it will be ready;',
    'the implementing office, the schedule, and how we can follow its progress.',
  ];
  const requests: Array<{ text: string; sub?: string[] }> = [
    { text: 'Explain the programs and projects you have proposed or supported for our district in the 2027 budget, and the needs each one is meant to meet.' },
  ];
  if (ins) {
    requests.push({
      text: 'For each project in Annex A, tell us who proposed adding it to the House bill, when, and why. Please give us:',
      sub: documentAsks,
    });
  } else if (!f) {
    requests.push({
      text: 'List the 2027 projects for our district, with their amounts, and give us for each one:',
      sub: documentAsks,
    });
  }
  if (adj) requests.push({ text: 'For each project in Annex B, explain why its amount was changed.' });
  if (drop) {
    requests.push({
      text: `For each project in Annex C, explain why it is not in the House bill: was it dropped, renamed, or merged into another project${ins ? ' in Annex A' : ''}? Tell us whether it will still be carried out.`,
    });
  }
  const annexNames = [ins && 'A', adj && 'B', drop && 'C'].filter(Boolean) as string[];
  if (any) {
    requests.push({
      text: `Tell us whether you requested, endorsed or sponsored any of the projects in ${annexNames.length === 1 ? `Annex ${annexNames[0]}` : `Annexes ${joinAnd(annexNames)}`}.`,
    });
  }
  requests.push({ text: 'Make your answers and these documents public, and report to us regularly on how each project is carried out.' });
  requests.push({ text: 'Meet with us in a public forum in our district to discuss these projects.' });
  requests.forEach((r, k) => {
    out.push(`  ${k + 1}. ${r.text}`);
    r.sub?.forEach((s, j) => out.push(`     ${String.fromCharCode(97 + j)}. ${s}`));
  });
  out.push('');

  out.push(
    'OUR BASIS',
    '',
    'The Constitution recognizes the right of the people to information on matters of public concern (Article III, Section 7). ' +
      'It adopts a policy of full public disclosure of all transactions involving public interest (Article II, Section 28). ' +
      'Public office is a public trust, and public officers must at all times be accountable to the people (Article XI, Section 1). ' +
      'Republic Act No. 6713 requires public officials to respond to letters from the public within fifteen (15) working days (Section 5(a)).',
    '',
    (any
      ? 'We ask in good faith. A project missing from the NEP is not, by itself, proof of wrongdoing, and we accuse no one. '
      : 'We ask in good faith, and we accuse no one. ') +
      'But every peso for our district should be explained to the people it is meant to serve.',
    '',
    'Please send your written reply to the address below. We will share it with our community.',
    '',
    'Respectfully yours,',
    '',
    '',
    '[Signature over printed name]',
    '[Name of your group or organization, if any]',
    '[Address]',
    '[Email] · [Mobile number]',
    '[Date]',
    `For the undersigned constituents of ${districtLabel} (signatures on the attached sheet)`,
    '',
  );

  const enclosures = ['Signature sheet'];
  if (ins) enclosures.push(`Annex A: ${count(ins, 'project')} in the House bill with no match in the NEP`);
  if (adj) enclosures.push(`Annex B: ${count(adj, 'project')} whose amount changed`);
  if (drop) enclosures.push(`Annex C: ${count(drop, 'project')} in the NEP that the House bill does not list`);
  enclosures.push('About these figures');
  out.push('Enclosures:', ...enclosures.map((e) => `  ${e}`), '', 'Copy furnished:', ...COPY_FURNISHED.map((c) => `  ${c}`), '');

  // Signature sheet.
  const names = recipients.map((r) =>
    r.name ? `Hon. ${formalNameUpper(r.name)}` : `the Representative of ${r.districtLabel}`,
  );
  out.push(
    '—'.repeat(40),
    'SIGNATURE SHEET',
    '',
    `We, the undersigned constituents of ${districtLabel}, support this letter to ${joinAnd(names)} on the DPWH projects for our district in House Bill No. 10858, dated [date].`,
    '',
  );
  for (let k = 1; k <= 20; k++) {
    out.push(`${String(k).padStart(2)}. Full name: ______________________________   Barangay, city or municipality: ______________________________`);
    out.push('    Mobile number or email (optional): ____________________   Signature: ____________________', '');
  }

  const where = `Listed under the ${office}.`;
  if (ins) {
    out.push(
      ...annexLines(
        'Annex A. Projects in the House bill with no match in the NEP',
        `${where} House bill amount, largest first.${f?.unconfirmedRows ? ' “Match unconfirmed”: a possible match in the NEP could not be confirmed.' : ''}`,
        input.inserted,
        'inserted',
        `${count(ins, 'project')}, ${peso(f?.insertedPhp ?? 0)} in the House bill.`,
      ),
    );
  }
  if (adj) {
    out.push(
      ...annexLines(
        'Annex B. Projects whose amount changed',
        `${where} Largest change first.`,
        input.adjusted,
        'adjusted',
        [
          f?.increasedRows ? `${count(f.increasedRows, 'increase')}, ${signedPeso(f.increasedPhp)}` : '',
          f?.decreasedRows ? `${count(f.decreasedRows, 'decrease')}, ${signedPeso(-f.decreasedPhp)}` : '',
        ].filter(Boolean).join('; ') + '.',
      ),
    );
  }
  if (drop) {
    out.push(
      ...annexLines(
        'Annex C. Projects in the NEP that the House bill does not list',
        `${where} NEP amount, largest first.`,
        input.dropped,
        'dropped',
        `${count(drop, 'project')}, ${peso(f?.droppedPhp ?? 0)} in the NEP.`,
      ),
    );
  }

  const served = recipients.map((r) => r.districtLabel);
  const notes: string[] = [
    'Sources: the 2027 NEP and House Bill No. 10858 (third reading), as published. “NEP p.” and “HB p.” are page numbers in their PDF files.',
  ];
  if (f) {
    notes.push(
      `The amounts are the allocations these documents list under the ${office}. They belong to the office, not to any representative. ` +
        (input.tier === 'B'
          ? `The office serves ${served.length} legislative districts (${joinAnd(served)}). Its totals are shared and not split among them, and a project listed under it may be in any of these districts.`
          : `The office serves only ${districtLabel}.`),
    );
    notes.push(
      '“No match in the NEP” and “not in the House bill” describe a comparison of the two documents. Each is a candidate for review, not a finding of wrongdoing. ' +
        'The documents do not say who asked for any project.' +
        (ins && drop ? ' A project in Annex C may be one in Annex A under a new title or amount, where the comparison could not pair the two.' : ''),
    );
  } else {
    notes.push('The documents list DPWH projects by DPWH office. No district engineering office is listed for this district, so no project can be linked to it. The documents do not say who asked for any project.');
  }
  notes.push(`Figures from the Better Quezon City budget portal (${input.portalUrl}), sourced from the BetterGov.ph Budget API.`);
  out.push('—'.repeat(40), 'ABOUT THESE FIGURES', '', ...notes.flatMap((n) => [`  • ${n}`, '']));
  return `${out.join('\n').replace(/\n{3,}/g, '\n\n').trim()}\n`;
}

export function letterDownloadName(slug: string): string {
  return `letter-to-your-representative-${slug}-2027.txt`;
}
