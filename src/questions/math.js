// Generator soal Matematika kelas 3 -> 4. Soal tak terbatas, level 1-5.
// Level 1: perkalian 1-5      Level 2: perkalian 1-10
// Level 3: pembagian 1-10     Level 4: soal cerita 1 langkah
// Level 5: pengantar pecahan (bagian dari keseluruhan)

const rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

function distractors(answer, spread = 3) {
  const set = new Set();
  let guard = 0;
  while (set.size < 3 && guard++ < 50) {
    const d = answer + rnd(-spread, spread) || answer + rnd(1, spread + 2);
    if (d !== answer && d > 0) set.add(d);
  }
  return [...set].map(String);
}

const STORY = [
  (a, b) => ({ text: `Ada ${a} rak buku. Tiap rak berisi ${b} kitab. Berapa kitab semuanya?`, ans: a * b }),
  (a, b) => ({ text: `${a * b} kue dibagi rata ke ${a} piring. Berapa kue di tiap piring?`, ans: b }),
  (a, b) => ({ text: `Cea menemukan ${a} kotak petunjuk. Tiap kotak berisi ${b} kartu. Berapa kartu semuanya?`, ans: a * b }),
  (a, b) => ({ text: `${a * b} santri berbaris menjadi ${b} barisan sama panjang. Berapa santri tiap barisan?`, ans: a }),
];

export function makeMathQuestion(level) {
  const id = `mt-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
  const base = { id, subject: 'matematika', level, rtl: false };

  if (level <= 2) {
    const max = level === 1 ? 5 : 10;
    const a = rnd(2, max);
    const b = rnd(2, max);
    const ans = a * b;
    return {
      ...base,
      type: 'angka',
      topic: 'Perkalian',
      prompt: `${a} × ${b} = ?`,
      answer: String(ans),
      hint: `${a} × ${b} artinya ${a} ditambah sebanyak ${b} kali.`,
    };
  }
  if (level === 3) {
    const b = rnd(2, 10);
    const ans = rnd(2, 10);
    return {
      ...base,
      type: 'angka',
      topic: 'Pembagian',
      prompt: `${b * ans} : ${b} = ?`,
      answer: String(ans),
      hint: `Cari angka yang kalau dikali ${b} hasilnya ${b * ans}.`,
    };
  }
  if (level === 4) {
    const s = pick(STORY)(rnd(2, 9), rnd(2, 9));
    return {
      ...base,
      type: 'pilihan',
      topic: 'Soal cerita',
      prompt: s.text,
      answer: String(s.ans),
      options: [String(s.ans), ...distractors(s.ans, 6)],
      hint: 'Pecah jadi kecil: apa yang diketahui? Apa yang ditanya? Dikali atau dibagi?',
    };
  }
  const whole = pick([2, 3, 4, 6, 8]);
  const part = rnd(1, whole - 1);
  return {
    ...base,
    type: 'pilihan',
    topic: 'Pecahan',
    prompt: `Sebuah kue dipotong ${whole} sama besar. Cea mengambil ${part} potong. Bagian yang diambil adalah ...`,
    answer: `${part}/${whole}`,
    options: [`${part}/${whole}`, `${whole}/${part}`, `${Math.max(1, whole - part)}/${whole}`, `${part}/${whole + 1}`].filter(
      (v, i, arr) => arr.indexOf(v) === i
    ),
    hint: 'Angka bawah = jumlah semua potongan. Angka atas = yang diambil.',
  };
}
