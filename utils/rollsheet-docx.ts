// Writes an RU roll sheet as a Word document in the department's layout (as on its own sheets):
// A4 portrait, college letterhead, then page by page: the title lines, and a table
// (SL · Roll · Session · Names · Subject · Credit · Marks). Theory subjects get a row each with credit
// and marks; the lab subjects share one row. A student whose subjects are the same as the one above
// gets ",," — except the first student on every page, who always shows all subjects, so each printed
// page stands on its own. The pages are laid out here (not left to Word) so that is always true.
import type { RollEntry, RollGroup, RollSubject } from './rollsheet';
import { sessionOf } from './rollsheet';

export type RollSheetOptions = {
  degreeLine: string; // "B.Sc. in Computer Science & Engineering (CSE)"
  examLine: string; // "1st Year 1st Semester Final Examination 2025"
  labels: Record<RollGroup, string>; // section titles: { regular: "Regular", readd: "Irregular", backlog: "Improvement/Retake" }
  subjects: RollSubject[];
  entries: RollEntry[];
  marksPerCredit: number;
  useDitto: boolean; // ",," when a student's subjects are the same as the student above (never first on a page)
  logo?: ArrayBuffer; // defaults to /roll-sheet/ice-logo.png
};

const EN_FONT = 'Times New Roman';
const BN_FONT = 'Nirmala UI'; // has Bangla glyphs
const BANGLA = /[\u0980-\u09FF]/;
const WIDTHS = [430, 1085, 1000, 2850, 3580, 760, 761]; // twips, total = A4 width − margins (10466)

// ---------- page layout (twips) ----------
// Body height = A4 (16838) − top margin (2050) − bottom margin (700). Each page also carries the title
// lines and the table heading. Heights below are deliberately generous so Word never needs more room
// than planned (which would push a ",," student to the top of a page).
const BODY = 16838 - 2050 - 700;
const TITLE = 1150;
const TABLE_HEAD = 1050;
const ROOM = Math.floor((BODY - TITLE - TABLE_HEAD) * 0.96);
const LINE = 210; // one 9 pt line (measured in Word)
const PAD = 100; // a cell's top + bottom margin
const STUDENT_MIN = 1500; // a one-row student (",,") is drawn this tall, as on the department's sheets

// Lines a text takes in a column (rough: Times 9 pt ≈ 4.2 pt per character, Bangla wider).
const linesIn = (text: string, column: number) => {
  const perLine = Math.max(8, Math.floor((WIDTHS[column] - 140) / 20 / (BANGLA.test(text) ? 5.4 : 4.2)));
  return Math.max(1, Math.ceil(text.length / perLine));
};

// Names as typed by students vary ("halima akter tushi", "SALMA KHATUN", "MST.Nasrin"): print them
// in one style. A word typed all in small or all in capital letters gets a capital first letter, and a
// title like "Md." gets a space after it. Mixed-case words ("McDonald", "Al-Amin") and initials
// ("S.M.") are left alone, and so is Bangla.
export const tidyName = (name: string) =>
  name
    .replace(/\b([A-Za-z]{2,4})\.(?=[A-Za-z]{2})/g, '$1. ')
    .replace(/\s+/g, ' ')
    .replace(/\(\s+/g, '(')
    .replace(/\s+\)/g, ')')
    .trim()
    .replace(/[A-Za-z]+/g, (w) => (w.length > 1 && (w === w.toLowerCase() || w === w.toUpperCase()) ? w[0].toUpperCase() + w.slice(1).toLowerCase() : w));

// Subject titles as typed ("Introduction to computer Systems"): a word typed all in small letters gets a
// capital first letter, except short joining words (to, of, and…) after the first word. Other words are left alone.
const SMALL_WORDS = new Set(['a', 'an', 'and', 'as', 'at', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'with']);
export const tidyTitle = (title: string) =>
  title
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[A-Za-z]+/g, (w, at: number) => (w === w.toLowerCase() && (at === 0 || !SMALL_WORDS.has(w)) ? w[0].toUpperCase() + w.slice(1) : w));

const fmt = (n: number) => String(Math.round(n * 100) / 100);

type Line = { subjects: string[]; credit: string; marks: string } | { ditto: true };
type Block = { entry: RollEntry; index: number; lines: Line[] };
type Page = { group: RollGroup; blocks: Block[] };
export const ROLL_GROUP_ORDER: RollGroup[] = ['regular', 'readd', 'backlog'];

