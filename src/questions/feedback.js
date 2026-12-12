// Koreksi 3 tahap saat jawaban salah.
//   tahap 1: tunjukkan letak salahnya (satu kalimat)          -> coba lagi
//   tahap 2: gambar bantu / bantuan cara berpikir              -> coba lagi
//   tahap 3: cara lengkap langkah demi langkah + jawabannya    -> lanjut (soal mirip diulang nanti)
// `code` = jenis kesalahan, dicatat untuk laporan pola kesalahan di halaman orang tua.

const AR = /[؀-ۿ]/;
const ARRUN = /[؀-ۿ][؀-ۿ\s]*[؀-ۿ]|[؀-ۿ]/;
const num = (v) => (v == null || v === '' ? NaN : Number(String(v).trim()));
const rev = (n) => Number(String(n).split('').reverse().join(''));

export const ERROR_LABEL = {
  'tambah-bukan-kali': 'Menjumlahkan padahal harusnya mengalikan',
  'selisih-kelompok': 'Kurang/lebih satu kelompok saat mengalikan',
  'angka-terbalik': 'Urutan angka terbalik',
  'kurang-bukan-bagi': 'Mengurangi padahal harusnya membagi',
  'kali-bukan-bagi': 'Mengalikan padahal harusnya membagi',
  'bagi-meleset': 'Hasil pembagian meleset sedikit',
  'pecahan-terbalik': 'Angka atas & bawah pecahan tertukar',
  'pecahan-sisa': 'Menulis bagian sisa, bukan yang diambil',
  'pecahan-penyebut': 'Salah menghitung jumlah semua potongan',
  'arti-tertukar': 'Arti kata tertukar dengan kata lain',
  'urutan-susun': 'Urutan kalimat/bait belum tepat',
  'bait-lain': 'Memilih potongan dari bait lain',
  hitung: 'Salah hitung',
  lain: 'Lainnya',
};

