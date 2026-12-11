// Karakter berlapis (SVG): baju, kerudung, kacamata, sepatu, tas.
// Wajah netral sesuai masukan Cea (tidak tersenyum), warna pastel, bunga di kerudung.
import { itemById } from '../game/items.js';

const col = (id, fallback) => (id && itemById(id)?.color) || fallback;

export function avatarSvg(equipped, size = 180) {
  const baju = col(equipped.baju, '#c9b6e4');
  const kerudungItem = equipped.kerudung && itemById(equipped.kerudung);
  const kerudung = kerudungItem?.color || '#f3c4d6';
  const sepatu = col(equipped.sepatu, '#ffffff');
  const kacamata = equipped.kacamata ? col(equipped.kacamata, '#8a6fb0') : null;
  const tas = equipped.tas ? col(equipped.tas, '#e8d3a9') : null;

  const flowers = kerudungItem?.flower
    ? `<g>${[
        [68, 52],
        [80, 44],
        [92, 50],
      ]
        .map(
          ([x, y]) =>
            `<circle cx="${x}" cy="${y}" r="5" fill="#fff"/><circle cx="${x}" cy="${y}" r="2.2" fill="#f2b84b"/>`
        )
        .join('')}</g>`
    : '';

  return `
<svg viewBox="0 0 160 220" width="${size}" height="${(size * 220) / 160}" role="img" aria-label="Karakter detektif">
  <ellipse cx="80" cy="212" rx="44" ry="6" fill="#000" opacity="0.07"/>
  ${tas ? `<rect x="104" y="112" width="30" height="36" rx="8" fill="${tas}" stroke="#7a6a8f" stroke-width="2"/><path d="M110 112 q9 -14 18 0" fill="none" stroke="#7a6a8f" stroke-width="2"/>` : ''}
  <path d="M46 96 Q80 84 114 96 L128 196 Q80 206 32 196 Z" fill="${baju}" stroke="#7a6a8f" stroke-width="2"/>
  <path d="M80 100 L80 196" stroke="#7a6a8f" stroke-width="1.5" opacity="0.35"/>
  <rect x="50" y="194" width="24" height="12" rx="6" fill="${sepatu}" stroke="#7a6a8f" stroke-width="2"/>
  <rect x="86" y="194" width="24" height="12" rx="6" fill="${sepatu}" stroke="#7a6a8f" stroke-width="2"/>
  <path d="M38 70 Q38 24 80 24 Q122 24 122 70 L128 118 Q80 132 32 118 Z" fill="${kerudung}" stroke="#7a6a8f" stroke-width="2"/>
  <ellipse cx="80" cy="70" rx="27" ry="29" fill="#f6dccb"/>
  <circle cx="70" cy="70" r="3.2" fill="#4a3d5c"/>
  <circle cx="90" cy="70" r="3.2" fill="#4a3d5c"/>
  <path d="M74 86 L86 86" stroke="#4a3d5c" stroke-width="2.2" stroke-linecap="round"/>
  <circle cx="64" cy="80" r="4" fill="#f2b6c4" opacity="0.6"/>
  <circle cx="96" cy="80" r="4" fill="#f2b6c4" opacity="0.6"/>
  ${kacamata ? `<g fill="none" stroke="${kacamata}" stroke-width="2.6"><circle cx="70" cy="70" r="8"/><circle cx="90" cy="70" r="8"/><path d="M78 70 L82 70"/></g>` : ''}
  ${flowers}
</svg>`;
}
