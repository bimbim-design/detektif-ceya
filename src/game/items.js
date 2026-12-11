// Item kostum. Didapat dari usaha (bukan acak), memberi bonus stat kecil.
// unlock: { sessions: n } = setelah n sesi selesai, { streakDays: n }, { rustCleaned: n }, { chapter: id }

export const SLOTS = ['baju', 'kerudung', 'kacamata', 'sepatu', 'tas'];

export const ITEMS = [
  { id: 'gamis-lavender', slot: 'baju', name: 'Gamis lavender', color: '#c9b6e4', bonus: {}, unlock: { sessions: 0 } },
  { id: 'gamis-mint', slot: 'baju', name: 'Gamis mint', color: '#bfe3d6', bonus: { fokus: 1 }, unlock: { sessions: 2 } },
  { id: 'gamis-peach', slot: 'baju', name: 'Gamis peach bunga', color: '#f7cdb8', bonus: { ketelitian: 1 }, unlock: { sessions: 4 } },
  { id: 'kerudung-pink', slot: 'kerudung', name: 'Kerudung pink', color: '#f3c4d6', bonus: {}, unlock: { sessions: 0 } },
  { id: 'kerudung-bunga', slot: 'kerudung', name: 'Kerudung bunga', color: '#fbe2ea', flower: true, bonus: { hafalan: 1 }, unlock: { sessions: 3 } },
  { id: 'kacamata-bulat', slot: 'kacamata', name: 'Kacamata detektif', color: '#8a6fb0', bonus: { ketelitian: 1 }, unlock: { sessions: 1 } },
  { id: 'sepatu-putih', slot: 'sepatu', name: 'Sepatu putih', color: '#ffffff', bonus: {}, unlock: { sessions: 0 } },
  { id: 'sepatu-lari', slot: 'sepatu', name: 'Sepatu cepat', color: '#a9cbe8', bonus: { fokus: 1 }, unlock: { streakDays: 3 } },
  { id: 'tas-catatan', slot: 'tas', name: 'Tas buku catatan', color: '#e8d3a9', bonus: { bahasa: 1 }, unlock: { rustCleaned: 1 } },
  { id: 'tas-kaca-pembesar', slot: 'tas', name: 'Tas kaca pembesar', color: '#d7c0f0', bonus: { hitung: 1 }, unlock: { chapter: 'ch1' } },
];

export const itemById = (id) => ITEMS.find((i) => i.id === id);

export function isUnlocked(item, s) {
  const u = item.unlock;
  if (u.sessions != null && s.sessionsCompleted < u.sessions) return false;
  if (u.streakDays != null && s.streakDays < u.streakDays) return false;
  if (u.rustCleaned != null && s.rustCleaned < u.rustCleaned) return false;
  if (u.chapter && !s.chaptersDone.includes(u.chapter)) return false;
  return true;
}

export const unlockText = (u) =>
  u.sessions != null && u.sessions > 0
    ? `Selesaikan ${u.sessions} sesi`
    : u.streakDays
      ? `Main ${u.streakDays} hari berturut-turut`
      : u.rustCleaned
        ? 'Bersihkan karat 1 kali'
        : u.chapter
          ? 'Selesaikan chapter 1'
          : '';
