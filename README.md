# Detektif — game belajar fokus (MVP 1)

Game detektif di HP untuk melatih anak mengerjakan soal Matematika, Bahasa Arab, dan Dirosah Mutun dalam kondisi yang makin mirip sekolah. Satu kode bisa dipakai banyak tenant (keluarga atau sekolah) cukup dengan beda environment variable.

## Jalankan di laptop

```bash
npm install
cp .env.example .env.local   # isi nama anak dll.
npm run dev                   # buka URL "Network" di HP yang satu WiFi
```

## Deploy (sekali saja, sekitar 1 jam)

1. **Akun Google proyek** — buat akun Google baru khusus proyek ini.
2. **Google Sheet bank soal** — lihat `content-template/README.md`. Bagikan Sheet ke "Siapa saja yang memiliki link" sebagai Viewer, lalu salin ID-nya.
3. **GitHub** — buat repo baru di akun `bimbim-design` (misalnya `detektif`), upload semua isi folder ini kecuali `node_modules` dan `dist`.
4. **Vercel** — Add New Project → Import repo tadi → isi Environment Variables sesuai `.env.example` → Deploy.
5. **HP anak** — buka URL Vercel di Chrome → menu ⋮ → "Tambahkan ke layar utama". Buka "Halaman orang tua" untuk membuat PIN.

## Tenant baru (keluarga/sekolah lain)

Kode tidak diubah. Cukup:

1. Duplikat Google Sheet → isi soal tenant itu → salin ID-nya.
2. Vercel → Add New Project → import **repo yang sama** → isi env berbeda (`VITE_TENANT_ID`, `VITE_APP_NAME`, `VITE_PLAYER_NAME`, `VITE_SHEET_ID`, `VITE_THEME`).
3. Deploy. Setiap `git push` otomatis memperbarui semua tenant.

## Struktur

```
src/
  config/tenant.js      semua pembeda tenant (dibaca dari env)
  storage/              adapter penyimpanan: local.js (MVP 1), firebase.js (MVP 2)
  content/loader.js     ambil soal dari Google Sheet → cache → soal bawaan
  questions/math.js     generator soal Matematika level 1–5
  questions/pick.js     pilih soal: utamakan topik berkarat
  game/state.js         level adaptif, stat, karat, tangga kondisi
  game/items.js         kostum & bonus stat
  story/chapter1.js     cerita chapter 1 (tambah chapter = tambah file sejenis)
  screens/              home, session, board, wardrobe, parent
content-template/       CSV untuk diimpor ke Google Sheet
```

## Aturan konten

- Tanpa musik (hanya efek suara pendek), tanpa sihir/mantra, tanpa horor.
- Tanpa gacha atau pembelian dalam game; kostum didapat dari usaha.
- Teks matan diketik dan dicek orang tua dari kitab sekolah, tidak dibuat oleh AI.

## Rencana MVP 2

Aktifkan `src/storage/firebase.js` (login Google orang tua, beberapa profil anak, sinkron antar HP). Bagian lain tidak perlu diubah.
