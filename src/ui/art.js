// Semua gambar game (SVG) di satu tempat: logo, karakter tanpa wajah, tokoh cerita, latar adegan, ikon.
// Gaya: flat, tebal, warna jenuh, tanpa wajah.

// ---------- Logo ----------
const LENS = `<svg class="lens" viewBox="0 0 118 118" aria-hidden="true">
  <path d="M70 70 L104 104" stroke="#fff" stroke-width="34" stroke-linecap="round"/>
  <circle cx="48" cy="48" r="40" fill="#fff"/>
  <path d="M70 70 L100 100" stroke="#3CC26B" stroke-width="18" stroke-linecap="round"/>
  <circle cx="48" cy="48" r="28" fill="#CFF1FF" stroke="#3CC26B" stroke-width="12"/>
  <path d="M33 42 A17 17 0 0 1 46 31" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round"/></svg>`;

export function logoHtml(size = 40, animated = false) {
  return `<p class="logo-word${animated ? ' anim' : ''}" role="img" aria-label="lupi" style="font-size:${size}px">
    <span class="l1">l</span><span class="l2">u</span><span class="l3">p</span><span class="l4">ı${LENS}</span></p>`;
}

// ---------- Karakter pemain (tanpa wajah) ----------
export const PALETTE = [
  ['Pink', '#FF5DA2'], ['Biru', '#12A4F5'], ['Kuning', '#FFC21A'], ['Hijau', '#3CC26B'],
  ['Oranye', '#F7630C'], ['Ungu', '#8B5CF6'], ['Toska', '#14B8A6'], ['Biru tua', '#1C3D8F'],
];

export const DEFAULT_LOOK = { name: '', gender: 'perempuan', kerudung: '#FF5DA2', gamis: '#12A4F5', kacamata: false, tas: false, bunga: true };
// Catatan: untuk karakter laki-laki, `kerudung` dipakai sebagai warna peci dan `gamis` sebagai warna baju.

export const detectiveName = (look, fallback = '') => (look?.name || '').trim() || fallback;

export function avatarSvg(look = DEFAULT_LOOK, size = 120, cls = '') {
  const l = { ...DEFAULT_LOOK, ...look };
  const h = Math.round((size * 160) / 120);
  const edge = 'stroke="rgba(28,61,143,.35)" stroke-width="2.5"';
  const tas = l.tas ? `<rect x="88" y="88" width="20" height="26" rx="6" fill="#1C3D8F"/><path d="M92 88 q6-10 12 0" stroke="#1C3D8F" stroke-width="3" fill="none"/>` : '';
  if (l.gender === 'laki-laki') {
    return `<svg class="${cls}" viewBox="0 0 120 160" width="${size}" height="${h}" role="img" aria-label="Karakter detektif">
  <ellipse cx="60" cy="155" rx="34" ry="5" fill="#000" opacity=".1"/>
  ${tas}
  <rect x="42" y="128" width="14" height="20" rx="4" fill="#1C3D8F"/><rect x="64" y="128" width="14" height="20" rx="4" fill="#1C3D8F"/>
  <rect x="36" y="146" width="22" height="9" rx="4.5" fill="#fff"/><rect x="62" y="146" width="22" height="9" rx="4.5" fill="#fff"/>
  <path d="M30 82 Q60 70 90 82 L96 134 Q60 142 24 134 Z" fill="${l.gamis}" ${edge}/>
  <path d="M60 78 L60 120" stroke="rgba(255,255,255,.55)" stroke-width="3"/>
  <rect x="52" y="66" width="16" height="14" rx="5" fill="#F5C9A4"/>
  <ellipse cx="60" cy="50" rx="25" ry="27" fill="#F5C9A4"/>
  <path d="M35 42 Q35 20 60 20 Q85 20 85 42 Q85 36 60 36 Q35 36 35 42 Z" fill="${l.kerudung}" ${edge}/>
  <rect x="35" y="34" width="50" height="9" rx="4" fill="${l.kerudung}"/>
  ${l.kacamata ? `<g fill="none" stroke="#1C3D8F" stroke-width="2.6"><circle cx="51" cy="54" r="7"/><circle cx="69" cy="54" r="7"/><path d="M58 54h4"/></g>` : ''}
</svg>`;
  }
  return `<svg class="${cls}" viewBox="0 0 120 160" width="${size}" height="${h}" role="img" aria-label="Karakter detektif">
  <ellipse cx="60" cy="155" rx="36" ry="5" fill="#000" opacity=".1"/>
  ${tas}
  <path d="M30 78 Q60 68 90 78 L102 148 Q60 158 18 148 Z" fill="${l.gamis}" ${edge}/>
  <rect x="34" y="146" width="20" height="9" rx="4.5" fill="#fff"/><rect x="66" y="146" width="20" height="9" rx="4.5" fill="#fff"/>
  <path d="M24 56 Q24 14 60 14 Q96 14 96 56 L102 96 Q60 108 18 96 Z" fill="${l.kerudung}" ${edge}/>
  <ellipse cx="60" cy="56" rx="22" ry="25" fill="#F5C9A4"/>
  ${l.bunga ? `<circle cx="38" cy="28" r="6" fill="#fff"/><circle cx="38" cy="28" r="2.5" fill="#FFC21A"/><circle cx="50" cy="20" r="6" fill="#fff"/><circle cx="50" cy="20" r="2.5" fill="#FFC21A"/>` : ''}
  ${l.kacamata ? `<g fill="none" stroke="#1C3D8F" stroke-width="2.6"><circle cx="51" cy="54" r="7"/><circle cx="69" cy="54" r="7"/><path d="M58 54h4"/></g>` : ''}
</svg>`;
}

