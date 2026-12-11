import { h, mount } from '../ui/dom.js';
import { chapter1 } from '../story/chapter1.js';

export function boardScreen(app) {
  const { root, state } = app;
  const clues = state.clues.filter((c) => c.chapter === chapter1.id);
  const total = chapter1.sessions.reduce((n, s) => n + s.missions.length, 0);

  mount(
    root,
    h(
      'section',
      { class: 'screen' },
      h('button', { class: 'back', onclick: () => app.go('home') }, '← Markas'),
      h('h2', {}, 'Papan misteri'),
      h('p', { class: 'muted' }, `${chapter1.title} · ${clues.length} dari ${total} petunjuk`),
      h(
        'div',
        { class: 'board' },
        clues.length
          ? clues.map((c, i) => h('div', { class: 'clue-card', style: { transform: `rotate(${((i * 37) % 7) - 3}deg)` } }, h('small', {}, `Petunjuk ${i + 1}`), c.text))
          : h('p', { class: 'muted' }, 'Belum ada petunjuk. Mulai sesi untuk mengumpulkannya!'),
        Array.from({ length: Math.max(0, total - clues.length) }, () => h('div', { class: 'clue-card empty' }, '?'))
      )
    )
  );
}
