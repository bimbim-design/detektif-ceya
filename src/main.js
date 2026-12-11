import './styles.css';
import { tenant } from './config/tenant.js';
import { createStorage } from './storage/index.js';
import { loadContent } from './content/loader.js';
import { loadState } from './game/state.js';
import { setSound } from './ui/sound.js';
import { h, mount } from './ui/dom.js';
import { homeScreen } from './screens/home.js';
import { sessionScreen } from './screens/session.js';
import { boardScreen } from './screens/board.js';
import { wardrobeScreen } from './screens/wardrobe.js';
import { parentScreen } from './screens/parent.js';

const SCREENS = {
  home: homeScreen,
  session: sessionScreen,
  board: boardScreen,
  wardrobe: wardrobeScreen,
  parent: parentScreen,
};

async function boot() {
  const root = document.getElementById('app');
  document.documentElement.dataset.theme = tenant.theme;
  mount(root, h('section', { class: 'screen center' }, h('p', { class: 'muted' }, 'Menyiapkan markas detektif...')));

  const storage = createStorage();
  const [state, content] = await Promise.all([loadState(storage), loadContent(storage)]);

  const app = {
    root,
    storage,
    state,
    bank: content.bank,
    contentSource: content.source,
    go(name, params) {
      const screen = SCREENS[name] || homeScreen;
      Promise.resolve(screen(app, params)).catch((err) => showError(root, err, app));
    },
    applySettings() {
      setSound(state.settings.sound);
    },
  };
  app.applySettings();
  app.go('home');

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

function showError(root, err, app) {
  console.error(err);
  mount(
    root,
    h(
      'section',
      { class: 'screen center' },
      h('h2', {}, 'Ada yang tidak beres'),
      h('p', { class: 'muted' }, String(err?.message || err)),
      h('button', { class: 'btn primary', onclick: () => app.go('home') }, 'Kembali ke markas')
    )
  );
}

boot();
