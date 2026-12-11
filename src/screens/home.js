import { h, mount } from '../ui/dom.js';
import { avatarSvg } from '../ui/avatar.js';
import { tenant, SUBJECT_LABEL } from '../config/tenant.js';
import { chapter1 } from '../story/chapter1.js';
import { CONDITIONS, stats, rustyTopics, sessionsToday } from '../game/state.js';

const STAT_LABEL = { fokus: 'Fokus', ketelitian: 'Ketelitian', hitung: 'Hitung', bahasa: 'Bahasa', hafalan: 'Hafalan' };

export function homeScreen(app) {
  const { root, state } = app;
  const st = stats(state);
  const rusty = rustyTopics(state);
  const left = state.settings.sessionsPerDay - sessionsToday(state);
  const chapterDone = state.chaptersDone.includes(chapter1.id);
  const plan = chapter1.sessions[state.sessionIndex];
  const condition = CONDITIONS[state.ladder];

  const startBtn = chapterDone
    ? h('p', { class: 'note' }, 'Chapter 1 selesai! Chapter berikutnya sedang disiapkan. Sementara itu, bersihkan karat di bawah.')
    : left > 0
      ? h('button', { class: 'btn primary big', onclick: () => app.go('session') }, `Mulai: ${plan.title}`)
      : h('p', { class: 'note' }, 'Detektif hebat juga butuh istirahat. Lanjut besok, insyaAllah!');

  mount(
    root,
    h(
      'section',
      { class: 'screen home' },
      h('header', { class: 'home-head' }, h('div', {}, h('p', { class: 'eyebrow' }, tenant.appName), h('h1', {}, `Detektif ${app.profile.name}`)), h('div', { class: 'head-right' }, h('span', { class: 'badge' }, condition.name), app.profiles.length > 1 ? h('button', { class: 'link-small', onclick: () => app.go('profiles') }, 'Ganti profil') : null)),
      h('div', { class: 'hero' }, h('div', { class: 'avatar', html: avatarSvg(state.equipped, 150) }), h(
        'ul',
        { class: 'stats' },
        Object.entries(st).map(([k, v]) =>
          h(
            'li',
            {},
            h('span', {}, STAT_LABEL[k]),
            h('span', { class: 'bar' }, h('span', { style: { width: `${Math.min(100, (v.base + v.bonus) * 12)}%` } })),
            h('strong', {}, v.base + v.bonus, v.bonus ? h('small', {}, ` (+${v.bonus})`) : null)
          )
        )
      )),
      h('div', { class: 'chapter' }, h('p', { class: 'eyebrow' }, chapter1.title), h('p', { class: 'muted' }, `Sesi ${state.sessionIndex + 1} dari ${chapter1.sessions.length} · ${state.clues.filter((c) => c.chapter === 'ch1').length} petunjuk`)),
      startBtn,
      rusty.length
        ? h(
            'div',
            { class: 'rust' },
            h('p', {}, h('strong', {}, 'Ada alat yang berkarat! '), 'Topik ini lama tidak dilatih:'),
            h('ul', {}, rusty.slice(0, 4).map((r) => h('li', {}, `${SUBJECT_LABEL[r.subject] || r.subject}: ${r.topic}`))),
            h('p', { class: 'muted small' }, 'Soal dari topik ini akan muncul lebih dulu di sesi berikutnya.')
          )
        : null,
      (rusty.length || chapterDone) && left > 0
        ? h('button', { class: 'btn big', onclick: () => app.go('session', { practice: true }) }, rusty.length ? 'Latihan bersihkan karat' : 'Latihan bebas')
        : null,
      h(
        'nav',
        { class: 'home-nav' },
        h('button', { class: 'btn', onclick: () => app.go('board') }, 'Papan misteri'),
        h('button', { class: 'btn', onclick: () => app.go('wardrobe') }, 'Lemari kostum')
      ),
      h('button', { class: 'link-parent', onclick: () => app.go('parent') }, 'Halaman orang tua')
    )
  );
}
