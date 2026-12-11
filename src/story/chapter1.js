// Chapter 1: Misteri Kitab yang Hilang di Perpustakaan Madrasah.
// Tidak horor, tanpa sihir, tanpa penjahat menakutkan.
// Format data sengaja sederhana supaya chapter berikutnya tinggal menambah file sejenis.
// `{nama}` diganti nama pemain dari config tenant.

export const chapter1 = {
  id: 'ch1',
  title: 'Misteri Kitab yang Hilang',
  sessions: [
    {
      title: 'Kitab Ustadzah Hilang!',
      intro: [
        'Assalamu’alaikum, Detektif {nama}!',
        'Kitab catatan Ustadzah Aisyah hilang dari meja perpustakaan. Besok ujian, dan kitab itu berisi daftar soalnya.',
        'Ayo kumpulkan petunjuk. Satu misi selesai = satu petunjuk.',
      ],
      missions: [
        { subject: 'matematika', count: 4, clue: 'Ada jejak sepatu kecil berlumpur menuju rak paling belakang.' },
        { subject: 'bahasa_arab', count: 3, clue: 'Di lantai ada kertas bertuliskan كِتَابٌ (kitab) dengan tinta biru.' },
        { subject: 'mutun', count: 3, clue: 'Rak belakang ternyata sudah lama rusak dan miring.' },
      ],
      cliff: 'Tunggu... siapa yang punya tinta biru di madrasah ini?',
    },
    {
      title: 'Tinta Biru',
      intro: ['Hanya tiga orang yang memakai tinta biru: Pak Umar penjaga perpustakaan, Kak Hafsah, dan Bilal.', 'Kita periksa satu per satu dengan teliti.'],
      missions: [
        { subject: 'bahasa_arab', count: 3, clue: 'Pak Umar mencatat: "Pagi ini saya membersihkan rak belakang."' },
        { subject: 'matematika', count: 4, clue: 'Jadwal piket menunjukkan Bilal datang paling pagi.' },
        { subject: 'mutun', count: 3, clue: 'Kak Hafsah sedang menghafal di masjid sepanjang pagi.' },
      ],
      cliff: 'Pak Umar membersihkan rak... tapi kenapa kitabnya tidak ada di sana?',
    },
    {
      title: 'Gembok Angka',
      intro: ['Di gudang ada lemari dengan gembok angka.', 'Pecahkan soal untuk membuka gemboknya.'],
      missions: [
        { subject: 'matematika', count: 5, clue: 'Di dalam lemari ada lem kayu dan kertas sampul baru.' },
        { subject: 'bahasa_arab', count: 3, clue: 'Ada catatan: "Perbaiki sampul yang sobek."' },
        { subject: 'mutun', count: 3, clue: 'Di balik catatan ada potongan matan yang biasa dihafal santri.' },
      ],
      cliff: 'Sampul yang sobek? Kitab siapa yang sampulnya sobek?',
    },
    {
      title: 'Saksi di Halaman',
      intro: ['Bilal bercerita kalau tadi pagi ia melihat sesuatu jatuh dari rak.', 'Dengarkan baik-baik, jangan buru-buru menyimpulkan.'],
      missions: [
        { subject: 'mutun', count: 3, clue: 'Bilal melihat sebuah kitab jatuh saat rak miring.' },
        { subject: 'matematika', count: 4, clue: 'Bilal memberikan kitab itu kepada orang dewasa terdekat.' },
        { subject: 'bahasa_arab', count: 3, clue: 'Orang dewasa terdekat saat itu sedang membawa sapu.' },
      ],
      cliff: 'Siapa yang membawa sapu pagi itu?',
    },
    {
      title: 'Saatnya Menyimpulkan',
      intro: ['Semua petunjuk sudah terkumpul.', 'Detektif hebat membaca ulang petunjuknya sebelum menjawab. Siap?'],
      missions: [
        { subject: 'matematika', count: 4, clue: 'Petunjuk terakhir: kitab yang sampulnya sobek butuh diperbaiki dulu.' },
        { subject: 'bahasa_arab', count: 3, clue: 'Kitab yang sudah rapi biasanya disimpan di meja penjaga perpustakaan.' },
      ],
      deduction: {
        question: 'Jadi, apa yang sebenarnya terjadi pada kitab Ustadzah?',
        options: [
          { text: 'Bilal menyembunyikannya supaya ujian batal.', correct: false, reply: 'Bilal justru menolong mengambil kitab yang jatuh. Coba baca lagi petunjuknya.' },
          { text: 'Pak Umar menyimpannya untuk diperbaiki karena sampulnya sobek saat jatuh dari rak miring.', correct: true, reply: 'MasyaAllah, tepat! Tidak ada yang mencuri. Kitabnya sedang diperbaiki dan ada di meja Pak Umar.' },
          { text: 'Kak Hafsah membawanya ke masjid.', correct: false, reply: 'Kak Hafsah sedang menghafal di masjid dan tidak memegang kitab itu. Coba lagi.' },
        ],
      },
      cliff: 'Kasus selesai! Ustadzah Aisyah berterima kasih. Chapter berikutnya segera datang...',
    },
  ],
};
