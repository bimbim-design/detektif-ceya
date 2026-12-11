// Layar masuk (akun orang tua) dan pilih profil anak.
import { h, mount } from '../ui/dom.js';
import { tenant } from '../config/tenant.js';

export function loginScreen(app) {
  const msg = h('p', { class: 'feedback soft', role: 'status' });
  const btn = h(
    'button',
    {
      class: 'btn primary big',
      onclick: async () => {
        btn.disabled = true;
        msg.textContent = 'Membuka halaman masuk Google...';
        try {
          app.user = await app.backend.signIn();
          msg.textContent = '';
          await app.enterAccount();
        } catch (e) {
          btn.disabled = false;
          msg.textContent =
            e?.code === 'auth/popup-closed-by-user' || e?.code === 'auth/cancelled-popup-request'
              ? 'Masuk dibatalkan. Coba lagi.'
              : `Gagal masuk: ${e?.message || e}`;
        }
      },
    },
    'Masuk dengan Google'
  );

  mount(
    root(app),
    h(
      'section',
      { class: 'screen center' },
      h('div', { class: 'logo', html: '<img src="/icon.svg" alt="" width="96" height="96">' }),
      h('h1', {}, tenant.appName),
      h('p', { class: 'muted' }, 'Untuk orang tua: masuk sekali dengan akun Google. Setelah itu anak bisa langsung main, dan progresnya bisa dilihat dari HP atau laptop mana saja.'),
      btn,
      msg
    )
  );
}

export function profilesScreen(app) {
  mount(
    root(app),
    h(
      'section',
      { class: 'screen center' },
      h('p', { class: 'eyebrow' }, tenant.appName),
      h('h2', {}, 'Siapa yang mau main?'),
      h(
        'div',
        { class: 'profile-grid' },
        app.profiles.map((p) =>
          h(
            'button',
            { class: 'profile-card', onclick: () => app.selectProfile(p.id) },
            h('span', { class: 'profile-initial' }, (p.name || '?').slice(0, 1).toUpperCase()),
            h('strong', {}, p.name)
          )
        )
      ),
      h('p', { class: 'muted small' }, 'Profil baru bisa ditambahkan di Halaman orang tua.')
    )
  );
}

const root = (app) => app.root;
