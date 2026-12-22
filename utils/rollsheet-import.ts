'use client';

// Reads student details from an existing RU roll sheet (.docx) or a CSV (e.g. a Google Form's
// responses): roll, session, English and Bangla names, mother's and father's names. Bangla typed in the old Bijoy (SutonnyMJ) font is stored as
// Latin letters; it is converted to Unicode Bangla here, leaving any Unicode parts of a name as they are.

import { convertBijoyToUnicode } from 'bijoy2unicode';
import { parseCsv } from './csv';

export type SheetDetails = { roll: string; session: string | null; name: string | null; name_bn: string | null; mother_name: string | null; father_name: string | null; fromBijoy: boolean };

const BANGLA = /[ঀ-৿]/;
const ROLL = /(?<!\d)(\d{10})\s*(20\d\d\s*-\s*\d\d)/g; // roll and session, sometimes typed together ("22385201012021-22")

// Bangla in the Bijoy font → Unicode. Only the non-Unicode stretches are converted, so a name typed
// half in each ("bvBgv আকতার") comes out whole.
export function bijoyToUnicode(text: string) {
  return text
    .replace(/[^ঀ-৿]+/g, (part) => (/[^\s.,:;'"-]/.test(part) ? convertBijoyToUnicode(part) : part))
    .replace(/ৈ([ক-হড়ঢ়য়]?)ৗ/g, '$1ৌ') // "ˆPŠ" typed for চৌ
    .replace(/লস্ন/g, 'ল্ল') // "jø" is ল্ল in SutonnyMJ
    .replace(/([ক-হড়ঢ়য়](?:্[ক-হড়ঢ়য়])*)র্(?![ক-হড়ঢ়য়])/g, 'র্$1') // reph typed after a vowel sign ("Z~h¨©" → তূর্য্য)
    .normalize('NFC')
    .replace(/[।|]+$/, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function pick(text: string, label: RegExp) {
  const m = text.match(label);
  if (!m) return null;
  return m[1]
    .replace(/[A-Z]{2,5}\s?\d{4}.*$/, '') // a course code glued onto the end of the line
    .replace(/\s+/g, ' ').trim().replace(/^[:\s]+/, '') || null;
}

// Works on the document's paragraphs in reading order, so it handles a table, a sheet whose table was
// lost in conversion, and text where the roll, session and name run together.
export function parseRollSheetHtml(html: string): SheetDetails[] {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const text = [...doc.querySelectorAll('p, li, h1, h2, h3, h4, h5, h6')].map((p) => p.textContent ?? '').join('\n');
  const hits = [...text.matchAll(ROLL)];
  const found = new Map<string, SheetDetails>();
  hits.forEach((m, i) => {
    if (found.has(m[1])) return;
    const block = text.slice(m.index + m[0].length, hits[i + 1]?.index ?? text.length);
    const raw = pick(block, /Name\s*\(In\s+Bangla\)\s*:?\s*([^\n]+?)(?=\s*(?:Mother|Father)(?:['’`]s)?\s*(?:Name)?\s*:|\n|$)/i);
    const fromBijoy = !!raw && /[A-Za-z]/.test(raw);
    const bangla = raw && fromBijoy ? bijoyToUnicode(raw) : raw;
    found.set(m[1], {
      roll: m[1],
      session: m[2].replace(/\s/g, ''),
      name: pick(block, /Name(?:\s+of\s+Student)?\s*:\s*([^\n]+?)(?=\s*Name\s*\(In\s|\n|$)/i),
      name_bn: bangla && BANGLA.test(bangla) ? bangla : null,
      mother_name: pick(block, /Mother(?:['’`]s)?(?:\s+Name)?\s*:\s*([^\n]+?)(?=\s*Father|\n|$)/i),
      father_name: pick(block, /Father(?:['’`]s)?(?:\s+Name)?\s*:\s*([^\n]+?)(?=\s*Mother|\n|$)/i),
      fromBijoy,
    });
  });
  return [...found.values()];
}

// ---------- CSV (Google Form responses, a spreadsheet saved as CSV) ----------
// Columns are found by their headings, in any order and with any extra columns (timestamp, college
// roll…): the RU roll ("ru roll", "RU ID", "roll"), the English name ("name (in english)", "name"), the
// Bangla name ("name (in bangla)", "বাংলা"), and optionally mother's / father's name and session. A
// roll that appears twice (a form sent again) keeps the last row.

const tidy = (text: string | undefined) => (text ?? '').replace(/\s+/g, ' ').trim();
// "মো:আকাশ" / "মোসা: জান্নাতী" — a colon typed for the Bangla visarga (ঃ).
const tidyBangla = (text: string) => tidy(text.replace(/([\u0980-\u09FF])\s*:\s*/g, '$1ঃ ').replace(/ঃ\s*$/, 'ঃ'));

export type CsvSkipped = { line: number; roll: string; name: string };

export function parseDetailsCsv(text: string): { rows: SheetDetails[]; skipped: CsvSkipped[] } {
  const table = parseCsv(text.replace(/^\uFEFF/, ''));
  if (table.length < 2) throw new Error('This CSV has no rows under its heading.');
  const heads = table[0].map((h) => h.toLowerCase().replace(/\s+/g, ' ').trim());
  const find = (test: (h: string) => boolean) => heads.findIndex(test);
  const isBangla = (h: string) => /bangla|bengali|বাংলা/.test(h);
  const mother = find((h) => /mother/.test(h));
  const father = find((h) => /father/.test(h));
  const session = find((h) => /session/.test(h));
  const bangla = find((h) => isBangla(h) && !/mother|father/.test(h));
  const english = find((h) => /name/.test(h) && !isBangla(h) && !/mother|father/.test(h));
  let roll = find((h) => /\bru\b/.test(h) && /roll|id/.test(h));
  // No "RU" heading: the column whose values are 10-digit RU rolls.
  if (roll < 0) roll = heads.findIndex((_, c) => table.slice(1).filter((r) => /^\d{10}$/.test(tidy(r[c]))).length > (table.length - 1) / 2);
  if (roll < 0) throw new Error('No RU roll column found. Give it a heading such as "RU roll".');
  if (bangla < 0 && mother < 0 && father < 0 && session < 0) {
    throw new Error('No Bangla name column found. Give it a heading such as "Name (in Bangla)".');
  }

  const found = new Map<string, SheetDetails>();
  const skipped: CsvSkipped[] = [];
  table.slice(1).forEach((r, i) => {
    const ru = tidy(r[roll]).replace(/\s/g, '');
    const name = english >= 0 ? tidy(r[english]) : '';
    if (!/^\d{10}$/.test(ru)) return skipped.push({ line: i + 2, roll: ru, name });
    const bn = bangla >= 0 ? tidyBangla(r[bangla] ?? '') : '';
    const ses = session >= 0 ? tidy(r[session]).replace(/\s/g, '') : '';
    found.set(ru, {
      roll: ru,
      session: /^20\d\d-\d\d$/.test(ses) ? ses : null,
      name: name || null,
      name_bn: BANGLA.test(bn) ? bn : null,
      mother_name: mother >= 0 ? tidy(r[mother]) || null : null,
      father_name: father >= 0 ? tidy(r[father]) || null : null,
      fromBijoy: false,
    });
  });
  return { rows: [...found.values()], skipped };
}

export async function readRollSheetFile(file: File): Promise<{ rows: SheetDetails[]; skipped: CsvSkipped[] }> {
  const lower = file.name.toLowerCase();
  if (lower.endsWith('.csv')) return parseDetailsCsv(await file.text());
  if (!lower.endsWith('.docx')) {
    throw new Error('Please upload a .docx roll sheet or a .csv file. For an old .doc file, open it in Word and use "Save As → Word Document (.docx)" first.');
  }
  const mammoth = await import('mammoth');
  const { value } = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() });
  return { rows: parseRollSheetHtml(value), skipped: [] };
}