// ---------- Tokoh cerita (tanpa wajah) ----------
export const CAST = {
  ustadzah: { name: 'Ustadzah Aisyah', draw: (s) => figure(s, { head: '#1C3D8F', body: '#3CC26B', skin: '#E8B48C', veil: true }) },
  umar: { name: 'Pak Umar', draw: (s) => figure(s, { head: '#FFFFFF', body: '#8B5CF6', skin: '#D9A07A', veil: false, cap: true }) },
  bilal: { name: 'Bilal', draw: (s) => figure(s, { head: '#1C1C2E', body: '#F7630C', skin: '#E2AE86', veil: false, small: true }) },
  hafsah: { name: 'Kak Hafsah', draw: (s) => figure(s, { head: '#14B8A6', body: '#FFC21A', skin: '#F0C09A', veil: true }) },
  narator: { name: 'Narator', draw: () => '' },
};

function figure(size, o) {
  const h = Math.round((size * 160) / 120);
  const top = o.small ? 24 : 12;
  const headShape = o.veil
    ? `<path d="M22 ${top + 46} Q22 ${top} 60 ${top} Q98 ${top} 98 ${top + 46} L106 ${top + 96} Q60 ${top + 108} 14 ${top + 96} Z" fill="${o.head}"/>`
    : `<circle cx="60" cy="${top + 42}" r="30" fill="${o.skin}"/><path d="M30 ${top + 38} Q30 ${top + 8} 60 ${top + 8} Q90 ${top + 8} 90 ${top + 38} Q76 ${top + 24} 60 ${top + 24} Q44 ${top + 24} 30 ${top + 38} Z" fill="${o.head}"/>`;
  return `<svg viewBox="0 0 120 160" width="${size}" height="${h}" aria-hidden="true">
  <path d="M28 ${top + 66} Q60 ${top + 54} 92 ${top + 66} L104 150 Q60 160 16 150 Z" fill="${o.body}"/>
  ${headShape}
  ${o.veil ? `<ellipse cx="60" cy="${top + 44}" rx="22" ry="25" fill="${o.skin}"/>` : ''}
  ${o.cap ? `<path d="M34 ${top + 20} Q60 ${top - 4} 86 ${top + 20} Z" fill="#fff" stroke="#E6DCC2" stroke-width="2"/>` : ''}
</svg>`;
}

