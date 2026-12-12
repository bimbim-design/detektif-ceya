// Satu sesi permainan: cerita bergambar -> jurus napas (balon) -> misi (soal) -> petunjuk -> penutup.
import { h, mount, wait, today, shuffle } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { speak, stop as stopVoice } from '../ui/voice.js';
import { sceneSvg, CAST, avatarSvg, icon, detectiveName } from '../ui/art.js';
import { tenant, SUBJECT_LABEL } from '../config/tenant.js';
import { chapter1 } from '../story/chapter1.js';
import { pickQuestions, isCorrect } from '../questions/pick.js';
import { CONDITIONS, adapt, recordAnswer, finishSession, saveState, rustyTopics } from '../game/state.js';

const AR = /[؀-ۿ]/;
const ASK = {
  matematika: 'Bantu hitung angka gemboknya, ya!',
  bahasa_arab: 'Ada tulisan Arab di petunjuk ini. Apa artinya?',
  mutun: 'Ada bait matan tertulis di dinding. Bantu lengkapi!',
};
const PRAISE = ['Satu langkah lebih dekat ke petunjuk.', 'Teliti sekali!', 'Mata detektifmu tajam!', 'Terus fokus, ya!'];

class Exit extends Error {}

export async function sessionScreen(app, params = {}) {
  const { root, state } = app;
  const chapter = chapter1;
  const plan = params.practice ? practicePlan(state) : chapter.sessions[state.sessionIndex];
  const condition = CONDITIONS[state.ladder];
  const startedAt = Date.now();
  const log = { answered: 0, correct: 0, distracted: 0 };
  const sessionNo = state.sessions.length + 1;
  const name = detectiveName(state.look, app.profile?.name || tenant.playerName);
  const fill = (text) => text.replaceAll('{nama}', name);
  const host = plan.intro.find((l) => l.who && l.who !== 'narator')?.who || 'ustadzah';
  const ctx = { root, state, plan, host, condition, log, sessionNo, app };

  try {
    // 1. cerita pembuka
    for (const line of plan.intro) await dialog(ctx, line.who || 'narator', fill(line.text || line));

    // 2. jurus napas
    await breathing(root, state, 'Jurus pertama detektif: tarik napas pelan bersama balon.');

    // 3. misi
    const missions = plan.missions.filter((m) => tenant.subjects.includes(m.subject));
    for (let i = 0; i < missions.length; i++) {
      const m = missions[i];
      const qs = pickQuestions(state, app.bank, m.subject, m.count);
      if (!qs.length) continue;
      await missionIntro(ctx, i + 1, missions.length, m.subject);
      await runMission(ctx, qs, m.subject);
      await saveState(app.storage, state);
      if (m.clue) {
        state.clues.push({ chapter: chapter.id, session: state.sessionIndex, text: m.clue });
        await saveState(app.storage, state);
        await clueReveal(root, m.clue);
      }
    }

    // 4. menyimpulkan (sesi terakhir)
    if (plan.deduction) await deduction(ctx, plan.deduction);
  } catch (e) {
    stopVoice();
    if (e instanceof Exit) {
      await saveState(app.storage, state); // jawaban yang sudah masuk tetap tercatat
      return app.go('home');
    }
    throw e;
  }

  // 5. penutup
  const summary = {
    date: today(),
    startedAt: new Date(startedAt).toISOString(),
    durationMs: Date.now() - startedAt,
    answered: log.answered,
    accuracy: log.answered ? log.correct / log.answered : 0,
    condition: condition.id,
    distracted: log.distracted,
    chapter: params.practice ? 'latihan' : chapter.id,
    sessionIndex: state.sessionIndex,
    completed: true,
  };
  const climbed = finishSession(state, summary);
  if (params.practice) {
    /* latihan karat tidak memajukan cerita */
  } else if (plan.deduction) {
    if (!state.chaptersDone.includes(chapter.id)) state.chaptersDone.push(chapter.id);
  } else {
    state.sessionIndex = Math.min(state.sessionIndex + 1, chapter.sessions.length - 1);
  }
  await saveState(app.storage, state);
  await ending(ctx, fill(plan.cliff), summary, climbed ? CONDITIONS[state.ladder] : null);
  stopVoice();
  app.go('home');
}