// ---------- gambar bantu ----------
function groupsSvg(groups, each, colorIdx = 0) {
  const COLORS = ['#12A4F5', '#FF5DA2', '#3CC26B', '#F7630C'];
  const c = COLORS[colorIdx % COLORS.length];
  const perRow = groups <= 5 ? groups : Math.ceil(groups / 2);
  const rows = Math.ceil(groups / perRow);
  const dot = each > 9 ? 7 : 9;
  const cols = Math.min(each, 5);
  const boxW = cols * (dot * 2 + 3) + 12;
  const boxH = Math.ceil(each / 5) * (dot * 2 + 3) + 12;
  const W = perRow * (boxW + 8);
  const H = rows * (boxH + 8);
  let out = '';
  for (let g = 0; g < groups; g++) {
    const gx = (g % perRow) * (boxW + 8);
    const gy = Math.floor(g / perRow) * (boxH + 8);
    out += `<rect x="${gx}" y="${gy}" width="${boxW}" height="${boxH}" rx="10" fill="#fff" stroke="${c}" stroke-width="2.5"/>`;
    for (let d = 0; d < each; d++) {
      const cx = gx + 6 + (d % 5) * (dot * 2 + 3) + dot + 1;
      const cy = gy + 6 + Math.floor(d / 5) * (dot * 2 + 3) + dot + 1;
      out += `<circle cx="${cx}" cy="${cy}" r="${dot}" fill="${c}"/>`;
    }
  }
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="max-height:170px" role="img" aria-label="${groups} kelompok, masing-masing ${each}">${out}</svg>`;
}

function fractionSvg(part, whole) {
  const W = 300;
  const seg = W / whole;
  let out = '';
  for (let i = 0; i < whole; i++) {
    out += `<rect x="${i * seg + 2}" y="2" width="${seg - 4}" height="56" rx="8" fill="${i < part ? '#FF5DA2' : '#fff'}" stroke="#1C3D8F" stroke-width="2.5"/>`;
  }
  return `<svg viewBox="0 0 ${W} 60" width="100%" role="img" aria-label="${part} dari ${whole} potong diwarnai">${out}</svg>`;
}

function skipLine(step, upto, highlightLast = true) {
  const items = [];
  for (let v = step; v <= upto; v += step) items.push(v);
  return `<div class="skipline">${items.map((v, i) => `<span class="${highlightLast && i === items.length - 1 ? 'on' : ''}">${v}</span>`).join('')}</div>`;
}

// ---------- matematika ----------
function mathFeedback(q, given) {
  const m = q.meta || {};
  const g = num(given);
  const ans = num(q.answer);
  const out = { code: 'hitung', where: 'Coba hitung pelan-pelan sekali lagi, ya.', visual: '', solution: '' };

  if (m.op === 'mul') {
    const { a, b } = m;
    if (g === a + b) Object.assign(out, { code: 'tambah-bukan-kali', where: `Sepertinya kamu menjumlahkan (${a} + ${b}). Tanda × artinya kelompok, bukan tambah.` });
    else if (g === ans - b || g === ans + b || g === ans - a || g === ans + a) Object.assign(out, { code: 'selisih-kelompok', where: 'Hampir! Sepertinya kurang atau lebih satu kelompok.' });
    else if (ans > 9 && g === rev(ans)) Object.assign(out, { code: 'angka-terbalik', where: 'Hampir! Angkanya terbalik. Cek lagi urutan puluhan dan satuannya.' });
    else if (Math.abs(g - ans) <= 3) out.where = 'Hampir! Hitunganmu meleset sedikit.';
    const unit = m.unit ? ` ${m.unit}` : '';
    out.visual = a * b <= 60 ? groupsSvg(a, b) : '';
    out.visualText = m.group ? `${a} ${m.group}, masing-masing isinya ${b}${unit}. Hitung semuanya.` : `${a} kelompok, masing-masing isinya ${b}. Hitung semua titiknya.`;
    out.solution = `Hitung lompat ${b} sebanyak ${a} kali:`;
    out.solutionVisual = skipLine(b, ans);
    out.answerText = `${a} × ${b} = ${ans}`;
    return out;
  }
  if (m.op === 'div') {
    const { total, by } = m;
    if (g === total - by) Object.assign(out, { code: 'kurang-bukan-bagi', where: `Sepertinya kamu mengurangi (${total} − ${by}). Tanda : artinya dibagi rata.` });
    else if (g === total * by) Object.assign(out, { code: 'kali-bukan-bagi', where: 'Sepertinya kamu mengalikan. Kalau dibagi, hasilnya jadi lebih kecil.' });
    else if (Math.abs(g - ans) === 1) Object.assign(out, { code: 'bagi-meleset', where: `Hampir! Coba cek: ${by} × ${g} = ${by * g}, bukan ${total}.` });
    const unit = m.unit ? ` ${m.unit}` : '';
    out.visual = total <= 60 ? groupsSvg(by, ans, 2) : '';
    out.visualText = m.group ? `${total}${unit} dibagi rata ke ${by} ${m.group}. Tiap ${m.group} dapat sama banyak.` : `${total} titik dibagi rata ke ${by} kotak. Berapa titik di tiap kotak?`;
    out.solution = `Pembagian itu kebalikan perkalian. ${by} × berapa = ${total}? Hitung lompat ${by}:`;
    out.solutionVisual = skipLine(by, total);
    out.answerText = `${total} : ${by} = ${ans}`;
    return out;
  }
  if (m.op === 'frac') {
    const { part, whole } = m;
    const gv = String(given);
    if (gv === `${whole}/${part}`) Object.assign(out, { code: 'pecahan-terbalik', where: 'Angka atas dan bawahnya tertukar.' });
    else if (gv === `${whole - part}/${whole}`) Object.assign(out, { code: 'pecahan-sisa', where: 'Itu bagian yang tersisa, bukan yang diambil.' });
    else if (gv.startsWith(`${part}/`)) Object.assign(out, { code: 'pecahan-penyebut', where: 'Angka atasnya sudah benar. Cek lagi jumlah semua potongan.' });
    out.visual = fractionSvg(part, whole);
    out.visualText = `Kuenya ${whole} potong. Yang berwarna pink (${part} potong) yang diambil.`;
    out.solution = `Angka bawah = semua potongan (${whole}). Angka atas = yang diambil (${part}).`;
    out.solutionVisual = fractionSvg(part, whole);
    out.answerText = `${part}/${whole}`;
    return out;
  }
  out.answerText = String(q.answer);
  return out;
}

// ---------- susun (kalimat Arab / bait matan) ----------
function susunFeedback(q, given) {
  const ok = (given || []).map((p, i) => p === q.answer[i]);
  const right = ok.filter(Boolean).length;
  return {
    code: 'urutan-susun',
    where: right ? `${right} potongan sudah di tempat yang benar (hijau). Perbaiki yang oranye.` : 'Potongan pertamanya belum tepat. Mulai dari awal kalimat.',
    marks: ok,
    visualText: `Potongan pertama: ${q.answer[0]}`,
    solution: 'Urutan yang benar:',
    answerText: q.answer.join(' '),
  };
}

// ---------- pilihan / lengkapi (Bahasa Arab, Mutun) ----------
function meaningOf(chosen, bank, subject) {
  const rows = bank?.[subject] || [];
  const row = rows.find((r) => r.type !== 'susun' && r.answer === chosen);
  if (!row) return null;
  if (AR.test(chosen)) {
    const m = row.prompt.match(/untuk (.+?) adalah/i);
    return m ? m[1] : null;
  }
  const m = row.prompt.match(ARRUN);
  return m ? m[0].trim() : null;
}

function choiceFeedback(q, given, bank) {
  const out = { code: 'lain', where: 'Baca soalnya pelan-pelan sekali lagi, ya.', visualText: q.hint || '', solution: '', answerText: String(q.answer) };
  if (q.subject === 'bahasa_arab') {
    const meaning = meaningOf(given, bank, q.subject);
    if (meaning) Object.assign(out, { code: 'arti-tertukar', where: AR.test(given) ? `${given} itu artinya ${meaning}.` : `"${given}" itu arti ${meaning}. Kata di soal berbeda.` });
    const word = (q.prompt.match(ARRUN) || [''])[0].trim();
    out.solution = word && !AR.test(q.answer) ? `${word} artinya:` : 'Jawaban yang benar:';
  } else if (q.subject === 'mutun') {
    if (AR.test(given)) Object.assign(out, { code: 'bait-lain', where: 'Potongan itu berasal dari bait lain. Coba ucapkan baitnya dari awal.' });
    out.solution = 'Bait lengkapnya:';
    out.answerText = q.type === 'lengkapi' ? q.prompt.replace('___', `【${q.answer}】`).replace(/^Bait \d+:\s*/, '') : `${q.prompt.replace(/^Bait \d+: lanjutkan →\s*/, '').replace(/\s*\.\.\.\s*$/, '')} … ${q.answer}`;
  }
  return out;
}

export function diagnose(q, given, bank) {
  if (q.subject === 'matematika') return mathFeedback(q, given);
  if (q.type === 'susun') return susunFeedback(q, given);
  return choiceFeedback(q, given, bank);
}
