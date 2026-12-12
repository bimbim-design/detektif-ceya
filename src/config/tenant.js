// Semua yang membedakan satu tenant dengan tenant lain ada di sini.
// Nilainya dibaca dari environment variable (lihat .env.example).
// Tenant baru = project Vercel baru + env baru. Kode tidak diubah.

const env = import.meta.env;

const list = (v, fallback) =>
  (v || fallback)
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export const tenant = Object.freeze({
  id: env.VITE_TENANT_ID || 'demo',
  appName: env.VITE_APP_NAME || 'Lupi',
  playerName: env.VITE_PLAYER_NAME || 'Cilik',
  sheetId: env.VITE_SHEET_ID || '',
  subjects: list(env.VITE_SUBJECTS, 'matematika,bahasa_arab,mutun'),
  storage: env.VITE_STORAGE || 'local',
  theme: env.VITE_THEME || 'pastel',
});

// Pengaturan bawaan yang bisa diubah orang tua dari halaman orang tua.
export const defaultSettings = Object.freeze({
  sessionsPerDay: 2,
  minLevel: 1,
  maxLevel: 5,
  sound: true,
  narasi: true,
  modeTenang: false,
  modeFokus: false,
  kunciTingkat: false,
});

export const SUBJECT_LABEL = {
  matematika: 'Matematika',
  bahasa_arab: 'Bahasa Arab',
  mutun: 'Dirosah Mutun',
};