function practicePlan(state) {
  const rusty = rustyTopics(state).map((r) => r.subject);
  const subjects = [...new Set(rusty.length ? rusty : tenant.subjects)].slice(0, 3);
  return {
    title: 'Bersihkan karat',
    scene: 'gudang',
    intro: [
      { who: 'umar', text: 'Alat detektif perlu dirawat supaya tetap tajam.' },
      { who: 'umar', text: 'Ayo latih lagi topik yang lama tidak dipakai!' },
    ],
    missions: subjects.map((subject) => ({ subject, count: 4, clue: null })),
    cliff: 'Alat-alatmu berkilau lagi. Siap untuk kasus berikutnya!',
  };
}

// ================= potongan layar =================

function sceneCard(sceneId, who, text, { small = false } = {}) {
  const person = CAST[who] || CAST.narator;
  const card = h('div', { class: 'scene', style: small ? { height: '150px' } : null, html: sceneSvg(sceneId) });
  if (who !== 'narator') card.append(h('div', { class: 'speaker', html: person.draw(small ? 70 : 96) }));
  if (text) {
    card.append(
      h(
        'div',
        { class: 'bubble', style: who === 'narator' ? { right: '14px' } : small ? { right: '96px' } : null },
        who !== 'narator' ? h('span', { class: 'who' }, person.name) : null,
        text
      )
    );
    card.append(h('button', { class: 'speak-btn', 'aria-label': 'Dengarkan lagi', onclick: () => speak(text), html: icon.speaker.replace('stroke="currentColor"', 'stroke="#12A4F5"') }));
  }
  return card;
}

function dialog(ctx, who, text) {
  speak(text);
  return new Promise((resolve) => {
    mount(
      ctx.root,
      h(
        'section',
        { class: 'screen' },
        h('p', { class: 'eyebrow' }, ctx.plan.title),
        sceneCard(ctx.plan.scene, who, text),
        h('div', { class: 'q-foot' }, h('button', { class: 'btn blue big', onclick: () => (sfx.tap(), resolve()) }, 'Lanjut'))
      )
    );
  });
}

// Jurus napas: balon mengembang (tarik), diam (tahan), mengempis (hembus), 3 putaran.
export function breathing(root, state, caption = 'Tarik napas pelan bersama balon.') {
  state.jurus.napas += 1;
  const PH = [
    { label: 'Tarik napas...', secs: 3, in: true },
    { label: 'Tahan...', secs: 2, in: true },
    { label: 'Hembuskan pelan...', secs: 3, in: false },
  ];
  return new Promise((resolve) => {
    let alive = true;
    const balloon = h('div', {
      class: 'balloon',
      html: `<svg viewBox="0 0 120 160" width="190" height="253" aria-hidden="true">
        <path d="M60 128 q-4 14 2 30" stroke="#1C3D8F" stroke-width="3" fill="none"/>
        <ellipse cx="60" cy="62" rx="50" ry="58" fill="#FF5DA2"/>
        <path d="M54 118 L66 118 L62 128 L58 128 Z" fill="#C23B78"/>
        <ellipse cx="40" cy="38" rx="10" ry="16" fill="#fff" opacity=".45" transform="rotate(-20 40 38)"/></svg>`,
    });
    const label = h('p', { class: 'breath-label' }, 'Siap?');
    const count = h('p', { class: 'breath-count', 'aria-hidden': 'true' }, '');
    const dots = h('div', { class: 'dots', 'aria-label': 'Putaran napas' }, [0, 1, 2].map(() => h('span')));
    const skip = h('button', { class: 'btn ghost', disabled: true, style: { visibility: 'hidden' }, onclick: () => finish() }, 'Sudah tenang');
    const finish = () => {
      alive = false;
      resolve();
    };
    mount(
      root,
      h('section', { class: 'screen center' }, h('p', { class: 'eyebrow' }, 'Jurus Napas'), h('p', { style: { fontWeight: 800 } }, caption), h('div', { class: 'balloon-wrap' }, balloon), label, count, dots, skip)
    );
    speak('Tarik napas pelan bersama balon.');
    (async () => {
      await wait(900);
      for (let round = 0; round < 3 && alive; round++) {
        for (const ph of PH) {
          if (!alive) return;
          label.textContent = ph.label;
          balloon.style.setProperty('--dur', `${ph.secs}s`);
          balloon.classList.toggle('in', ph.in);
          for (let s = 1; s <= ph.secs && alive; s++) {
            count.textContent = String(s);
            await wait(1000);
          }
        }
        dots.children[round]?.classList.add('on');
        if (round === 0) {
          skip.disabled = false;
          skip.style.visibility = 'visible';
        }
      }
      if (alive) {
        label.textContent = 'MasyaAllah, kamu tenang!';
        count.textContent = '';
        await wait(900);
        finish();
      }
    })();
  });
}