export async function buildRollSheetDocx(opts: RollSheetOptions): Promise<Blob> {
  const d = await import('docx');
  const { AlignmentType, BorderStyle, Document, ExternalHyperlink, Footer, Header, HeightRule, ImageRun, Packer, Paragraph, Table, TableCell, TableLayoutType, TableRow, TextRun, UnderlineType, VerticalAlign, VerticalMergeType, WidthType } = d;

  const logo: ArrayBuffer = opts.logo ?? (await fetch("/roll-sheet/ice-logo.png").then((r) => r.arrayBuffer()));
  const run = (text: string, o: { bold?: boolean; size?: number; italics?: boolean; underline?: boolean } = {}) =>
    new TextRun({ text, font: BANGLA.test(text) ? BN_FONT : EN_FONT, size: o.size ?? 18, bold: o.bold, italics: o.italics, underline: o.underline ? { type: UnderlineType.SINGLE } : undefined });
  const para = (text: string | InstanceType<typeof TextRun>[], o: { bold?: boolean; size?: number; center?: boolean; after?: number; underline?: boolean; pageBreak?: boolean } = {}) =>
    new Paragraph({
      alignment: o.center ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { after: o.after ?? 0, before: 0 },
      pageBreakBefore: o.pageBreak,
      children: typeof text === 'string' ? [run(text, o)] : text,
    });

  const cell = (children: InstanceType<typeof Paragraph>[], i: number, o: { merge?: 'restart' | 'continue'; span?: number } = {}) =>
    new TableCell({
      children,
      width: { size: o.span ? WIDTHS[i] + WIDTHS[i + 1] : WIDTHS[i], type: WidthType.DXA },
      columnSpan: o.span,
      verticalMerge: o.merge === 'restart' ? VerticalMergeType.RESTART : o.merge === 'continue' ? VerticalMergeType.CONTINUE : undefined,
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 40, bottom: 40, left: 70, right: 70 },
    });

  const subjectsByCode = new Map(opts.subjects.map((s) => [s.course_code, s]));
  const subjectName = (code: string) => {
    const sub = subjectsByCode.get(code);
    return sub?.title?.trim() ? `${code}: ${tidyTitle(sub.title)}` : code;
  };

  // A student's full subject list: one row per theory subject (credit, marks), then one row for all labs.
  const fullLines = (codes: string[]): Line[] => {
    const ordered = [...codes].sort((a, b) => (subjectsByCode.get(a)?.position ?? 0) - (subjectsByCode.get(b)?.position ?? 0));
    const theory = ordered.filter((c) => subjectsByCode.get(c)?.is_theory ?? true);
    const labs = ordered.filter((c) => !(subjectsByCode.get(c)?.is_theory ?? true));
    const lines: Line[] = theory.map((code) => {
      const credit = subjectsByCode.get(code)?.credit ?? null;
      return { subjects: [subjectName(code)], credit: credit ? fmt(credit) : '', marks: credit ? fmt(credit * opts.marksPerCredit) : '' };
    });
    if (labs.length) lines.push({ subjects: labs.map(subjectName), credit: '', marks: '' });
    return lines.length ? lines : [{ subjects: [''], credit: '', marks: '' }];
  };

  const nameLines = (s: RollEntry['student']) => [
    ['Name Of Student: ', tidyName(s.name || '')],
    ['Name (In Bangla): ', tidyName(s.name_bn || '')],
    ['Mother’s Name: ', tidyName(s.mother_name || '')],
    ['Father’s Name: ', tidyName(s.father_name || '')],
  ];

  const blockHeight = (b: Block) => {
    const names = nameLines(b.entry.student).reduce((n, [label, value]) => n + linesIn(label + value, 3), 0) * LINE + PAD;
    // A row is as tall as its subject text (the lab row lists several subjects, one per line).
    const subjects = b.lines.reduce((h, line) => h + PAD + LINE * ('ditto' in line ? 1 : line.subjects.reduce((n, t) => n + linesIn(t, 4), 0)), 0);
    return Math.max(names, subjects, b.lines.length === 1 ? STUDENT_MIN : 0);
  };

  // ---------- pages: the first student on a page always shows all subjects ----------
  // One section per group (Regular, Irregular, Improvement/Retake), each starting on a new page with
  // its own title and its own SL numbers from 1.
  const pages: Page[] = [];
  ROLL_GROUP_ORDER.forEach((group) => {
    let page: Block[] = [];
    let used = 0;
    let previous: string | null = null;
    opts.entries.filter((e) => e.group === group).forEach((entry, index) => {
      const signature = [...entry.subjects].sort().join('|');
      const same = opts.useDitto && signature === previous;
      let block: Block = { entry, index, lines: same && page.length ? [{ ditto: true }] : fullLines(entry.subjects) };
      let height = blockHeight(block);
      if (page.length && used + height > ROOM) {
        pages.push({ group, blocks: page });
        page = [];
        used = 0;
        block = { entry, index, lines: fullLines(entry.subjects) };
        height = blockHeight(block);
      }
      page.push(block);
      used += height;
      previous = signature;
    });
    if (page.length) pages.push({ group, blocks: page });
  });

  // ---------- table heading (on every page; repeated by Word too if a page ever overflows) ----------
  const h = (text: string) => [para(text, { bold: true, center: true, size: 20 })];
  const headerRows = () => [
    new TableRow({
      tableHeader: true,
      children: [
        cell(h('SL No'), 0, { merge: 'restart' }),
        cell(h('Student Roll'), 1, { merge: 'restart' }),
        cell(h('Session'), 2, { merge: 'restart' }),
        cell(h('Name of the Examinee, Mother’s & Father’s Names'), 3, { merge: 'restart' }),
        cell(h('Name Of The Subject'), 4, { merge: 'restart' }),
        cell(h('Marks Distribution (Theory)'), 5, { span: 2 }),
      ],
    }),
    new TableRow({
      tableHeader: true,
      children: [
        cell([para('')], 0, { merge: 'continue' }),
        cell([para('')], 1, { merge: 'continue' }),
        cell([para('')], 2, { merge: 'continue' }),
        cell([para('')], 3, { merge: 'continue' }),
        cell([para('')], 4, { merge: 'continue' }),
        cell(h('Credit'), 5, {}),
        cell(h('Marks'), 6, {}),
      ],
    }),
  ];

  const studentRows = ({ entry, index, lines }: Block) => {
    const s = entry.student;
    const names = nameLines(s).map(([label, value]) => para([run(label), run(value)]));
    return lines.map((line, i) => {
      const first = i === 0;
      const merge = lines.length > 1 ? (first ? 'restart' : 'continue') : undefined;
      const left = [
        cell(first ? [para(`${index + 1}.`, { center: true, size: 22 })] : [para('')], 0, { merge }),
        cell(first ? [para(s.ru_id ?? '', { center: true })] : [para('')], 1, { merge }),
        cell(first ? [para(sessionOf(s), { center: true })] : [para('')], 2, { merge }),
        cell(first ? names : [para('')], 3, { merge }),
      ];
      const right = 'ditto' in line
        ? [cell([para(',,', { center: true })], 4), cell([para(',,', { center: true })], 5, { span: 2 })]
        : [
            cell(line.subjects.map((t) => para(t)), 4),
            cell([para(line.credit, { center: true })], 5),
            cell([para(line.marks, { center: true })], 6),
          ];
      return new TableRow({
        cantSplit: true,
        height: lines.length === 1 ? { value: STUDENT_MIN, rule: HeightRule.ATLEAST } : undefined,
        children: [...left, ...right],
      });
    });
  };

  const border = { style: BorderStyle.SINGLE, size: 4, color: '000000' };
  const none = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };

  // ---------- letterhead (as on the department's sheets) ----------
  // English name and address on the left, the logo and code in the middle, Bangla on the right,
  // then a double green rule. A borderless table so it stays put in Word.
  const GREEN = '008000';
  const hrun = (text: string, o: { font?: string; size: number; bold?: boolean; color?: string; scale?: number }) =>
    new TextRun({ text, font: o.font ?? (BANGLA.test(text) ? BN_FONT : EN_FONT), size: o.size, bold: o.bold, color: o.color, scale: o.scale });
  const hpara = (runs: (InstanceType<typeof TextRun> | InstanceType<typeof ImageRun>)[], align: 'left' | 'center' | 'right' = 'left') =>
    new Paragraph({ alignment: align === 'center' ? AlignmentType.CENTER : align === 'right' ? AlignmentType.RIGHT : AlignmentType.LEFT, spacing: { before: 0, after: 0 }, children: runs });
  const HEAD_COLS = [4700, 500, 900, 500, 4560]; // 11160 twips, a little past the text margins
  const hcell = (children: InstanceType<typeof Paragraph>[], from: number, o: { span?: number; merge?: 'restart' | 'continue'; align?: 'top' | 'center' | 'bottom' } = {}) =>
    new TableCell({
      children,
      width: { size: HEAD_COLS.slice(from, from + (o.span ?? 1)).reduce((a, b) => a + b, 0), type: WidthType.DXA },
      columnSpan: o.span,
      verticalMerge: o.merge === 'restart' ? VerticalMergeType.RESTART : o.merge === 'continue' ? VerticalMergeType.CONTINUE : undefined,
      verticalAlign: o.align === 'top' ? VerticalAlign.TOP : o.align === 'bottom' ? VerticalAlign.BOTTOM : VerticalAlign.CENTER,
      margins: { top: 0, bottom: 0, left: 40, right: 40 },
    });
  const letterhead = new Table({
    width: { size: 11160, type: WidthType.DXA },
    columnWidths: HEAD_COLS,
    indent: { size: -347, type: WidthType.DXA },
    layout: TableLayoutType.FIXED,
    borders: { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none },
    rows: [
      new TableRow({
        children: [
          hcell([hpara([hrun('IMPERIAL COLLEGE OF ENGINEERING', { font: 'Arial Narrow', size: 34, bold: true, color: GREEN, scale: 85 })])], 0, { span: 2, align: 'bottom' }),
          hcell([hpara([new ImageRun({ type: 'png', data: logo, transformation: { width: 44, height: 61 } })], 'center')], 2, { merge: 'restart', align: 'top' }),
          hcell([hpara([hrun('ইম্পেরিয়াল কলেজ অব ইঞ্জিনিয়ারিং', { size: 28, bold: true, color: GREEN, scale: 88 })], 'right')], 3, { span: 2, align: 'bottom' }),
        ],
      }),
      new TableRow({
        children: [
          hcell([hpara([hrun('Affiliated College of Rajshahi University', { size: 28 })])], 0, { span: 2 }),
          hcell([hpara([])], 2, { merge: 'continue' }),
          hcell([hpara([hrun('রাজশাহী বিশ্ববিদ্যালয় অধিভুক্ত কলেজ', { size: 24 })], 'right')], 3, { span: 2 }),
        ],
      }),
      new TableRow({
        children: [
          hcell([hpara([hrun('Jashore Road Baikaly, Khulna-9000.', { size: 28 })])], 0),
          hcell([hpara([hrun('Code No- 385', { size: 28, bold: true })], 'center')], 1, { span: 3, align: 'bottom' }),
          hcell([hpara([hrun('যশোর রোড, বৈকালী, খুলনা-৯০০০।', { size: 24 })], 'right')], 4),
        ],
      }),
    ],
  });
  const headRule = new Paragraph({
    spacing: { before: 0, after: 0 },
    indent: { left: -347, right: -93 },
    border: { bottom: { style: BorderStyle.THICK_THIN_SMALL_GAP, size: 24, color: GREEN, space: 1 } },
    children: [new TextRun({ text: '', size: 8 })],
  });

  // ---------- footer: double green rule, then the college's contacts ----------
  const footRun = (text: string, link = false) =>
    new TextRun({ text, font: EN_FONT, size: 24, color: link ? '0000FF' : undefined, underline: link ? { type: UnderlineType.SINGLE } : undefined });
  const link = (text: string, url: string) => new ExternalHyperlink({ link: url, children: [footRun(text, true)] });

  const doc = new Document({
    creator: 'CSE Department Portal',
    title: `Roll Sheet — ${opts.examLine}`,
    styles: { default: { document: { run: { font: EN_FONT, size: 18 } } } },
    sections: [{
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 2050, bottom: 700, left: 720, right: 720, header: 250, footer: 250 },
        },
      },
      headers: { default: new Header({ children: [letterhead, headRule] }) },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0, after: 0 },
            indent: { left: -347, right: -93 },
            border: { top: { style: BorderStyle.THICK_THIN_SMALL_GAP, size: 24, color: GREEN, space: 6 } },
            children: [
              footRun('Web: '), link('www.imperial.edu.bd', 'https://www.imperial.edu.bd'),
              footRun(' email: '), link('icekhulna@gmail.com', 'mailto:icekhulna@gmail.com'),
              footRun('  Phone: 041-763509, Cell: 01711383995'),
            ],
          })],
        }),
      },
      children: pages.flatMap(({ group, blocks }, p) => [
        para(opts.degreeLine, { size: 24, center: true, pageBreak: p > 0 }),
        para(`${opts.examLine} (${opts.labels[group]})`, { size: 24, center: true, after: 60 }),
        para('Roll Sheet', { bold: true, size: 26, center: true, underline: true, after: 160 }),
        new Table({
          width: { size: 10466, type: WidthType.DXA },
          columnWidths: WIDTHS,
          borders: { top: border, bottom: border, left: border, right: border, insideHorizontal: border, insideVertical: border },
          rows: [...headerRows(), ...blocks.flatMap(studentRows)],
        }),
      ]),
    }],
  });

  return Packer.toBlob(doc);
}
