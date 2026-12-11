import { h, mount } from '../ui/dom.js';
import { avatarSvg } from '../ui/avatar.js';
import { ITEMS, SLOTS, unlockText } from '../game/items.js';
import { unlockedItems, saveState } from '../game/state.js';
import { sfx } from '../ui/sound.js';

const SLOT_LABEL = { baju: 'Baju', kerudung: 'Kerudung', kacamata: 'Kacamata', sepatu: 'Sepatu', tas: 'Tas' };
const BONUS_LABEL = { fokus: 'Fokus', ketelitian: 'Ketelitian', hitung: 'Hitung', bahasa: 'Bahasa', hafalan: 'Hafalan' };

export function wardrobeScreen(app) {
  const { root, state } = app;
  const owned = new Set(unlockedItems(state).map((i) => i.id));
  let slot = 'baju';

  const preview = h('div', { class: 'avatar' });
  const list = h('div', { class: 'items' });
  const tabs = h('div', { class: 'tabs' });

  const render = () => {
    preview.innerHTML = avatarSvg(state.equipped, 170);
    tabs.replaceChildren(...SLOTS.map((s) => h('button', { class: `tab${s === slot ? ' on' : ''}`, onclick: () => ((slot = s), render()) }, SLOT_LABEL[s])));
    const optional = slot === 'kacamata' || slot === 'tas';
    list.replaceChildren(
      ...(optional ? [h('button', { class: `item${!state.equipped[slot] ? ' on' : ''}`, onclick: () => equip(null) }, h('span', { class: 'swatch none' }), h('span', {}, 'Tanpa'))] : []),
      ...ITEMS.filter((i) => i.slot === slot).map((it) => {
        const have = owned.has(it.id);
        const bonus = Object.entries(it.bonus).map(([k, v]) => `+${v} ${BONUS_LABEL[k]}`).join(', ');
        return h(
          'button',
          { class: `item${state.equipped[slot] === it.id ? ' on' : ''}${have ? '' : ' locked'}`, disabled: !have, onclick: () => equip(it.id) },
          h('span', { class: 'swatch', style: { background: it.color } }),
          h('span', {}, h('strong', {}, it.name), h('small', {}, have ? bonus || 'Gaya saja' : `🔒 ${unlockText(it.unlock)}`))
        );
      })
    );
  };

  const equip = async (id) => {
    sfx.tap();
    state.equipped[slot] = id;
    await saveState(app.storage, state);
    render();
  };

  render();
  mount(root, h('section', { class: 'screen' }, h('button', { class: 'back', onclick: () => app.go('home') }, '← Markas'), h('h2', {}, 'Lemari kostum'), preview, tabs, list));
}