function missionIntro(ctx, n, total, subject) {
  const text = ASK[subject] || 'Ayo kerjakan misinya!';
  speak(text);
  return new Promise((resolve) => {
    mount(
      ctx.root,
      h(
        'section',
        { class: 'screen' },
        h('p', { class: 'eyebrow' }, `Misi ${n} dari ${total} · ${SUBJECT_LABEL[subject]}`),
        sceneCard(ctx.plan.scene, ctx.host, text),
        h('div', { class: 'note' }, h('strong', {}, `Kondisi: ${ctx.condition.name}. `), ctx.condition.desc),
        h('div', { class: 'q-foot' }, h('button', { class: 'btn go big', onclick: () => (sfx.tap(), resolve()) }, 'Mulai misi'))
      )
    );
  });
}

function runMission(ctx, questions, subject) {
  const { root, state, condition, log, sessionNo } = ctx;
  return new Promise((resolve, reject) => {
    const queue = questions.map((q) => ({ q, skippedOnce: false, recorded: false }));
    const total = queue.length;
    let doneCount = 0;
    const examResults = [];
    let streak = 0;
    let wrongInRow = 0;
    const deadline = condition.timer ? Date.now() + total * 40000 : null;
    let timerId = null;
    let banner = null;

    const finish = async () => {
      clearInterval(timerId);
      if (condition.examMode && examResults.length) await examReview(root, examResults);
      resolve();
    };
    const closeBanner = () => {
      banner?.remove();
      banner = null;
    };
    const next = () => {
      closeBanner();
      if (!queue.length) return finish();
      if (deadline && Date.now() > deadline) {
        for (const item of queue) if (!item.recorded) record(item.q, null, true, 0, false);
        queue.length = 0;
        return timeUp(root).then(finish);
      }
      show(queue.shift());
    };

    function record(q, given, skipped, ms, hintUsed) {
      const correct = !skipped && isCorrect(q, given);
      recordAnswer(state, { t: new Date().toISOString(), id: q.id, subject: q.subject, topic: q.topic, level: q.level, correct, ms, skipped, hintUsed, condition: condition.id, sessionNo });
      if (!skipped) {
        log.answered += 1;
        if (correct) log.correct += 1;
        streak = correct ? Math.max(1, streak + 1) : Math.min(-1, streak - 1);
        adapt(state, q.subject, streak);
        if (Math.abs(streak) >= 4 || streak <= -2) streak = 0;
      }
      return correct;
    }

    function showBanner(kind, title, sub, btnLabel, onBtn, withStar = false) {
      closeBanner();
      banner = h(
        'div',
        { class: `banner ${kind}`, role: 'status' },
        h(
          'div',
          { class: 'row1' },
          kind === 'good' ? h('div', { class: 'ok', html: icon.check.replace('stroke="currentColor"', 'stroke="#fff"') + (withStar ? `<span class="burst" style="right:-16px;top:-14px">${icon.star}</span>` : '') }) : null,
          h('div', {}, h('p', { class: 'title' }, title), sub ? h('p', { class: 'sub', dir: 'auto' }, sub) : null)
        ),
        h('button', { class: `btn big ${kind === 'good' ? 'primary' : 'go'}`, onclick: () => (sfx.tap(), onBtn()) }, btnLabel)
      );
      root.append(banner);
    }

    function confirmExit() {
      showBanner('soft', 'Keluar dari misi?', 'Jawaban yang sudah masuk tetap tercatat, tapi misi ini belum selesai.', 'Lanjut main', closeBanner);
      banner.append(h('button', { class: 'btn ghost', onclick: () => (closeBanner(), clearInterval(timerId), reject(new Exit())) }, 'Keluar ke peta'));
    }

    function show(item) {
      const { q } = item;
      const shownAt = Date.now();
      let hintUsed = false;
      let firstTry = true;
      let answer = null; // nilai yang sedang dipilih/diketik
      const hintBox = h('p', { class: 'hint', hidden: true }, q.hint);
      const checkBtn = h('button', { class: 'btn primary big', disabled: true }, 'Periksa');
      const setAnswer = (v) => {
        answer = v;
        checkBtn.disabled = v == null || v === '' || (Array.isArray(v) && v.length !== q.answer.length);
      };

      const submit = () => {
        if (checkBtn.disabled) return;
        const given = answer;
        const ms = Date.now() - shownAt;
        const correct = isCorrect(q, given);
        if (!item.recorded) {
          record(q, given, false, ms, hintUsed);
          item.recorded = true;
        }
        if (condition.examMode) {
          examResults.push({ q, given, correct });
          doneCount += 1;
          return next();
        }
        if (correct) {
          wrongInRow = 0;
          doneCount += 1;
          sfx.correct();
          const praise = PRAISE[Math.floor(Math.random() * PRAISE.length)];
          speak(`MasyaAllah, benar! ${praise}`);
          return showBanner('good', 'MasyaAllah, benar!', praise, 'Lanjut', next, true);
        }
        sfx.wrong();
        wrongInRow += 1;
        if (condition.hints === 'auto' && firstTry && q.hint) {
          firstTry = false;
          hintUsed = true;
          hintBox.hidden = false;
          speak(`Belum tepat, tidak apa-apa. ${q.hint}`);
          showBanner('soft', 'Belum tepat, tidak apa-apa', `Petunjuk: ${q.hint}`, 'Coba lagi', () => {
            closeBanner();
            resetAnswer();
            if (wrongInRow >= 2) breathBtn.classList.add('pulse');
          });
          return;
        }
        doneCount += 1;
        const shown = Array.isArray(q.answer) ? q.answer.join(' ') : q.answer;
        speak('Tidak apa-apa. Kita lanjut, ya.');
        showBanner('soft', 'Tidak apa-apa', `Jawabannya: ${shown}`, 'Lanjut', next);
      };
      checkBtn.onclick = submit;

      const breathBtn = h('button', { class: 'btn ghost', onclick: async () => (closeBanner(), await breathing(root, state), show(item)) }, 'Napas dulu');
      const skipBtn = h(
        'button',
        {
          class: 'btn ghost',
          onclick: () => {
            state.jurus.lewati += 1;
            if (!item.skippedOnce) {
              item.skippedOnce = true;
              queue.push(item);
            } else {
              doneCount += 1;
              if (!item.recorded) record(q, null, true, Date.now() - shownAt, hintUsed);
            }
            next();
          },
        },
        item.skippedOnce ? 'Lewati' : 'Lewati dulu'
      );
      const hintBtn = condition.hints === 'button' && q.hint ? h('button', { class: 'btn ghost', onclick: () => ((hintUsed = true), (hintBox.hidden = false), speak(q.hint)) }, 'Petunjuk') : null;

      const timerBar = deadline ? h('div', { class: 'timer' }, h('div')) : null;
      if (timerBar) {
        clearInterval(timerId);
        const tick = () => (timerBar.firstChild.style.width = `${(Math.max(0, deadline - Date.now()) / (total * 40000)) * 100}%`);
        tick();
        timerId = setInterval(tick, 500);
      }
      const distractor = condition.distraction
        ? h('button', { class: 'distractor', 'aria-label': 'kupu-kupu', html: icon.butterfly, onclick: (e) => ((log.distracted += 1), e.currentTarget.remove()) })
        : null;

      const { area, reset: resetAnswer } = answerArea(q, setAnswer);
      const big = q.type === 'angka' && q.prompt.length < 14;

      mount(
        root,
        h(
          'section',
          { class: 'screen' },
          h(
            'div',
            { class: 'q-top' },
            h('button', { class: 'x', 'aria-label': 'Keluar', onclick: confirmExit, html: icon.close }),
            h('div', { class: 'progress', role: 'progressbar', 'aria-valuemin': 0, 'aria-valuemax': total, 'aria-valuenow': doneCount }, h('div', { style: { width: `${(doneCount / total) * 100}%` } })),
            h('span', { class: 'chip' }, `${doneCount + 1}/${total}`)
          ),
          timerBar,
          sceneCard(ctx.plan.scene, ctx.host, ASK[subject], { small: true }),
          h('div', { class: 'q-head' }, h('p', { class: 'eyebrow' }, `${SUBJECT_LABEL[q.subject]} · Level ${q.level}`), promptEl(q.prompt, condition.hints !== 'none', big)),
          area,
          hintBox,
          h('div', { class: 'q-tools' }, skipBtn, hintBtn, breathBtn),
          h('div', { class: 'q-foot' }, checkBtn),
          distractor
        )
      );
      // Bacakan soal (bagian huruf latin saja).
      if (!AR.test(q.prompt) || q.prompt.replace(/[؀-ۿ\s.،:_]/g, '').length > 6) speak(q.prompt);
    }

    next();
  });
}

