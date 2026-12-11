// Disiapkan untuk MVP 2 (login orang tua, banyak profil anak, sinkron antar HP).
// Cara mengaktifkan nanti:
//   1. npm install firebase
//   2. Buat project Firebase dengan akun Google proyek, aktifkan Auth (Google) + Firestore
//   3. Isi env VITE_FIREBASE_* dan ubah VITE_STORAGE=firebase
//   4. Implementasikan fungsi di bawah dengan antarmuka yang sama seperti local.js
//      (dokumen Firestore: tenants/{tenantId}/families/{uid}/kv/{key})
// Bagian lain app tidak perlu diubah.

export function createFirebaseStorage() {
  const notYet = async () => {
    throw new Error('Penyimpanan Firebase belum diaktifkan (rencana MVP 2). Pakai VITE_STORAGE=local.');
  };
  return { kind: 'firebase', load: notYet, save: notYet, remove: notYet, exportAll: notYet, importAll: notYet };
}