// ---------- Latar adegan ----------
const book = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" fill="${c}"/>`;
const SCENES = {
  perpustakaan: () => `
    <rect width="390" height="236" fill="#12A4F5"/><rect y="184" width="390" height="52" fill="#0B6FB0"/>
    <rect x="18" y="30" width="120" height="140" rx="10" fill="#F7630C"/><rect x="28" y="76" width="100" height="6" fill="#B84300"/><rect x="28" y="124" width="100" height="6" fill="#B84300"/>
    ${book(32, 44, 14, 32, '#FFC21A')}${book(50, 50, 12, 26, '#3CC26B')}${book(66, 42, 16, 34, '#FF5DA2')}${book(38, 92, 16, 32, '#fff')}${book(58, 96, 12, 28, '#FFC21A')}${book(92, 140, 32, 22, '#1C3D8F')}
    <circle cx="200" cy="60" r="26" fill="#FFD34D"/>`,
  lorong: () => `
    <rect width="390" height="236" fill="#FF5DA2"/><rect y="184" width="390" height="52" fill="#C23B78"/>
    <rect x="24" y="40" width="70" height="144" rx="35" fill="#FFC21A"/><rect x="34" y="52" width="50" height="132" rx="25" fill="#fff" opacity=".35"/>
    <rect x="120" y="58" width="80" height="56" rx="10" fill="#fff"/><rect x="128" y="66" width="64" height="8" rx="4" fill="#12A4F5"/><rect x="128" y="80" width="40" height="8" rx="4" fill="#3CC26B"/><rect x="128" y="94" width="52" height="8" rx="4" fill="#F7630C"/>`,
  gudang: () => `
    <rect width="390" height="236" fill="#3CC26B"/><rect y="184" width="390" height="52" fill="#24894A"/>
    <rect x="22" y="36" width="110" height="148" rx="10" fill="#8B5CF6"/><rect x="76" y="36" width="4" height="148" fill="#5B34C9"/>
    <rect x="58" y="96" width="44" height="34" rx="8" fill="#FFC21A"/><path d="M68 96 v-10 a12 12 0 0 1 24 0 v10" stroke="#FFC21A" stroke-width="6" fill="none"/>
    <rect x="150" y="140" width="56" height="44" rx="6" fill="#F7630C"/><rect x="160" y="120" width="40" height="22" rx="5" fill="#FFD34D"/>`,
  halaman: () => `
    <rect width="390" height="236" fill="#8FD8FF"/><rect y="170" width="390" height="66" fill="#3CC26B"/>
    <circle cx="70" cy="58" r="30" fill="#FFC21A"/>
    <rect x="140" y="90" width="18" height="84" rx="6" fill="#B84300"/><circle cx="149" cy="78" r="42" fill="#24894A"/><circle cx="124" cy="96" r="26" fill="#3CC26B"/><circle cx="174" cy="96" r="26" fill="#3CC26B"/>
    <rect x="200" y="150" width="70" height="10" rx="5" fill="#fff"/>`,
};
export const sceneSvg = (id = 'perpustakaan') =>
  `<svg class="bg" viewBox="0 0 390 236" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${(SCENES[id] || SCENES.perpustakaan)()}</svg>`;

// ---------- Ikon (garis) ----------
const I = (d, extra = '') => `<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" ${extra}>${d}</svg>`;
export const icon = {
  check: I('<path d="M5 12.5l4.5 4.5L19 7.5"/>', 'stroke-width="3.4"'),
  play: '<svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>',
  lock: I('<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  book: I('<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5A2.5 2.5 0 0 0 6.5 23H20"/>'),
  lens: I('<circle cx="10" cy="10" r="6"/><path d="M15 15l5 5"/>', 'stroke-width="3"'),
  flame: '<svg viewBox="0 0 24 24" width="18" height="18" fill="#F7630C" aria-hidden="true"><path d="M12 2c1 4 5 5.5 5 11a5 5 0 0 1-10 0c0-2.5 1.2-4 2.5-5 0 2 1 3 2 3 0-3-1-6 .5-9z"/></svg>',
  map: I('<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>'),
  shirt: I('<path d="M8 4l4 2 4-2 4 4-3 3v9H7v-9L4 8z"/>'),
  board: I('<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 9h4M7 13h7"/>'),
  close: I('<path d="M6 6l12 12M18 6L6 18"/>', 'stroke-width="3"'),
  speaker: I('<path d="M4 9v6h4l5 4V5L8 9z"/><path d="M16.5 8.5a5 5 0 0 1 0 7M19 6a8.5 8.5 0 0 1 0 12"/>'),
  star: '<svg viewBox="0 0 24 24" width="26" height="26" aria-hidden="true"><path d="M12 1l2.2 8.8L23 12l-8.8 2.2L12 23l-2.2-8.8L1 12l8.8-2.2z" fill="#FFC21A"/></svg>',
  butterfly: '<svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true"><ellipse cx="13" cy="15" rx="10" ry="12" fill="#FF5DA2"/><ellipse cx="27" cy="15" rx="10" ry="12" fill="#FFC21A"/><ellipse cx="14" cy="29" rx="7" ry="8" fill="#FFC21A"/><ellipse cx="26" cy="29" rx="7" ry="8" fill="#FF5DA2"/><rect x="18.5" y="8" width="3" height="28" rx="1.5" fill="#1C3D8F"/></svg>',
};
