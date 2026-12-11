// Content loader: ambil bank soal dari Google Sheet tenant.
// Urutan: Google Sheet (terbaru) -> cache di HP -> soal contoh bawaan.
// Matematika tidak lewat sini; soalnya dibuat oleh generator.

import { tenant } from '../config/tenant.js';
import { parseCsv } from './csv.js';
import arabFallback from '../../content-template/bahasa_arab.csv?raw';
import mutunFallback from '../../content-template/mutun.csv?raw';

const FALLBACK = { bahasa_arab: arabFallback, mutun: mutunFallback };
const SHEET_SUBJECTS = ['bahasa_arab', 'mutun'];
const ARABIC = /[؀-ۿ]/;

const sheetUrl = (tab) =>
  `https://docs.google.com/spreadsheets/d/${tenant.sheetId}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`;

const splitPipe = (s) =>
  (s || '')
    .split('|')
    .map((x) => x.trim())
    .filter(Boolean);

export function normalize(row, subject) {
  // Kolom opsional "aktif": isi "tidak" untuk bait/soal yang belum dipelajari anak.
  if (/^(tidak|no|0|false)$/i.test(row.aktif || '')) return null;
  const type = (row.tipe || 'pilihan').toLowerCase();
  const level = Math.min(5, Math.max(1, Number(row.level) || 1));
  const base = {
    id: row.id || `${subject}-${Math.random().toString(36).slice(2, 8)}`,
    subject,
    level,
    type,
    topic: row.topik || 'Umum',
    prompt: row.pertanyaan || '',
    hint: row.petunjuk || '',
  };
  if (type === 'susun') {
    const pieces = splitPipe(row.jawaban);
    if (pieces.length < 2) return null;
    return { ...base, answer: pieces, rtl: ARABIC.test(row.jawaban) };
  }
  if (!row.jawaban) return null;
  const options = [row.jawaban, ...splitPipe(row.pilihan)];
  return { ...base, answer: row.jawaban, options, rtl: ARABIC.test(row.jawaban) };
}

function rowsToBank(csvText, subject) {
  return parseCsv(csvText)
    .map((r) => normalize(r, subject))
    .filter(Boolean);
}

async function fetchTab(tab) {
  const res = await fetch(sheetUrl(tab), { cache: 'no-store' });
  if (!res.ok) throw new Error(`Sheet tab ${tab}: HTTP ${res.status}`);
  const text = await res.text();
  if (text.trim().startsWith('<')) throw new Error(`Sheet tab ${tab} tidak bisa dibaca (cek akses link)`);
  return text;
}

/**
 * @param storage adapter penyimpanan
 * @param {{force?: boolean}} opts force = abaikan cache, ambil ulang dari Sheet
 * @returns {Promise<{bank: Record<string, object[]>, source: string, errors: string[]}>}
 */
export async function loadContent(storage, { force = false } = {}) {
  const wanted = SHEET_SUBJECTS.filter((s) => tenant.subjects.includes(s));
  const errors = [];
  const cached = force ? null : await storage.load('content-cache');
  const bank = {};
  let source = 'bawaan';

  if (tenant.sheetId) {
    for (const subject of wanted) {
      try {
        const text = await fetchTab(subject);
        const parsed = rowsToBank(text, subject);
        if (parsed.length) {
          bank[subject] = parsed;
          source = 'google-sheet';
        }
      } catch (e) {
        errors.push(e.message);
      }
    }
  }

  for (const subject of wanted) {
    if (bank[subject]) continue;
    if (cached?.bank?.[subject]?.length) {
      bank[subject] = cached.bank[subject];
      if (source === 'bawaan') source = 'cache';
    } else {
      bank[subject] = rowsToBank(FALLBACK[subject], subject);
    }
  }

  if (source === 'google-sheet') {
    await storage.save('content-cache', { bank, savedAt: new Date().toISOString() });
  }
  return { bank, source, errors };
}
