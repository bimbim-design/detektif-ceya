import { h, mount } from '../ui/dom.js';
import { bottomNav } from '../ui/nav.js';
import { chapter1 } from '../story/chapter1.js';

export function boardScreen(app) {
  const { root, state } = app;
  const clues = state.clues.filter((c) => c.chapter === chapter1.id);
  const total = chapter1.sessions.reduce((n, s) => n + s.missions.length, 0);

  mount(
    root,
    h(
      'section',
      { class: 'screen with-nav' },
      h('header', { class: 'topbar' }, h('h1', {}, 'Papan petunjuk'), h('span', { class: 'badge' }, `${clues.length} / ${total}`)),
      h('p', { class: 'muted', style: { fontWeight: 800 } }, chapter1.title),
      h(
        'div',
        { class: 'board' },
        clues.map((c, i) => h('div', { class: 'clue-card', style: { transform: `rotate(${((i * 37) % 7) - 3}deg)` } }, h('small', {}, `Petunjuk ${i + 1}`), c.text)),
        Array.from({ length: Math.max(0, total - clues.length) }, () => h('div', { class: 'clue-card empty', 'aria-label': 'Petunjuk belum ditemukan' }, '?'))
      ),
      bottomNav(app, 'board')
    )
  );
}
