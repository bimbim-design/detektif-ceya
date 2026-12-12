// Halaman orang tua: dikunci PIN, menampilkan tren & catatan pengamatan (bukan diagnosis).
import { h, mount } from '../ui/dom.js';
import { tenant, SUBJECT_LABEL } from '../config/tenant.js';
import { CONDITIONS, NORMAL, rustyTopics, saveState, streakDays } from '../game/state.js';
import { ERROR_LABEL } from '../questions/feedback.js';
import { loadContent } from '../content/loader.js';
import { hashPin } from '../backend/index.js';

let unlocked = false;

export function parentScreen(app) {
  if (!unlocked) return pinGate(app);
  return dashboard(app);
}

async function pinGate(app) {
  const { root, backend } = app;
  const saved = await backend.getPinHash();
  const creating = !saved;
  const input = h('input', { type: 'password', inputmode: 'numeric', maxlength: 4, pattern: '[0-9]*', class: 'pin', autocomplete: 'off', 'aria-label': 'PIN 4 angka' });
  const msg = h('p', { class: 'feedback', role: 'status' });
  const go = async () => {
    const v = input.value.trim();
    if (!/^\d{4}$/.test(v)) return (msg.textContent = 'PIN harus 4 angka.');
    const hash = await hashPin(app.user.uid, v);
    if (creating) await backend.setPinHash(hash);
    else if (hash !== saved) {
      input.value = '';
      return (msg.textContent = 'PIN salah.');
    }
    unlocked = true;
    dashboard(app);
  };
  input.addEventListener('keydown', (e) => e.key === 'Enter' && go());

  // Lupa PIN: hanya untuk akun Google. Orang tua masuk ulang, lalu membuat PIN baru.
  const forgot =
    !creating && backend.needsAuth
      ? h(
          'button',
          {
            class: 'link-small',
            onclick: async () => {
              try {
                const u = await backend.signIn();
                if (u.uid !== app.user.uid) {
                  msg.textContent = 'Akun Google berbeda. Masuk dengan akun yang sama.';
                  return;
                }
                await backend.setPinHash(null);
                pinGate(app);
              } catch (e) {
                msg.textContent = `Gagal: ${e?.message || e}`;
              }
            },
          },
          'Lupa PIN? Masuk ulang dengan Google'
        )
      : null;

  mount(
    root,
    h(
      'section',
      { class: 'screen center' },
      h('button', { class: 'back', onclick: () => app.go('home') }, '← Kembali'),
      h('h2', {}, creating ? 'Buat PIN orang tua' : 'Halaman orang tua'),
      h('p', { class: 'muted' }, creating ? (backend.needsAuth ? 'PIN 4 angka ini berlaku di semua perangkat yang masuk dengan akun ini.' : 'PIN 4 angka ini mengunci laporan dan pengaturan dari anak.') : 'Masukkan PIN 4 angka.'),
      input,
      h('button', { class: 'btn primary', onclick: go }, creating ? 'Simpan PIN' : 'Buka'),
      msg,
      forgot
    )
  );
  input.focus();
}

const pct = (x) => (x == null ? '–' : `${Math.round(x * 100)}%`);
const acc = (list) => {
  const a = list.filter((x) => !x.skipped);
  return a.length ? a.filter((x) => x.correct).length / a.length : null;
};
const daysAgo = (n) => Date.now() - n * 864e5;

