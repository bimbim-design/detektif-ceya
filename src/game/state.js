// State permainan + aturan progres (level adaptif, stat, karat, tangga kondisi).
// Semua simpan/muat lewat storage adapter.

import { defaultSettings, tenant } from '../config/tenant.js';
import { ACCESSORIES, isUnlocked } from './items.js';
import { DEFAULT_LOOK } from '../ui/art.js';
import { today } from '../ui/dom.js';

export const CONDITIONS = [
  { id: 'rumah', name: 'Rumah', desc: 'Petunjuk lengkap, tanpa batas waktu', hints: 'auto', timer: false, distraction: false, examMode: false },
  { id: 'perpustakaan', name: 'Perpustakaan', desc: 'Petunjuk dikurangi, ada gangguan kecil', hints: 'button', timer: false, distraction: true, examMode: false },
  { id: 'kelas', name: 'Kelas', desc: 'Tanpa petunjuk, ada batas waktu longgar', hints: 'none', timer: true, distraction: true, examMode: false },
  { id: 'ujian', name: 'Misi Ujian', desc: 'Seperti lembar soal: hasil dilihat di akhir', hints: 'none', timer: true, distraction: false, examMode: true },
];

const RUST_DAYS = 3;
const blank = () => ({
  version: 1,
  settings: { ...defaultSettings },
  chapterId: 'ch1',
  sessionIndex: 0,
  clues: [],
  chaptersDone: [],
  ladder: 0,
  levels: Object.fromEntries(tenant.subjects.map((s) => [s, 1])),
  history: [],
  sessions: [],
  lastPracticed: {},
  rustCleaned: 0,
  jurus: { napas: 0, lewati: 0, pecah: 0 },
  look: { ...DEFAULT_LOOK },
  onboarded: false,
  playDays: [],
});

export async function loadState(storage) {
  const saved = await storage.load('state');
  const s = { ...blank(), ...(saved || {}) };
  s.settings = { ...defaultSettings, ...(s.settings || {}) };
  s.look = { ...DEFAULT_LOOK, ...(s.look || {}) };
  delete s.equipped; // sistem kostum lama
  for (const subj of tenant.subjects) if (!s.levels[subj]) s.levels[subj] = 1;
  return s;
}

export const saveState = (storage, s) => storage.save('state', s);

// ---------- turunan ----------

export function sessionsToday(s) {
  return s.sessions.filter((x) => x.date === today() && x.completed).length;
}

export function streakDays(s) {
  const days = new Set(s.playDays);
  let n = 0;
  const d = new Date();
  while (days.has(d.toISOString().slice(0, 10))) {
    n++;
    d.setDate(d.getDate() - 1);
  }
  return n;
}

export function progressSummary(s) {
  return {
    sessionsCompleted: s.sessions.filter((x) => x.completed).length,
    streakDays: streakDays(s),
    rustCleaned: s.rustCleaned,
    chaptersDone: s.chaptersDone,
  };
}

export function unlockedAccessories(s) {
  const p = progressSummary(s);
  return ACCESSORIES.filter((i) => isUnlocked(i, p)).map((i) => i.id);
}

const statLevel = (points) => 1 + Math.floor(Math.sqrt(Math.max(0, points)));

export function stats(s) {
  const h = s.history.filter((a) => !a.skipped);
  const correct = (subj) => h.filter((a) => a.subject === subj && a.correct).length;
  const base = {
    fokus: statLevel(s.sessions.filter((x) => x.completed).length * 2),
    ketelitian: statLevel(h.filter((a) => a.correct && a.ms >= 2500).length / 2),
    hitung: statLevel(correct('matematika') / 2),
    bahasa: statLevel(correct('bahasa_arab') / 2),
    hafalan: statLevel(correct('mutun') / 2),
  };
  const bonus = {};
  for (const it of ACCESSORIES) {
    if (!s.look?.[it.id]) continue;
    for (const [k, v] of Object.entries(it.bonus)) bonus[k] = (bonus[k] || 0) + v;
  }
  return Object.fromEntries(Object.entries(base).map(([k, v]) => [k, { base: v, bonus: bonus[k] || 0 }]));
}

const topicKey = (subject, topic) => `${subject}::${topic}`;

export function rustyTopics(s) {
  const now = Date.now();
  return Object.entries(s.lastPracticed)
    .filter(([, iso]) => (now - Date.parse(iso)) / 864e5 >= RUST_DAYS)
    .map(([key, iso]) => {
      const [subject, topic] = key.split('::');
      return { subject, topic, since: iso };
    });
}

// ---------- perubahan state ----------

/** Level adaptif per mapel: naik setelah 4 benar beruntun, turun setelah 2 salah beruntun. */
export function adapt(s, subject, streak) {
  const { minLevel, maxLevel } = s.settings;
  const cur = s.levels[subject] || 1;
  if (streak >= 4) s.levels[subject] = Math.min(maxLevel, cur + 1);
  if (streak <= -2) s.levels[subject] = Math.max(minLevel, cur - 1);
  s.levels[subject] = Math.min(maxLevel, Math.max(minLevel, s.levels[subject]));
}

export function recordAnswer(s, a) {
  s.history.push(a);
  if (s.history.length > 1500) s.history = s.history.slice(-1500); // batas ukuran dokumen cloud
  if (!a.skipped) {
    const key = topicKey(a.subject, a.topic);
    const wasRusty = s.lastPracticed[key] && (Date.now() - Date.parse(s.lastPracticed[key])) / 864e5 >= RUST_DAYS;
    if (wasRusty && a.correct) s.rustCleaned += 1;
    s.lastPracticed[key] = new Date().toISOString();
  }
}

/** Tangga kondisi naik jika 2 sesi terakhir di kondisi sekarang akurasinya >= 80%. */
// Kondisi bawaan untuk semua anak: koreksi 3 tahap, tanpa gangguan, tanpa batas waktu.
export const NORMAL = { id: 'normal', name: 'Normal', desc: 'Koreksi bertahap, tanpa gangguan, tanpa batas waktu', hints: 'auto', timer: false, distraction: false, examMode: false };

/** Kondisi sesi ini: mode latihan fokus (opsional, dinyalakan orang tua) memakai tangga kondisi. */
export const currentCondition = (s) => (s.settings.modeFokus ? CONDITIONS[s.ladder] || CONDITIONS[0] : NORMAL);

/**
 * Tangga mode fokus (tidak terlihat anak):
 * naik kalau 2 sesi terakhir di tingkat itu >= 80%, turun kalau 2 sesi terakhir < 50%.
 * Tidak bergerak kalau orang tua mengunci tingkatnya.
 */
export function moveLadder(s) {
  if (!s.settings.modeFokus || s.settings.kunciTingkat) return 0;
  const recent = s.sessions.filter((x) => x.completed && x.condition === CONDITIONS[s.ladder].id).slice(-2);
  if (recent.length < 2) return 0;
  if (recent.every((x) => x.accuracy >= 0.8) && s.ladder < CONDITIONS.length - 1) {
    s.ladder += 1;
    return 1;
  }
  if (recent.every((x) => x.accuracy < 0.5) && s.ladder > 0) {
    s.ladder -= 1;
    return -1;
  }
  return 0;
}

export function finishSession(s, summary) {
  s.sessions.push(summary);
  if (!s.playDays.includes(summary.date)) s.playDays.push(summary.date);
  return moveLadder(s);
}
