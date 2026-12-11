# Template bank soal (Google Sheet)

Satu file CSV = satu **tab** di Google Sheet. Nama tab harus sama persis dengan nama file tanpa `.csv`:

| Tab | Isi |
| --- | --- |
| `bahasa_arab` | Mufradat dan kalimat pendek dari buku sekolah |
| `mutun` | Matan yang sedang dihafal (diketik dari kitab sekolah, dicek ulang) |

Matematika **tidak perlu** tab: soalnya dibuat otomatis oleh kode.

## Kolom

| Kolom | Isi |
| --- | --- |
| `id` | Kode unik, contoh `ar-013` |
| `level` | 1 (paling mudah) sampai 5 |
| `tipe` | `pilihan`, `susun`, atau `lengkapi` |
| `topik` | Nama topik, dipakai di laporan orang tua dan sistem "karat" |
| `pertanyaan` | Teks soal. Untuk `lengkapi`, tulis `___` di bagian yang kosong |
| `jawaban` | Jawaban benar. Untuk `susun`, potongan dalam urutan benar dipisah `|` |
| `pilihan` | Jawaban pengecoh dipisah `|` (untuk `pilihan` dan `lengkapi`) |
| `petunjuk` | Petunjuk yang muncul di mode Rumah |
| `aktif` | `ya` atau `tidak`. Soal `tidak` tidak dimunculkan (untuk bait yang belum dipelajari) |

## Tab `mutun`: Tuhfatul Athfal

Tab ini sudah berisi 61 bait *Tuhfatul Athfal* karya Syekh Sulaiman al-Jamzuri, masing-masing jadi 3 soal:

- **Level 1, `pilihan`**: diberi separuh pertama bait, pilih lanjutannya
- **Level 2, `susun`**: susun 4 potongan bait
- **Level 3, `lengkapi`**: isi satu kata yang hilang

Teks diambil dari edisi Shamela/OpenITI (bersama syarah Syekh Ali Muhammad adh-Dhabba') **tanpa harakat**. Cocokkan dengan kitab sekolah dan tambahkan harakat bila perlu.
Bawaannya hanya bab Mukadimah dan Nun sukun & tanwin yang `aktif = ya`. Ubah ke `ya` seiring hafalan anak bertambah.

## Cara pakai

1. Buat Google Sheet baru dengan akun Google proyek.
2. File → Impor → Upload CSV → "Sisipkan sheet baru". Ulangi untuk tiap file, lalu ganti nama tab sesuai tabel di atas.
3. Bagikan → "Siapa saja yang memiliki link" → Viewer.
4. Salin ID Sheet dari URL (`docs.google.com/spreadsheets/d/<ID>/edit`) ke env `VITE_SHEET_ID`.
5. Setelah mengubah soal, buka Halaman Orang Tua → "Muat ulang bank soal".

Jangan pakai koma di dalam sel kecuali selnya diberi tanda kutip (Google Sheet melakukannya otomatis saat ekspor).
