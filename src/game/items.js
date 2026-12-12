// Aksesori karakter. Warna kerudung & gamis bebas dipilih; aksesori dibuka dari usaha (bukan acak).
// unlock: { sessions: n } | { rustCleaned: n } | { chapter: id } | {} (langsung tersedia)

export const ACCESSORIES = [
  { id: 'bunga', name: 'Bunga di kerudung', bonus: {}, unlock: {}, only: 'perempuan' },
  { id: 'kacamata', name: 'Kacamata detektif', bonus: { ketelitian: 1 }, unlock: { sessions: 1 } },
  { id: 'tas', name: 'Tas buku catatan', bonus: { bahasa: 1 }, unlock: { sessions: 3 } },
];

export function isUnlocked(item, p) {
  const u = item.unlock;
  if (u.sessions != null && p.sessionsCompleted < u.sessions) return false;
  if (u.rustCleaned != null && p.rustCleaned < u.rustCleaned) return false;
  if (u.chapter && !p.chaptersDone.includes(u.chapter)) return false;
  return true;
}

export const unlockText = (u) =>
  u.sessions ? `Selesaikan ${u.sessions} sesi` : u.rustCleaned ? 'Bersihkan karat 1 kali' : u.chapter ? 'Selesaikan chapter 1' : '';