// Teks Arab digabung per rangkaian supaya urutan kanan-ke-kiri tetap benar.
function promptEl(text, slow, big) {
  const RUN = /([؀-ۿ][؀-ۿ\s.،:_]*[؀-ۿ._]|[؀-ۿ])/g;
  let i = 0;
  const delay = () => (slow ? { animationDelay: `${i++ * 0.16}s` } : null);
  const parts = text.split(RUN).filter((p) => p !== '');
  return h(
    'p',
    { class: `prompt${slow ? ' slow' : ''}${big ? ' big' : ''}` },
    parts.map((part) =>
      AR.test(part) ? h('bdi', { class: 'ar', dir: 'rtl', style: delay() }, part.trim()) : part.split(/(\s+)/).map((w) => (w.trim() ? h('span', { style: delay() }, w) : w))
    )
  );
}

function answerArea(q, setAnswer) {
  if (q.type === 'angka') {
    const display = h('div', { class: 'num-display', 'aria-live': 'polite' }, ' ');
    let value = '';
    const press = (d) => {
      sfx.tap();
      value = d === 'hapus' ? value.slice(0, -1) : value.length < 5 ? value + d : value;
      display.textContent = value || ' ';
      setAnswer(value || null);
    };
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'hapus'];
    const area = h(
      'div',
      { style: { display: 'grid', gap: '10px' } },
      display,
      h('div', { class: 'numpad' }, keys.map((k) => (k ? h('button', { class: 'key', 'aria-label': k === 'hapus' ? 'Hapus' : k, onclick: () => press(k) }, k === 'hapus' ? '⌫' : k) : h('span'))))
    );
    return { area, reset: () => ((value = ''), (display.textContent = ' '), setAnswer(null)) };
  }

  if (q.type === 'susun') {
    const chosen = [];
    const rtl = q.rtl ? { dir: 'rtl' } : {};
    const answerRow = h('div', { class: 'susun-answer', ...rtl });
    const tray = h('div', { class: 'susun-tray', ...rtl });
    const cls = (t) => `piece${AR.test(t) ? '' : ' latin'}`;
    const render = () => {
      answerRow.replaceChildren(
        ...(chosen.length ? chosen.map((p, i) => h('button', { class: `${cls(p.text)} on`, onclick: () => (chosen.splice(i, 1), render()) }, p.text)) : [h('span', { class: 'muted', dir: 'ltr' }, 'Ketuk potongan sesuai urutan')])
      );
      tray.replaceChildren(
        ...q.pieces
          .map((text, idx) => ({ text, idx }))
          .filter((p) => !chosen.some((c) => c.idx === p.idx))
          .map((p) => h('button', { class: cls(p.text), onclick: () => (sfx.tap(), chosen.push(p), render()) }, p.text))
      );
      setAnswer(chosen.length === q.pieces.length ? chosen.map((c) => c.text) : null);
    };
    render();
    return { area: h('div', { style: { display: 'grid', gap: '12px' } }, answerRow, tray), reset: () => ((chosen.length = 0), render()) };
  }

  // pilihan & lengkapi
  const long = q.options.some((o) => o.length > 9);
  const tiles = q.options.map((opt) =>
    h('button', {
      class: `tile${AR.test(opt) ? ' ar' : ''}`,
      dir: 'auto',
      'aria-pressed': 'false',
      onclick: (e) => {
        sfx.tap();
        tiles.forEach((t) => (t.classList.remove('on'), t.setAttribute('aria-pressed', 'false')));
        e.currentTarget.classList.add('on');
        e.currentTarget.setAttribute('aria-pressed', 'true');
        setAnswer(opt);
      },
    }, opt)
  );
  return {
    area: h('div', { class: `options${long ? ' list' : ''}` }, tiles),
    reset: () => (tiles.forEach((t) => (t.classList.remove('on'), t.setAttribute('aria-pressed', 'false'))), setAnswer(null)),
  };
}

