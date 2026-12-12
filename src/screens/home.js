// Layar utama: peta petualangan.
import { h, mount } from '../ui/dom.js';
import { logoHtml, avatarSvg, icon } from '../ui/art.js';
import { bottomNav } from '../ui/nav.js';
import { sfx } from '../ui/sound.js';
import { SUBJECT_LABEL } from '../config/tenant.js';
import { chapter1 } from '../story/chapter1.js';
import { rustyTopics, sessionsToday, streakDays } from '../game/state.js';

// Posisi titik stage di peta (pusat x, atas y) untuk lebar 354px.
const SPOTS = [
  { x: 177, y: 38 },
  { x: 100, y: 130 },
  { x: 240, y: 222 },
  { x: 118, y: 326 },
  { x: 190, y: 418 },
];

export function homeScreen(app) {
  const { root, state } = app;
  if (!state.onboarded || !(state.look?.name || '').trim()) return app.go('wardrobe', { onboarding: true });

  const chapter = chapter1;
  const done = state.chaptersDone.includes(chapter.id);
  const current = done ? chapter.sessions.length : state.sessionIndex;
  const left = state.settings.sessionsPerDay - sessionsToday(state);
  const rusty = rustyTopics(state);
  const clues = state.clues.filter((c) => c.chapter === chapter.id).length;

  const centers = SPOTS.map((p, i) => ({ x: p.x, y: p.y + (i === current ? 44 : 35) }));
  const pathD = centers.map((c, i) => (i ? `L ${c.x} ${c.y}` : `M ${c.x} ${c.y}`)).join(' ');

  const nodes = chapter.sessions.map((s, i) => {
    const p = SPOTS[i];
    const isDone = i < current;
    const isNow = i === current && !done;
    const cls = isDone ? 'done' : isNow ? `now${left > 0 ? '' : ' rest'}` : 'locked';
    const label = `Stage ${i + 1}: ${s.title}${isDone ? ', selesai' : isNow ? ', sekarang' : ', terkunci'}`;
    return h('button', {
      class: `node ${cls}`,
      style: { left: `${p.x}px`, top: `${p.y}px` },
      'aria-label': label,
      onclick: () => (isNow && left > 0 ? (sfx.tap(), app.go('session')) : sfx.tap()),
      html: isDone ? icon.check.replace('width="24" height="24"', 'width="34" height="34" style="color:#fff"') : isNow ? icon.play.replace('width="24" height="24"', 'width="44" height="44" style="color:#fff"') : i === chapter.sessions.length - 1 ? icon.book.replace('stroke="currentColor"', 'stroke="#A8996F"') : icon.lock.replace('stroke="currentColor"', 'stroke="#A8996F"'),
    });
  });

  const nowSpot = SPOTS[Math.min(current, SPOTS.length - 1)];
  const meX = nowSpot.x > 177 ? nowSpot.x - 92 : nowSpot.x + 92;
  const me = h('div', { class: 'me', style: { left: `${meX}px`, top: `${nowSpot.y - 6}px` }, html: avatarSvg(state.look, 72) });
  const label = !done ? h('div', { class: 'node-label', style: { left: `${Math.min(Math.max(nowSpot.x, 100), 254)}px`, top: `${nowSpot.y - 34}px` } }, `Stage ${current + 1} · ${chapter.short[current]}`) : null;

  const cta = done
    ? h('div', { class: 'note' }, 'Kasus pertama selesai! Kasus berikutnya sedang disiapkan.')
    : left > 0
      ? h('button', { class: 'btn go big', onclick: () => (sfx.tap(), app.go('session')), html: `Lanjut petualangan ${icon.play}` })
      : h('div', { class: 'note' }, 'Detektif hebat juga butuh istirahat. Lanjut besok, insyaAllah!');

  mount(
    root,
    h(
      'section',
      { class: 'screen with-nav' },
      h(
        'header',
        { class: 'topbar' },
        h('div', { html: logoHtml(34) }),
        h(
          'div',
          { class: 'chips' },
          h('span', { class: 'chip', title: 'Petunjuk terkumpul', html: `${icon.lens.replace('width="24" height="24"', 'width="18" height="18" style="color:#12A4F5"')}${clues}` }),
          h('span', { class: 'chip', title: 'Hari beruntun', html: `${icon.flame}${streakDays(state)} hari` }),
          app.profiles.length > 1 ? h('button', { class: 'chip', onclick: () => app.go('profiles') }, app.profile.name) : null
        )
      ),
      h(
        'div',
        { class: 'chapter-card' },
        h('div', { style: { flexGrow: 1 } }, h('p', { class: 'eyebrow' }, `Bab 1 · ${Math.min(current, chapter.sessions.length)} dari ${chapter.sessions.length} selesai`), h('h1', {}, chapter.title)),
        h('button', { class: 'btn small', 'aria-label': 'Papan petunjuk', style: { '--d': '#0B6FB0', border: 'none', width: '48px', height: '48px', padding: 0 }, onclick: () => app.go('board'), html: icon.board.replace('stroke="currentColor"', 'stroke="#12A4F5"') })
      ),
      h('div', { class: 'map' }, h('div', { 'aria-hidden': 'true', style: { position: 'absolute', inset: 0 }, html: `<svg class="path" viewBox="0 0 354 500" width="100%" height="500"><path d="${pathD}" fill="none" stroke="#F1E3B8" stroke-width="14" stroke-linecap="round" stroke-dasharray="2 22"/></svg>` }), nodes, me, label),
      cta,
      rusty.length && left > 0
        ? h(
            'div',
            { class: 'rust' },
            h('strong', {}, 'Ada alat yang berkarat! '),
            `${rusty.slice(0, 3).map((r) => `${SUBJECT_LABEL[r.subject] || r.subject}: ${r.topic}`).join(', ')}`,
            h('div', { style: { marginTop: '10px' } }, h('button', { class: 'btn small', onclick: () => app.go('session', { practice: true }) }, 'Bersihkan karat'))
          )
        : done && left > 0
          ? h('button', { class: 'btn big', onclick: () => app.go('session', { practice: true }) }, 'Latihan bebas')
          : null,
      h('button', { class: 'link-parent', onclick: () => app.go('parent') }, 'Halaman orang tua'),
      bottomNav(app, 'home')
    )
  );
}
