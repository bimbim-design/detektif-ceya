import './styles.css';
import { tenant } from './config/tenant.js';
import { createBackend, hashPin } from './backend/index.js';
import { createLocalStorage } from './storage/local.js';
import { loadContent } from './content/loader.js';
import { loadState, saveState } from './game/state.js';
import { setSound } from './ui/sound.js';
import { setVoice, stop as stopVoice } from './ui/voice.js';
import { h, mount } from './ui/dom.js';
import { homeScreen } from './screens/home.js';
import { sessionScreen } from './screens/session.js';
import { boardScreen } from './screens/board.js';
import { wardrobeScreen } from './screens/wardrobe.js';
import { parentScreen } from './screens/parent.js';
import { loginScreen, profilesScreen } from './screens/account.js';

const SCREENS = {
  home: homeScreen,
  session: sessionScreen,
  board: boardScreen,
  wardrobe: wardrobeScreen,
  parent: parentScreen,
  login: loginScreen,
  profiles: profilesScreen,
};

async function boot() {
  const root = document.getElementById('app');
  document.documentElement.dataset.theme = tenant.theme;
  mount(root, h('section', { class: 'screen center' }, h('p', { class: 'muted' }, 'Menyiapkan markas detektif...')));

  // Penyimpanan khusus perangkat ini: cache bank soal, profil terakhir.
  const device = createLocalStorage({ namespace: `detektif:${tenant.id}:perangkat` });

  const app = {
    root,
    device,
    backend: null,
    user: null,
    profiles: [],
    profile: null,
    storage: null,
    state: null,
    bank: {},
    contentSource: '',
    go(name, params) {
      stopVoice();
      const screen = SCREENS[name] || homeScreen;
      Promise.resolve(screen(app, params)).catch((err) => showError(root, err, app));
    },
    applySettings() {
      const s = app.state?.settings || {};
      setSound(s.sound !== false);
      setVoice(s.narasi !== false);
      document.documentElement.classList.toggle('calm', !!s.modeTenang);
    },

    /** Setelah orang tua masuk: siapkan profil, pindahkan data lama, lalu pilih profil. */
    async enterAccount() {
      app.profiles = await app.backend.listProfiles();
      if (!app.profiles.length) {
        await app.backend.createProfile(tenant.playerName);
        app.profiles = await app.backend.listProfiles();
      }
      await migrateLegacy(app);
      const last = await device.load('lastProfile');
      const pick = app.profiles.find((p) => p.id === last) || (app.profiles.length === 1 ? app.profiles[0] : null);
      if (pick) return app.selectProfile(pick.id);
      app.go('profiles');
    },

    async selectProfile(id) {
      const p = app.profiles.find((x) => x.id === id);
      if (!p) return app.go('profiles');
      app.profile = p;
      app.storage = app.backend.profileStore(id);
      app.state = await loadState(app.storage);
      await device.save('lastProfile', id);
      app.applySettings();
      app.go('home');
    },

    async signOut() {
      await app.backend.signOut();
      await device.remove('lastProfile');
      Object.assign(app, { user: null, profiles: [], profile: null, storage: null, state: null });
      app.go('login');
    },
  };

  try {
    app.backend = await createBackend();
    const [user, content] = await Promise.all([app.backend.init(), loadContent(device)]);
    app.user = user;
    app.bank = content.bank;
    app.contentSource = content.source;
  } catch (err) {
    return showError(root, err, null);
  }

  if (!app.user) app.go('login');
  else await app.enterAccount().catch((err) => showError(root, err, app));

  if ('serviceWorker' in navigator && import.meta.env.PROD) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}

/**
 * Data dari versi pertama (tersimpan di HP tanpa akun) dipindahkan sekali ke profil pertama,
 * termasuk PIN lama (disimpan ulang dalam bentuk hash).
 */
async function migrateLegacy(app) {
  if (await app.device.load('legacyMigrated')) return;
  const legacy = createLocalStorage({ namespace: `detektif:${tenant.id}` });
  const old = await legacy.load('state');
  if (!old) return; // tidak ada data lama di perangkat ini
  if (app.profiles.length) {
    const target = app.backend.profileStore(app.profiles[0].id);
    const existing = await target.load('state');
    if (!existing) {
      const { pin, ...rest } = old;
      await saveState(target, rest);
      if (pin && !(await app.backend.getPinHash())) await app.backend.setPinHash(await hashPin(app.user.uid, pin));
    }
  }
  await app.device.save('legacyMigrated', true);
}

function showError(root, err, app) {
  console.error(err);
  if (err?.code === 'permission-denied' || /insufficient permissions/i.test(err?.message || '')) {
    err = new Error('Database menolak akses. Cek Firestore → Rules sudah ditempel dan di-Publish sesuai firestore.rules.');
  }
  mount(
    root,
    h(
      'section',
      { class: 'screen center' },
      h('h2', {}, 'Ada yang tidak beres'),
      h('p', { class: 'muted' }, String(err?.message || err)),
      app?.profile
        ? h('button', { class: 'btn primary', onclick: () => app.go('home') }, 'Kembali ke markas')
        : h('button', { class: 'btn primary', onclick: () => location.reload() }, 'Coba lagi')
    )
  );
}

boot();