function dashboard(app) {
  const { root, state } = app;
  const recent = state.history.filter((a) => Date.parse(a.t) >= daysAgo(14) && a.subject !== 'deduksi');
  const week = state.sessions.filter((s) => s.completed && Date.parse(s.startedAt) >= daysAgo(7));
  const prevWeek = state.sessions.filter((s) => s.completed && Date.parse(s.startedAt) < daysAgo(7) && Date.parse(s.startedAt) >= daysAgo(14));
  const avgMin = (list) => (list.length ? list.reduce((n, s) => n + s.durationMs, 0) / list.length / 60000 : null);
  const fastWrong = recent.filter((a) => !a.skipped && !a.correct && a.ms > 0 && a.ms < 1500).length;
  const skipped = recent.filter((a) => a.skipped).length;
  const distracted = week.reduce((n, s) => n + (s.distracted || 0), 0);
  const rusty = rustyTopics(state);

  // Satu sel: kondisi x mapel -> menunjukkan apakah kemampuan "rumah" terbawa ke kondisi ujian
  const ALL_CONDITIONS = [NORMAL, ...CONDITIONS.slice(0, 3), { id: 'ujian', name: 'Ujian Detektif' }];
  const condRows = ALL_CONDITIONS.filter((c) => recent.some((a) => a.condition === c.id)).map((c) => {
    const inC = recent.filter((a) => a.condition === c.id);
    return h('tr', {}, h('th', {}, c.name), ...tenant.subjects.map((s) => h('td', {}, pct(acc(inC.filter((a) => a.subject === s))))), h('td', {}, inC.filter((a) => !a.skipped).length));
  });

  // Topik terlemah (min. 3 jawaban)
  const byTopic = {};
  for (const a of recent.filter((x) => !x.skipped)) {
    const k = `${SUBJECT_LABEL[a.subject] || a.subject}: ${a.topic}`;
    (byTopic[k] = byTopic[k] || []).push(a);
  }
  const weak = Object.entries(byTopic)
    .filter(([, l]) => l.length >= 3)
    .map(([k, l]) => [k, acc(l), l.length])
    .sort((a, b) => a[1] - b[1])
    .slice(0, 5);

  // Pola kesalahan (jenis kesalahan pada percobaan pertama)
  const errCount = {};
  for (const a of recent) if (a.err && a.err !== 'lain' && a.err !== 'hitung') errCount[a.err] = (errCount[a.err] || 0) + 1;
  const errPatterns = Object.entries(errCount).sort((a, b) => b[1] - a[1]).slice(0, 5);

  const observations = [];
  const home = acc(recent.filter((a) => a.condition === 'rumah' || a.condition === 'normal'));
  const exam = acc(recent.filter((a) => a.condition === 'kelas' || a.condition === 'ujian'));
  if (home != null && exam != null) {
    observations.push(
      exam >= home - 0.1
        ? `Akurasi saat ujian (${pct(exam)}) sudah mendekati latihan biasa (${pct(home)}).`
        : `Akurasi turun dari ${pct(home)} (latihan biasa) ke ${pct(exam)} (ujian/kondisi kelas). Anak mungkin butuh latihan dalam suasana ujian.`
    );
  }
  if (errPatterns.length && errPatterns[0][1] >= 3) observations.push(`Kesalahan yang paling sering: ${ERROR_LABEL[errPatterns[0][0]] || errPatterns[0][0]} (${errPatterns[0][1]} kali).`);
  if (fastWrong >= 5) observations.push(`${fastWrong} jawaban salah diberikan dalam kurang dari 1,5 detik dalam 14 hari terakhir: kemungkinan menjawab sebelum membaca.`);
  if (state.jurus.lewati > 0) observations.push(`Jurus "lewati dulu" sudah dipakai ${state.jurus.lewati} kali.`);
  if (!observations.length) observations.push('Data masih sedikit. Catatan akan muncul setelah beberapa sesi.');

  const setting = (label, key, min, max) => {
    const out = h('strong', {}, state.settings[key]);
    return h(
      'div',
      { class: 'setting' },
      h('span', {}, label),
      h('button', { class: 'btn small', onclick: () => change(-1) }, '−'),
      out,
      h('button', { class: 'btn small', onclick: () => change(1) }, '+')
    );
    async function change(d) {
      state.settings[key] = Math.min(max, Math.max(min, state.settings[key] + d));
      if (state.settings.minLevel > state.settings.maxLevel) state.settings.minLevel = state.settings.maxLevel;
      out.textContent = state.settings[key];
      await saveState(app.storage, state);
    }
  };

  const ladderSel = h(
    'select',
    {
      onchange: async (e) => {
        state.ladder = Number(e.target.value);
        await saveState(app.storage, state);
      },
    },
    CONDITIONS.map((c, i) => h('option', { value: i, selected: i === state.ladder }, c.name))
  );

  const contentMsg = h('p', { class: 'muted small' }, `Sumber soal: ${app.contentSource}${tenant.sheetId ? '' : ' (VITE_SHEET_ID belum diisi)'}`);

  const download = (name, data) => {
    const url = URL.createObjectURL(new Blob([typeof data === 'string' ? data : JSON.stringify(data, null, 2)], { type: 'application/json' }));
    const a = h('a', { href: url, download: name });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const report = () => ({
    dibuat: new Date().toISOString(),
    pemain: app.profile.name,
    catatan: observations,
    sesi7Hari: week.length,
    rataMenitSesi: avgMin(week),
    akurasiPerMapel14Hari: Object.fromEntries(tenant.subjects.map((s) => [s, acc(recent.filter((a) => a.subject === s))])),
    akurasiPerKondisi14Hari: Object.fromEntries(ALL_CONDITIONS.map((c) => [c.id, acc(recent.filter((a) => a.condition === c.id))])),
    polaKesalahan: Object.fromEntries(errPatterns.map(([c, n]) => [ERROR_LABEL[c] || c, n])),
    jawabanKilatSalah14Hari: fastWrong,
    dilewati14Hari: skipped,
    jurus: state.jurus,
    topikTerlemah: weak.map(([k, a, n]) => ({ topik: k, akurasi: a, jumlah: n })),
    topikBerkarat: rusty,
  });

  const fileIn = h('input', {
    type: 'file',
    accept: 'application/json',
    hidden: true,
    onchange: async (e) => {
      const f = e.target.files[0];
      if (!f) return;
      try {
        await app.storage.importAll(JSON.parse(await f.text()));
        alertBox.textContent = 'Backup dipulihkan. Memuat ulang...';
        setTimeout(() => location.reload(), 800);
      } catch (err) {
        alertBox.textContent = `Gagal memulihkan: ${err.message}`;
      }
    },
  });
  const alertBox = h('p', { class: 'feedback', role: 'status' });
  const newName = h('input', { class: 'text-input', placeholder: 'Nama panggilan anak', maxlength: 20 });
  const addProfile = async () => {
    const name = newName.value.trim();
    if (!name) return;
    await app.backend.createProfile(name);
    app.profiles = await app.backend.listProfiles();
    dashboard(app);
  };

  mount(
    root,
    h(
      'section',
      { class: 'screen parent' },
      h('button', { class: 'back', onclick: () => ((unlocked = false), app.go('home')) }, '← Kunci & kembali'),
      h('h2', {}, `Laporan ${app.profile.name}`),

      h('div', { class: 'kpis' },
        kpi('Sesi 7 hari', week.length, prevWeek.length ? `minggu lalu ${prevWeek.length}` : ''),
        kpi('Rata menit/sesi', avgMin(week) ? avgMin(week).toFixed(1) : '–', ''),
        kpi('Hari beruntun', streakDays(state), ''),
        kpi('Mode latihan fokus', state.settings.modeFokus ? (CONDITIONS[state.ladder] || CONDITIONS[0]).name : 'Mati', state.settings.modeFokus ? 'tingkat sekarang' : '')
      ),

      h('h3', {}, 'Catatan pengamatan'),
      h('ul', { class: 'obs' }, observations.map((o) => h('li', {}, o))),
      h('p', { class: 'muted small' }, 'Catatan ini adalah pola dari permainan, bukan penilaian medis.'),

      h('h3', {}, 'Pola kesalahan'),
      errPatterns.length
        ? h('ul', { class: 'plain' }, errPatterns.map(([code, n]) => h('li', {}, `${ERROR_LABEL[code] || code}: ${n} kali`)))
        : h('p', { class: 'muted' }, 'Belum ada pola kesalahan yang menonjol.'),

      h('h3', {}, 'Akurasi 14 hari: kondisi × mapel'),
      h('div', { class: 'table-wrap' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, 'Kondisi'), ...tenant.subjects.map((s) => h('th', {}, SUBJECT_LABEL[s])), h('th', {}, 'Jml'))), h('tbody', {}, condRows))),

      h('h3', {}, 'Perilaku saat mengerjakan'),
      h('ul', { class: 'plain' },
        h('li', {}, `Jawaban kilat yang salah (< 1,5 detik): ${fastWrong}`),
        h('li', {}, `Soal dilewati sampai akhir: ${skipped}`),
        h('li', {}, `Ketuk gangguan (kupu-kupu) minggu ini: ${distracted}`),
        h('li', {}, `Jurus napas dipakai: ${state.jurus.napas} · lewati dulu: ${state.jurus.lewati}`)
      ),

      h('h3', {}, 'Topik yang perlu diulang'),
      weak.length
        ? h('ul', { class: 'plain' }, weak.map(([k, a, n]) => h('li', {}, `${k} — ${pct(a)} dari ${n} jawaban`)))
        : h('p', { class: 'muted' }, 'Belum cukup data.'),
      rusty.length ? h('p', { class: 'muted small' }, `Berkarat: ${rusty.map((r) => r.topic).join(', ')}`) : null,

      h('h3', {}, 'Pengaturan'),
      setting('Sesi per hari', 'sessionsPerDay', 1, 6),
      setting('Level terendah', 'minLevel', 1, 5),
      setting('Level tertinggi', 'maxLevel', 1, 5),
      h('h3', {}, 'Mode latihan fokus'),
      h('p', { class: 'muted small' }, 'Untuk anak yang mudah terdistraksi atau "blank" saat ujian. Latihan naik bertahap: Rumah → Perpustakaan (ada gangguan kecil) → Kelas (batas waktu longgar) → Misi Ujian. Naik-turun otomatis dan tidak terlihat anak.'),
      h('label', { class: 'setting' }, h('span', {}, 'Nyalakan mode latihan fokus'), h('input', {
        type: 'checkbox',
        checked: state.settings.modeFokus,
        onchange: async (e) => {
          state.settings.modeFokus = e.target.checked;
          await saveState(app.storage, state);
          dashboard(app);
        },
      })),
      state.settings.modeFokus ? h('div', { class: 'setting' }, h('span', {}, 'Tingkat sekarang'), ladderSel) : null,
      state.settings.modeFokus
        ? h('label', { class: 'setting' }, h('span', {}, 'Kunci tingkat (tidak naik/turun otomatis)'), h('input', {
            type: 'checkbox',
            checked: state.settings.kunciTingkat,
            onchange: async (e) => {
              state.settings.kunciTingkat = e.target.checked;
              await saveState(app.storage, state);
            },
          }))
        : null,
      h('h3', {}, 'Lainnya'),
      h('label', { class: 'setting' }, h('span', {}, 'Narasi suara (bahasa Indonesia)'), h('input', {
        type: 'checkbox',
        checked: state.settings.narasi,
        onchange: async (e) => {
          state.settings.narasi = e.target.checked;
          app.applySettings();
          await saveState(app.storage, state);
        },
      })),
      h('label', { class: 'setting' }, h('span', {}, 'Mode tenang (kurangi animasi & gangguan)'), h('input', {
        type: 'checkbox',
        checked: state.settings.modeTenang,
        onchange: async (e) => {
          state.settings.modeTenang = e.target.checked;
          app.applySettings();
          await saveState(app.storage, state);
        },
      })),
      h('label', { class: 'setting' }, h('span', {}, 'Efek suara'), h('input', {
        type: 'checkbox',
        checked: state.settings.sound,
        onchange: async (e) => {
          state.settings.sound = e.target.checked;
          app.applySettings();
          await saveState(app.storage, state);
        },
      })),

      h('h3', {}, 'Bank soal'),
      contentMsg,
      h('button', {
        class: 'btn',
        onclick: async () => {
          contentMsg.textContent = 'Memuat dari Google Sheet...';
          const res = await loadContent(app.device, { force: true });
          app.bank = res.bank;
          app.contentSource = res.source;
          const n = Object.values(res.bank).reduce((k, l) => k + l.length, 0);
          contentMsg.textContent = `Sumber soal: ${res.source} · ${n} soal${res.errors.length ? ` · ${res.errors.join('; ')}` : ''}`;
        },
      }, 'Muat ulang bank soal'),

      h('h3', {}, 'Data & backup'),
      h('p', { class: 'muted small' }, 'Progres tersimpan di HP ini saja. Buat backup secara berkala.'),
      h('div', { class: 'row' },
        h('button', { class: 'btn', onclick: async () => download(`backup-${tenant.id}-${app.profile.name}-${new Date().toISOString().slice(0, 10)}.json`, await app.storage.exportAll()) }, 'Unduh backup'),
        h('button', { class: 'btn', onclick: () => fileIn.click() }, 'Pulihkan backup'),
        h('button', { class: 'btn', onclick: () => download(`laporan-${tenant.id}-${new Date().toISOString().slice(0, 10)}.json`, report()) }, 'Unduh laporan')
      ),
      fileIn,
      alertBox,
      h('h3', {}, 'Profil anak'),
      h('ul', { class: 'plain' }, app.profiles.map((p) => h('li', {}, p.name, p.id === app.profile.id ? h('span', { class: 'muted' }, ' (sedang dibuka)') : [' · ', h('button', { class: 'link-small', onclick: () => ((unlocked = false), app.selectProfile(p.id)) }, 'buka')]))),
      h('div', { class: 'row' }, newName, h('button', { class: 'btn small', onclick: addProfile }, 'Tambah profil')),

      h('h3', {}, 'Akun'),
      h('p', { class: 'muted small' }, app.backend.needsAuth ? `Masuk sebagai ${app.user.email}. Data tersimpan di cloud dan bisa dibuka dari perangkat lain dengan akun yang sama.` : 'Mode lokal: data hanya tersimpan di perangkat ini.'),
      h('div', { class: 'row' },
        h('button', {
          class: 'btn ghost small',
          onclick: async () => {
            await app.backend.setPinHash(null);
            unlocked = false;
            pinGate(app);
          },
        }, 'Ganti PIN'),
        app.backend.needsAuth ? h('button', { class: 'btn ghost small', onclick: () => ((unlocked = false), app.signOut()) }, 'Keluar dari akun') : null
      )
    )
  );
}

function kpi(label, value, sub) {
  return h('div', { class: 'kpi' }, h('small', {}, label), h('strong', {}, value), sub ? h('small', { class: 'muted' }, sub) : null);
}
