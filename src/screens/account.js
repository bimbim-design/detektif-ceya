// Layar masuk (akun orang tua) dan pilih profil anak.
import { h, mount } from '../ui/dom.js';
import { tenant } from '../config/tenant.js';
import { logoHtml } from '../ui/art.js';

export function loginScreen(app) {
  const msg = h('p', { class: 'feedback soft', role: 'status' });
  const btn = h(
    'button',
    {
      class: 'btn blue big',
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
      h('div', { class: 'hero-bg' }),
      h('div', { style: { marginTop: '40px' }, html: logoHtml(120, true) }),
      h('p', { class: 'tagline' }, 'detektif cilik, belajar teliti'),
      h('p', { style: { fontWeight: 800, marginTop: '18px', background: 'rgba(255,255,255,.85)', padding: '12px 14px', borderRadius: '16px' } }, 'Untuk orang tua: masuk sekali dengan akun Google. Setelah itu anak bisa langsung main, dan progresnya bisa dilihat dari HP atau laptop mana saja.'),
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
      h('div', { html: logoHtml(64) }),
      h('h1', {}, 'Siapa yang mau main?'),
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
