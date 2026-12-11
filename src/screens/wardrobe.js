// Buat detektifmu (onboarding pertama kali) + lemari kostum.
import { h, mount } from '../ui/dom.js';
import { avatarSvg, PALETTE } from '../ui/art.js';
import { bottomNav } from '../ui/nav.js';
import { sfx } from '../ui/sound.js';
import { speak } from '../ui/voice.js';
import { ACCESSORIES, unlockText } from '../game/items.js';
import { saveState, stats, unlockedAccessories } from '../game/state.js';

const STAT_LABEL = { fokus: 'Fokus', ketelitian: 'Ketelitian', hitung: 'Hitung', bahasa: 'Bahasa', hafalan: 'Hafalan' };
const BONUS_LABEL = STAT_LABEL;

export function wardrobeScreen(app, params = {}) {
  const { root, state } = app;
  const onboarding = params.onboarding || !state.onboarded;
  const look = { ...state.look };
  const open = new Set(unlockedAccessories(state));
  let tab = 'kerudung';

  const stage = h('div', { class: 'stage-card' });
  const tabs = h('div', { class: 'tabs', role: 'tablist', 'aria-label': 'Bagian kostum' });
  const panel = h('div');
  const statsBox = h('div');

  const save = async () => {
    state.look = { ...look };
    await saveState(app.storage, state);
  };

  const render = () => {
    stage.replaceChildren(h('div', { style: { marginBottom: '46px' }, html: avatarSvg(look, 156, 'breathing-char') }), h('span', { class: 'name' }, `Detektif ${app.profile.name}`));
    tabs.replaceChildren(
      ...[['kerudung', 'Kerudung'], ['gamis', 'Gamis'], ['aksesori', 'Aksesori']].map(([id, label]) =>
        h('button', { class: `tab${tab === id ? ' on' : ''}`, role: 'tab', 'aria-selected': String(tab === id), onclick: () => ((tab = id), sfx.tap(), render()) }, label)
      )
    );
    if (tab === 'aksesori') {
      panel.replaceChildren(
        h(
          'div',
          { class: 'items' },
          ACCESSORIES.map((a) => {
            const have = open.has(a.id);
            const bonus = Object.entries(a.bonus).map(([k, v]) => `+${v} ${BONUS_LABEL[k]}`).join(', ') || 'Gaya saja';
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
          PALETTE.map(([name, color]) =>
            h('button', {
              class: `swatch${look[tab] === color ? ' on' : ''}`,
              style: { background: color },
              'aria-label': `${tab === 'gamis' ? 'Gamis' : 'Kerudung'} ${name}`,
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

  render();
  if (onboarding) speak(`Halo ${app.profile.name}! Ayo buat detektifmu dulu. Pilih warna kerudung dan gamis yang kamu suka.`);

  mount(
    root,
    h(
      'section',
      { class: `screen${onboarding ? '' : ' with-nav'}` },
      h('header', { class: 'topbar' }, h('h1', {}, onboarding ? 'Buat detektifmu' : 'Lemari kostum')),
      stage,
      tabs,
      panel,
      statsBox,
      onboarding
        ? h(
            'div',
            { class: 'q-foot' },
            h(
              'button',
              {
                class: 'btn primary big',
                onclick: async () => {
                  sfx.clue();
                  state.onboarded = true;
                  await save();
                  app.go('home');
                },
              },
              'Siap bertugas!'
            )
          )
        : bottomNav(app, 'wardrobe')
    )
  );
}