function examReview(root, results) {
  return new Promise((resolve) => {
    const n = results.filter((r) => r.correct).length;
    speak(`Misi ujian selesai. ${n} dari ${results.length} benar.`);
    mount(
      root,
      h(
        'section',
        { class: 'screen' },
        h('p', { class: 'eyebrow' }, 'Hasil Misi Ujian'),
        h('h1', {}, `${n} dari ${results.length} benar`),
        h('ul', { class: 'review' }, results.map((r) => h('li', { class: r.correct ? 'good' : 'soft' }, h('span', { dir: 'auto' }, r.q.prompt), h('strong', { dir: 'auto' }, Array.isArray(r.q.answer) ? r.q.answer.join(' ') : r.q.answer)))),
        h('div', { class: 'q-foot' }, h('button', { class: 'btn primary big', onclick: resolve }, 'Lanjut'))
      )
    );
  });
}

function timeUp(root) {
  speak('Waktu misi habis. Tidak apa-apa, petunjuk tetap kamu dapatkan.');
  return new Promise((resolve) => {
    mount(root, h('section', { class: 'screen center' }, h('h1', {}, 'Waktu misi habis'), h('p', {}, 'Tidak apa-apa! Detektif juga belajar mengatur waktu. Petunjuk tetap kamu dapatkan.'), h('button', { class: 'btn primary big', onclick: resolve }, 'Lanjut')));
  });
}

