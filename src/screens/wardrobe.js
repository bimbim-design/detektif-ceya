// Buat detektifmu (onboarding pertama kali) + lemari kostum.
// Anak memilih nama detektif sendiri dan karakter perempuan atau laki-laki.
import { h, mount } from '../ui/dom.js';
import { avatarSvg, PALETTE, detectiveName } from '../ui/art.js';
import { bottomNav } from '../ui/nav.js';
import { sfx } from '../ui/sound.js';
import { speak } from '../ui/voice.js';
import { ACCESSORIES, unlockText } from '../game/items.js';
import { saveState, stats, unlockedAccessories } from '../game/state.js';

const STAT_LABEL = { fokus: 'Fokus', ketelitian: 'Ketelitian', hitung: 'Hitung', bahasa: 'Bahasa', hafalan: 'Hafalan' };
const GENDER_DEFAULTS = {
  perempuan: { kerudung: '#FF5DA2', gamis: '#12A4F5' },
  'laki-laki': { kerudung: '#FFFFFF', gamis: '#3CC26B' },
};
const PART_LABEL = {
  perempuan: { kerudung: 'Kerudung', gamis: 'Gamis' },
  'laki-laki': { kerudung: 'Peci', gamis: 'Baju' },
};
// Peci boleh putih; tambahkan putih ke pilihan warna untuk karakter laki-laki.
const paletteFor = (gender, part) => (gender === 'laki-laki' && part === 'kerudung' ? [['Putih', '#FFFFFF'], ...PALETTE.slice(0, 7)] : PALETTE);

