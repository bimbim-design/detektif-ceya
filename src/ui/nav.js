import { h } from './dom.js';
import { icon } from './art.js';
import { sfx } from './sound.js';

// Navigasi bawah: Peta · Petunjuk · Lemari
export function bottomNav(app, active) {
  const item = (id, label, ic) =>
    h('button', { class: active === id ? 'on' : '', 'aria-current': active === id ? 'page' : null, onclick: () => (sfx.tap(), app.go(id)), html: `${ic}<span>${label}</span>` });
  return h('nav', { class: 'bottom-nav', 'aria-label': 'Menu utama' }, item('home', 'Peta', icon.map), item('board', 'Petunjuk', icon.lens), item('wardrobe', 'Lemari', icon.shirt));
}
