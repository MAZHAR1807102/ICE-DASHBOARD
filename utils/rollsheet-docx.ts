// Writes an RU roll sheet as a Word document in the department's layout (as on its own sheets):
// A4 portrait, college letterhead, then page by page: the title lines, and a table
// (SL · Roll · Session · Names · Subject · Credit · Marks). Theory subjects get a row each with credit
// and marks; the lab subjects share one row. A student whose subjects are the same as the one above
// gets ",," — except the first student on every page, who always shows all subjects, so each printed
// page stands on its own. The pages are laid out here (not left to Word) so that is always true.
import type { RollEntry, RollSubject } from './rollsheet';
import { sessionOf } from './rollsheet';

export type RollSheetOptions = {
  degreeLine: string; // "B.Sc. in Computer Science & Engineering (CSE)"
  examLine: string; // "1st Year 1st Semester Final Examination 2025"
  label: string; // "Regular"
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

const fmt = (n: number) => String(Math.round(n * 100) / 100);

type Line = { subjects: string[]; credit: string; marks: string } | { ditto: true };
type Block = { entry: RollEntry; index: number; lines: Line[] };

export async function buildRollSheetDocx(opts: RollSheetOptions): Promise<Blob> {
  const d = await import('docx');
  const { AlignmentType, BorderStyle, Document, Footer, Header, HeightRule, ImageRun, Packer, Paragraph, Table, TableCell, TableRow, TextRun, UnderlineType, VerticalAlign, VerticalMergeType, WidthType } = d;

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

  const cell = (children: InstanceType<typeof Paragraph>[], i: number, o: { merge?: 'restart' | 'continue'; span?: number; shade?: boolean } = {}) =>
    new TableCell({
      children,
      width: { size: o.span ? WIDTHS[i] + WIDTHS[i + 1] : WIDTHS[i], type: WidthType.DXA },
      columnSpan: o.span,
      verticalMerge: o.merge === 'restart' ? VerticalMergeType.RESTART : o.merge === 'continue' ? VerticalMergeType.CONTINUE : undefined,
      verticalAlign: VerticalAlign.CENTER,
      margins: { top: 40, bottom: 40, left: 70, right: 70 },
      shading: o.shade ? { fill: 'F2F2F2' } : undefined,
    });

  const subjectsByCode = new Map(opts.subjects.map((s) => [s.course_code, s]));
  const subjectName = (code: string) => {
    const sub = subjectsByCode.get(code);
    return sub?.title?.trim() ? `${code}: ${sub.title.trim()}` : code;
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
    ['Name Of Student: ', s.name || ''],
    ['Name (In Bangla): ', s.name_bn || ''],
    ['Mother’s Name: ', s.mother_name || ''],
    ['Father’s Name: ', s.father_name || ''],
  ];

  const blockHeight = (b: Block) => {
    const names = nameLines(b.entry.student).reduce((n, [label, value]) => n + linesIn(label + value, 3), 0) * LINE + PAD;
    // A row is as tall as its subject text (the lab row lists several subjects, one per line).
    const subjects = b.lines.reduce((h, line) => h + PAD + LINE * ('ditto' in line ? 1 : line.subjects.reduce((n, t) => n + linesIn(t, 4), 0)), 0);
    return Math.max(names, subjects, b.lines.length === 1 ? STUDENT_MIN : 0);
  };

  // ---------- pages: the first student on a page always shows all subjects ----------
  const pages: Block[][] = [];
  let page: Block[] = [];
  let used = 0;
  let previous: string | null = null;
  opts.entries.forEach((entry, index) => {
    const signature = [...entry.subjects].sort().join('|');
    const same = opts.useDitto && signature === previous;
    let block: Block = { entry, index, lines: same && page.length ? [{ ditto: true }] : fullLines(entry.subjects) };
    let height = blockHeight(block);
    if (page.length && used + height > ROOM) {
      pages.push(page);
      page = [];
      used = 0;
      block = { entry, index, lines: fullLines(entry.subjects) };
      height = blockHeight(block);
    }
    page.push(block);
    used += height;
    previous = signature;
  });
  if (page.length) pages.push(page);

  // ---------- table heading (on every page; repeated by Word too if a page ever overflows) ----------
  const h = (text: string) => [para(text, { bold: true, center: true })];
  const headerRows = () => [
    new TableRow({
      tableHeader: true,
      children: [
        cell(h('SL No'), 0, { merge: 'restart', shade: true }),
        cell(h('Student Roll'), 1, { merge: 'restart', shade: true }),
        cell(h('Session'), 2, { merge: 'restart', shade: true }),
        cell(h('Name Of The Examines, Mother`s & Father`s Name'), 3, { merge: 'restart', shade: true }),
        cell(h('Name Of The Subject'), 4, { merge: 'restart', shade: true }),
        cell(h('Marks Distribution (Theory)'), 5, { span: 2, shade: true }),
      ],
    }),
    new TableRow({
      tableHeader: true,
      children: [
        cell([para('')], 0, { merge: 'continue', shade: true }),
        cell([para('')], 1, { merge: 'continue', shade: true }),
        cell([para('')], 2, { merge: 'continue', shade: true }),
        cell([para('')], 3, { merge: 'continue', shade: true }),
        cell([para('')], 4, { merge: 'continue', shade: true }),
        cell(h('Credit'), 5, { shade: true }),
        cell(h('Marks'), 6, { shade: true }),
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

  // ---------- letterhead ----------
  const letterhead = new Table({
    width: { size: 10466, type: WidthType.DXA },
    columnWidths: [1100, 7766, 1600],
    borders: { top: none, bottom: { style: BorderStyle.SINGLE, size: 12, color: '1F7A3A' }, left: none, right: none, insideHorizontal: none, insideVertical: none },
    rows: [new TableRow({
      children: [
        new TableCell({
          width: { size: 1100, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
          children: [new Paragraph({ children: [new ImageRun({ type: 'png', data: logo, transformation: { width: 46, height: 64 } })] })],
        }),
        new TableCell({
          width: { size: 7766, type: WidthType.DXA }, verticalAlign: VerticalAlign.CENTER,
          children: [
            para('ইম্পেরিয়াল কলেজ অব ইঞ্জিনিয়ারিং', { bold: true, size: 26, center: true }),
            para('রাজশাহী বিশ্ববিদ্যালয় অধিভুক্ত কলেজ · যশোর রোড, বৈকালী, খুলনা-৯০০০।', { size: 18, center: true }),
            para('IMPERIAL COLLEGE OF ENGINEERING', { bold: true, size: 28, center: true }),
            para('Affiliated With University of Rajshahi · Jessore Road Baikaly, Khulna-9000.', { size: 18, center: true }),
          ],
        }),
        new TableCell({
          width: { size: 1600, type: WidthType.DXA }, verticalAlign: VerticalAlign.TOP,
          children: [new Paragraph({ alignment: AlignmentType.RIGHT, children: [run('Code No- 385', { bold: true, size: 18 })] })],
        }),
      ],
    })],
  });

  const doc = new Document({
    creator: 'CSE Department Portal',
    title: `Roll Sheet — ${opts.examLine}`,
    styles: { default: { document: { run: { font: EN_FONT, size: 18 } } } },
    sections: [{
      properties: {
        page: {
          size: { width: 11906, height: 16838 },
          margin: { top: 2050, bottom: 700, left: 720, right: 720, header: 300, footer: 288 },
        },
      },
      headers: { default: new Header({ children: [letterhead] }) },
      footers: {
        default: new Footer({
          children: [para('Web: www.imperial.edu.bd   email: icekhulna@gmail.com   Phone: 041-763509, Cell: 01711383995', { size: 16, center: true })],
        }),
      },
      children: pages.flatMap((blocks, p) => [
        para(opts.degreeLine, { size: 24, center: true, pageBreak: p > 0 }),
        para(`${opts.examLine} (${opts.label})`, { size: 24, center: true, after: 60 }),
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