export function wardrobeScreen(app, params = {}) {
  const { root, state } = app;
  const onboarding = params.onboarding || !state.onboarded || !(state.look?.name || '').trim();
  const look = { ...state.look };
  const open = new Set(unlockedAccessories(state));
  let tab = 'kerudung';

  const stage = h('div', { class: 'stage-card' });
  const genderRow = h('div', { class: 'gender-row', role: 'radiogroup', 'aria-label': 'Pilih karakter' });
  const tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Bagian kostum' });
  const panel = h('div');
  const statsBox = h('div');
  const nameHint = h('p', { class: 'feedback soft', role: 'status' });
  const goBtn = h('button', { class: 'btn primary big' }, 'Siap bertugas!');

  const nameInput = h('input', {
    class: 'text-input name-input',
    type: 'text',
    maxlength: 14,
    autocomplete: 'off',
    autocapitalize: 'words',
    placeholder: 'Nama panggilan, misal: Kilat',
    value: look.name || '',
    'aria-label': 'Nama detektif',
  });

  const save = async () => {
    state.look = { ...look };
    await saveState(app.storage, state);
  };

  const nameLabel = () => detectiveName(look, '???');

  const render = () => {
    stage.replaceChildren(h('div', { style: { marginBottom: '46px' }, html: avatarSvg(look, 150, 'breathing-char') }), h('span', { class: 'name' }, `Detektif ${nameLabel()}`));
    genderRow.replaceChildren(
      ...[['perempuan', 'Perempuan'], ['laki-laki', 'Laki-laki']].map(([g, label]) =>
        h(
          'button',
          {
            class: `gender-card${look.gender === g ? ' on' : ''}`,
            role: 'radio',
            'aria-checked': String(look.gender === g),
            onclick: async () => {
              if (look.gender === g) return;
              sfx.tap();
              look.gender = g;
              Object.assign(look, GENDER_DEFAULTS[g]);
              if (g === 'laki-laki') look.bunga = false;
              await save();
              render();
            },
          },
          h('span', { html: avatarSvg({ ...look, ...GENDER_DEFAULTS[g], gender: g, kacamata: false, tas: false, bunga: g === 'perempuan' }, 46) }),
          h('span', {}, label)
        )
      )
    );
    const labels = PART_LABEL[look.gender] || PART_LABEL.perempuan;
    tabs.replaceChildren(
      ...[['kerudung', labels.kerudung], ['gamis', labels.gamis], ['aksesori', 'Aksesori']].map(([id, label]) =>
        h('button', { class: `tab${tab === id ? ' on' : ''}`, role: 'tab', 'aria-selected': String(tab === id), onclick: () => ((tab = id), sfx.tap(), render()) }, label)
      )
    );
    if (tab === 'aksesori') {
      panel.replaceChildren(
        h(
          'div',
          { class: 'items' },
          ACCESSORIES.filter((a) => !a.only || a.only === look.gender).map((a) => {
            const have = open.has(a.id);
            const bonus = Object.entries(a.bonus).map(([k, v]) => `+${v} ${STAT_LABEL[k]}`).join(', ') || 'Gaya saja';
            return h(
              'button',
              {
                class: `item${look[a.id] ? ' on' : ''}${have ? '' : ' locked'}`,
                disabled: !have,
                'aria-pressed': String(!!look[a.id]),
                onclick: async () => {
                  look[a.id] = !look[a.id];
                  sfx.tap();
                  await save();
                  render();
                },
              },
              h('span', {}, h('strong', {}, a.name), h('small', {}, have ? bonus : `Terkunci · ${unlockText(a.unlock)}`)),
              h('span', { class: 'state' }, have ? (look[a.id] ? 'Dipakai' : 'Pakai') : 'Terkunci')
            );
          })
        )
      );
    } else {
      panel.replaceChildren(
        h(
          'div',
          { class: 'swatches' },
          paletteFor(look.gender, tab).map(([cname, color]) =>
            h('button', {
              class: `swatch${look[tab] === color ? ' on' : ''}`,
              style: { background: color },
              'aria-label': `${labels[tab]} ${cname}`,
              'aria-pressed': String(look[tab] === color),
              onclick: async () => {
                look[tab] = color;
                sfx.tap();
                await save();
                render();
              },
            })
          )
        )
      );
    }
    if (!onboarding) {
      const st = stats(state);
      statsBox.replaceChildren(
        h('h3', {}, 'Kekuatan detektif'),
        h(
          'div',
          { class: 'items' },
          Object.entries(st).map(([k, v]) =>
            h('div', { class: 'item', style: { cursor: 'default' } }, h('span', {}, h('strong', {}, STAT_LABEL[k]), h('small', {}, v.bonus ? `+${v.bonus} dari aksesori` : 'Naik saat kamu makin bisa')), h('span', { class: 'state', style: { fontSize: '22px', color: 'var(--ink)', fontFamily: 'var(--display)' } }, `Lv ${v.base + v.bonus}`))
          )
        )
      );
    }
  };

  // Nama: simpan saat berhenti mengetik; tombol "Siap" aktif hanya kalau nama terisi.
  let nameTimer;
  const syncGo = () => (goBtn.disabled = !nameInput.value.trim());
  nameInput.addEventListener('input', () => {
    look.name = nameInput.value.replace(/\s+/g, ' ').trimStart();
    nameHint.textContent = '';
    stage.querySelector('.name').textContent = `Detektif ${nameLabel()}`;
    syncGo();
    clearTimeout(nameTimer);
    nameTimer = setTimeout(save, 600);
  });

  goBtn.onclick = async () => {
    if (!nameInput.value.trim()) {
      nameHint.textContent = 'Tulis dulu nama detektifmu, ya.';
      nameInput.focus();
      return;
    }
    look.name = nameInput.value.trim();
    sfx.clue();
    state.onboarded = true;
    await save();
    app.go('home');
    speak(`Selamat bertugas, Detektif ${look.name}!`);
  };

  render();
  syncGo();
  if (onboarding) speak('Halo! Ayo buat detektifmu. Tulis nama panggilanmu, bukan nama lengkap. Lalu pilih perempuan atau laki-laki, dan warna bajunya.');

  mount(
    root,
    h(
      'section',
      { class: `screen${onboarding ? '' : ' with-nav'}` },
      h('header', { class: 'topbar' }, h('h1', {}, onboarding ? 'Buat detektifmu' : 'Lemari kostum')),
      stage,
      h('label', { class: 'field-label' }, 'Nama detektif', h('span', { class: 'field-help' }, 'Pakai nama panggilan aja, jangan nama lengkap.'), nameInput),
      nameHint,
      genderRow,
      tabs,
      panel,
      statsBox,
      onboarding ? h('div', { class: 'q-foot' }, goBtn) : bottomNav(app, 'wardrobe')
    )
  );
}