function bursts() {
  return [
    [18, 22], [78, 14], [8, 70], [86, 64], [46, 6],
  ].map(([x, y], i) => h('span', { class: 'burst', style: { left: `${x}%`, top: `${y}%`, animationDelay: `${i * 0.08}s` }, html: icon.star }));
}

function clueReveal(root, clue) {
  sfx.clue();
  speak(`Petunjuk baru! ${clue}`);
  return new Promise((resolve) => {
    mount(
      root,
      h(
        'section',
        { class: 'screen center' },
        h('div', { style: { position: 'relative', width: '100%' } }, bursts(), h('p', { class: 'eyebrow' }, 'Petunjuk baru!'), h('div', { class: 'clue-card reveal', style: { marginTop: '12px' } }, clue)),
        h('p', { class: 'muted', style: { fontWeight: 800 } }, 'Petunjuk disimpan di papan petunjuk.'),
        h('button', { class: 'btn primary big', onclick: resolve }, 'Lanjut')
      )
    );
  });
}

function deduction(ctx, d) {
  const { root, state } = ctx;
  speak(d.question);
  return new Promise((resolve) => {
    const clues = state.clues.filter((c) => c.chapter === 'ch1');
    let banner = null;
    const say = (kind, text, btn, onBtn) => {
      banner?.remove();
      banner = h('div', { class: `banner ${kind}`, role: 'status' }, h('p', { class: 'title' }, text), h('button', { class: `btn big ${kind === 'good' ? 'primary' : 'go'}`, onclick: onBtn }, btn));
      root.append(banner);
    };
    mount(
      root,
      h(
        'section',
        { class: 'screen' },
        h('p', { class: 'eyebrow' }, 'Saatnya menyimpulkan'),
        sceneCard(ctx.plan.scene, ctx.host, d.question),
        h('details', { class: 'clue-list' }, h('summary', {}, `Baca ulang ${clues.length} petunjuk`), h('ul', {}, clues.map((c) => h('li', {}, c.text)))),
        h(
          'div',
          { class: 'options list' },
          shuffle(d.options).map((o) =>
            h(
              'button',
              {
                class: 'tile',
                onclick: () => {
                  state.history.push({ t: new Date().toISOString(), id: 'deduksi-ch1', subject: 'deduksi', topic: 'Menyimpulkan', correct: o.correct, ms: 0, skipped: false });
                  speak(o.reply);
                  if (o.correct) {
                    sfx.clue();
                    say('good', o.reply, 'Lanjut', () => (banner.remove(), resolve()));
                  } else {
                    sfx.wrong();
                    say('soft', o.reply, 'Coba lagi', () => banner.remove());
                  }
                },
              },
              o.text
            )
          )
        )
      )
    );
  });
}

function ending(ctx, cliff, summary, newCondition) {
  const mins = Math.max(1, Math.round(summary.durationMs / 60000));
  speak(`Sesi selesai. ${cliff}`);
  return new Promise((resolve) => {
    mount(
      ctx.root,
      h(
        'section',
        { class: 'screen center' },
        h('div', { class: 'hero-bg' }),
        h('div', { style: { position: 'relative' } }, bursts(), h('div', { html: avatarSvg(ctx.state.look, 150, 'breathing-char') })),
        h('h1', {}, 'Sesi selesai!'),
        h('div', { class: 'story-line' }, cliff),
        h('p', { style: { fontWeight: 800 } }, `Kamu fokus ${mins} menit dan menjawab ${summary.answered} soal. MasyaAllah!`),
        newCondition ? h('p', { class: 'tagline' }, `Naik ke kondisi baru: ${newCondition.name}`) : null,
        h('button', { class: 'btn go big', onclick: resolve }, 'Kembali ke peta')
      )
    );
  });
}
