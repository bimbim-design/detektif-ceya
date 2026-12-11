// Satu sesi permainan: cerita -> jurus napas -> misi (soal) -> petunjuk -> penutup.
import { h, mount, wait, today } from '../ui/dom.js';
import { sfx } from '../ui/sound.js';
import { tenant, SUBJECT_LABEL } from '../config/tenant.js';
import { chapter1 } from '../story/chapter1.js';
import { pickQuestions, isCorrect } from '../questions/pick.js';
import { CONDITIONS, adapt, recordAnswer, finishSession, saveState, rustyTopics } from '../game/state.js';



export async function sessionScreen(app, params = {}) {
  const { root, state } = app;
  const chapter = chapter1;
  const plan = params.practice ? practicePlan(state) : chapter.sessions[state.sessionIndex];
  const condition = CONDITIONS[state.ladder];
  const startedAt = Date.now();
  const log = { answered: 0, correct: 0, distracted: 0 };
  const sessionNo = state.sessions.length + 1;
  const fill = (text) => text.replaceAll('{nama}', app.profile?.name || tenant.playerName);

  // ---------- 1. cerita pembuka ----------
  for (const line of plan.intro) await dialog(root, plan.title, fill(line));

  // ---------- 2. jurus napas ----------
  await breathing(root, state, 'Jurus pertama detektif: tarik napas pelan 3 kali.');

  // ---------- 3. misi ----------
  const missions = plan.missions.filter((m) => tenant.subjects.includes(m.subject));
  for (let i = 0; i < missions.length; i++) {
    const m = missions[i];
    const qs = pickQuestions(state, app.bank, m.subject, m.count);
    if (!qs.length) continue;
    await missionIntro(root, i + 1, missions.length, m.subject, condition);
    await runMission(app, qs, condition, log, sessionNo);
    await saveState(app.storage, state);
    if (m.clue) {
      state.clues.push({ chapter: chapter.id, session: state.sessionIndex, text: m.clue });
      await saveState(app.storage, state);
      await clueReveal(root, m.clue);
    }
  }

  // ---------- 4. menyimpulkan (sesi terakhir) ----------
  if (plan.deduction) await deduction(root, plan.deduction, state);

  // ---------- 5. penutup ----------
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
  await ending(root, plan.cliff, summary, climbed ? CONDITIONS[state.ladder] : null);
  app.go('home');
}

// Sesi latihan tanpa cerita: membersihkan topik berkarat (atau latihan umum).
function practicePlan(state) {
  const rusty = rustyTopics(state).map((r) => r.subject);
  const subjects = [...new Set(rusty.length ? rusty : tenant.subjects)].slice(0, 3);
  return {
    title: 'Bersihkan karat',
    intro: ['Alat detektif perlu dirawat supaya tetap tajam.', 'Ayo latih lagi topik yang lama tidak dipakai!'],
    missions: subjects.map((subject) => ({ subject, count: 4, clue: null })),
    cliff: 'Alat-alatmu berkilau lagi. Siap untuk kasus berikutnya!',
  };
}

// ================= bagian-bagian layar =================

function dialog(root, title, text) {
  return new Promise((resolve) => {
    mount(
      root,
      h(
        'section',
        { class: 'screen story' },
        h('p', { class: 'eyebrow' }, title),
        h('div', { class: 'bubble' }, text),
        h('button', { class: 'btn primary big', onclick: () => (sfx.tap(), resolve()) }, 'Lanjut')
      )
    );
  });
}

export function breathing(root, state, caption = 'Tarik napas... tahan... hembuskan.') {
  state.jurus.napas += 1;
  return new Promise((resolve) => {
    let round = 0;
    const label = h('p', { class: 'breath-label' }, 'Tarik napas...');
    const counter = h('p', { class: 'muted' }, 'Putaran 1 dari 3');
    const skip = h('button', { class: 'btn ghost', disabled: true, onclick: () => (clearInterval(timer), resolve()) }, 'Sudah tenang');
    mount(
      root,
      h('section', { class: 'screen center' }, h('p', { class: 'eyebrow' }, 'Jurus Napas'), h('p', {}, caption), h('div', { class: 'breath-circle' }), label, counter, skip)
    );
    const phases = ['Tarik napas...', 'Tahan...', 'Hembuskan pelan...'];
    let phase = 0;
    const timer = setInterval(() => {
      phase = (phase + 1) % 3;
      label.textContent = phases[phase];
      if (phase === 0) {
        round += 1;
        skip.disabled = false;
        if (round >= 3) {
          clearInterval(timer);
          resolve();
          return;
        }
        counter.textContent = `Putaran ${round + 1} dari 3`;
      }
    }, 2000);
  });
}

function missionIntro(root, n, total, subject, condition) {
  return new Promise((resolve) => {
    mount(
      root,
      h(
        'section',
        { class: 'screen center' },
        h('p', { class: 'eyebrow' }, `Misi ${n} dari ${total}`),
        h('h2', {}, SUBJECT_LABEL[subject]),
        h('p', { class: 'badge' }, `Kondisi: ${condition.name}`),
        h('p', { class: 'muted' }, condition.desc),
        h('button', { class: 'btn primary big', onclick: () => (sfx.tap(), resolve()) }, 'Mulai misi')
      )
    );
  });
}

function runMission(app, questions, condition, log, sessionNo) {
  const { root, state } = app;
  return new Promise((resolve) => {
    const queue = questions.map((q) => ({ q, skippedOnce: false }));
    const examResults = [];
    let streak = 0;
    let wrongInRow = 0;
    const deadline = condition.timer ? Date.now() + questions.length * 40000 : null;
    let timerId = null;

    const finish = async () => {
      clearInterval(timerId);
      if (condition.examMode && examResults.length) await examReview(root, examResults);
      resolve();
    };

    const next = () => {
      if (!queue.length) return finish();
      if (deadline && Date.now() > deadline) {
        for (const item of queue) if (!item.recorded) record(item.q, null, true, 0, false);
        queue.length = 0;
        return timeUp(root).then(finish);
      }
      const item = queue.shift();
      show(item);
    };

    function record(q, given, skipped, ms, hintUsed) {
      const correct = !skipped && isCorrect(q, given);
      recordAnswer(state, {
        t: new Date().toISOString(),
        id: q.id,
        subject: q.subject,
        topic: q.topic,
        level: q.level,
        correct,
        ms,
        skipped,
        hintUsed,
        condition: condition.id,
        sessionNo,
      });
      if (!skipped) {
        log.answered += 1;
        if (correct) log.correct += 1;
        streak = correct ? Math.max(1, streak + 1) : Math.min(-1, streak - 1);
        adapt(state, q.subject, streak);
        if (Math.abs(streak) >= 4 || streak <= -2) streak = 0;
      }
      return correct;
    }

    function show(item) {
      const { q } = item;
      const shownAt = Date.now();
      let hintUsed = false;
      let firstTry = true;
      const hintBox = h('p', { class: 'hint', hidden: true }, q.hint);
      const feedback = h('p', { class: 'feedback', role: 'status' });

      const submit = async (given) => {
        const ms = Date.now() - shownAt;
        const correct = isCorrect(q, given);
        if (condition.examMode) {
          record(q, given, false, ms, hintUsed);
          examResults.push({ q, given, correct });
          return next();
        }
        if (correct) {
          if (!item.recorded) (record(q, given, false, ms, hintUsed), (item.recorded = true));
          wrongInRow = 0;
          sfx.correct();
          feedback.textContent = 'Benar! Satu langkah lebih dekat ke petunjuk.';
          feedback.className = 'feedback good';
          await wait(900);
          return next();
        }
        sfx.wrong();
        if (!item.recorded) (record(q, given, false, ms, hintUsed), (item.recorded = true));
        wrongInRow += 1;
        if (condition.hints === 'auto' && firstTry && q.hint) {
          firstTry = false;
          hintUsed = true;
          hintBox.hidden = false;
          feedback.textContent = 'Belum tepat. Baca petunjuknya, lalu coba sekali lagi.';
          feedback.className = 'feedback soft';
          if (wrongInRow >= 2) offerBreath();
          return false;
        }
        const shownAnswer = Array.isArray(q.answer) ? q.answer.join(' ') : q.answer;
        feedback.textContent = `Tidak apa-apa. Jawabannya: ${shownAnswer}`;
        feedback.className = 'feedback soft';
        await wait(1800);
        next();
      };

      const breathBtn = h(
        'button',
        { class: 'btn ghost small', onclick: async () => (await breathing(root, state), show(item)) },
        'Napas dulu'
      );
      function offerBreath() {
        breathBtn.classList.add('pulse');
        breathBtn.textContent = 'Mau tarik napas dulu?';
      }

      const skipBtn = h(
        'button',
        {
          class: 'btn ghost small',
          onclick: () => {
            state.jurus.lewati += 1;
            if (!item.skippedOnce) {
              item.skippedOnce = true;
              queue.push(item);
            } else if (!item.recorded) {
              record(q, null, true, Date.now() - shownAt, hintUsed);
            }
            next();
          },
        },
        item.skippedOnce ? 'Lewati' : 'Lewati dulu'
      );

      const hintBtn =
        condition.hints === 'button' && q.hint
          ? h('button', { class: 'btn ghost small', onclick: () => ((hintUsed = true), (hintBox.hidden = false)) }, 'Petunjuk')
          : null;

      const timerBar = deadline ? h('div', { class: 'timer' }, h('div', { class: 'timer-fill' })) : null;
      if (timerBar) {
        clearInterval(timerId);
        const total = questions.length * 40000;
        const tick = () => {
          const left = Math.max(0, deadline - Date.now());
          timerBar.firstChild.style.width = `${(left / total) * 100}%`;
        };
        tick();
        timerId = setInterval(tick, 500);
      }

      const distractor = condition.distraction
        ? h('button', {
            class: 'distractor',
            'aria-label': 'kupu-kupu',
            onclick: (e) => {
              log.distracted += 1;
              e.currentTarget.remove();
            },
          })
        : null;

      mount(
        root,
        h(
          'section',
          { class: 'screen question' },
          h(
            'div',
            { class: 'q-top' },
            h('span', { class: 'badge' }, `${SUBJECT_LABEL[q.subject]} · Level ${q.level}`),
            h('span', { class: 'muted' }, `Sisa ${queue.length + 1} soal`)
          ),
          timerBar,
          promptEl(q.prompt, condition.hints !== 'none'),
          answerArea(q, submit),
          hintBox,
          feedback,
          h('div', { class: 'q-tools' }, skipBtn, hintBtn, breathBtn),
          distractor
        )
      );
    }

    next();
  });
}

// "Baca perintah pelan": kata disorot satu per satu di kondisi yang masih dibantu.
function promptEl(text, slow) {
  // Teks Arab digabung per rangkaian (bukan per kata) supaya urutan kanan-ke-kiri tetap benar.
  const AR_RUN = /([؀-ۿ][؀-ۿ\s.،:_]*[؀-ۿ._]|[؀-ۿ])/g;
  let i = 0;
  const delay = () => (slow ? { animationDelay: `${i++ * 0.18}s` } : null);
  const parts = text.split(AR_RUN).filter((p) => p !== '');
  return h(
    'p',
    { class: `prompt${slow ? ' slow' : ''}` },
    parts.map((part) =>
      /[؀-ۿ]/.test(part)
        ? h('bdi', { class: 'ar', dir: 'rtl', style: delay() }, part.trim())
        : part.split(/(\s+)/).map((w) => (w.trim() ? h('span', { style: delay() }, w) : w))
    )
  );
}

function answerArea(q, submit) {
  if (q.type === 'angka') {
    const display = h('div', { class: 'num-display' }, ' ');
    let value = '';
    const press = (d) => {
      sfx.tap();
      if (d === 'hapus') value = value.slice(0, -1);
      else if (value.length < 5) value += d;
      display.textContent = value || ' ';
    };
    const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'hapus', '0', 'jawab'];
    return h(
      'div',
      { class: 'numpad-wrap' },
      display,
      h(
        'div',
        { class: 'numpad' },
        keys.map((k) =>
          h(
            'button',
            {
              class: `key${k === 'jawab' ? ' primary' : ''}`,
              onclick: () => (k === 'jawab' ? value && submit(value) : press(k)),
            },
            k === 'hapus' ? '⌫' : k === 'jawab' ? 'Jawab' : k
          )
        )
      )
    );
  }

  if (q.type === 'susun') {
    const chosen = [];
    const answerRow = h('div', { class: `susun-answer${q.rtl ? ' rtl' : ''}`, dir: q.rtl ? 'rtl' : 'ltr' });
    const tray = h('div', { class: `susun-tray${q.rtl ? ' rtl' : ''}`, dir: q.rtl ? 'rtl' : 'ltr' });
    const render = () => {
      answerRow.replaceChildren(
        ...(chosen.length
          ? chosen.map((p, i) =>
              h('button', { class: 'piece on', onclick: () => (chosen.splice(i, 1), render()) }, p.text)
            )
          : [h('span', { class: 'muted' }, 'Ketuk potongan di bawah sesuai urutan')])
      );
      tray.replaceChildren(
        ...q.pieces
          .map((text, idx) => ({ text, idx }))
          .filter((p) => !chosen.some((c) => c.idx === p.idx))
          .map((p) => h('button', { class: 'piece', onclick: () => (sfx.tap(), chosen.push(p), render()) }, p.text))
      );
    };
    render();
    return h(
      'div',
      { class: 'susun' },
      answerRow,
      tray,
      h(
        'button',
        {
          class: 'btn primary',
          onclick: async () => {
            if (chosen.length !== q.pieces.length) return;
            const ok = await submit(chosen.map((c) => c.text));
            if (ok === false) {
              chosen.length = 0; // coba lagi dari awal
              render();
            }
          },
        },
        'Jawab'
      )
    );
  }

  // pilihan & lengkapi
  return h(
    'div',
    { class: 'options' },
    q.options.map((opt) =>
      h('button', { class: `option${/[؀-ۿ]/.test(opt) ? ' ar' : ''}`, dir: 'auto', onclick: () => submit(opt) }, opt)
    )
  );
}

function examReview(root, results) {
  return new Promise((resolve) => {
    const n = results.filter((r) => r.correct).length;
    mount(
      root,
      h(
        'section',
        { class: 'screen' },
        h('p', { class: 'eyebrow' }, 'Hasil Misi Ujian'),
        h('h2', {}, `${n} dari ${results.length} benar`),
        h(
          'ul',
          { class: 'review' },
          results.map((r) =>
            h(
              'li',
              { class: r.correct ? 'good' : 'soft' },
              h('span', { dir: 'auto' }, r.q.prompt),
              h('strong', { dir: 'auto' }, Array.isArray(r.q.answer) ? r.q.answer.join(' ') : r.q.answer)
            )
          )
        ),
        h('button', { class: 'btn primary big', onclick: resolve }, 'Lanjut')
      )
    );
  });
}

function timeUp(root) {
  return new Promise((resolve) => {
    mount(
      root,
      h(
        'section',
        { class: 'screen center' },
        h('h2', {}, 'Waktu misi habis'),
        h('p', {}, 'Tidak apa-apa! Detektif juga belajar mengatur waktu. Petunjuk tetap kamu dapatkan.'),
        h('button', { class: 'btn primary big', onclick: resolve }, 'Lanjut')
      )
    );
  });
}

function clueReveal(root, clue) {
  sfx.clue();
  return new Promise((resolve) => {
    mount(
      root,
      h(
        'section',
        { class: 'screen center' },
        h('p', { class: 'eyebrow' }, 'Petunjuk baru!'),
        h('div', { class: 'clue-card reveal' }, '🔍 ', clue),
        h('p', { class: 'muted' }, 'Petunjuk disimpan di papan misteri.'),
        h('button', { class: 'btn primary big', onclick: resolve }, 'Lanjut')
      )
    );
  });
}

function deduction(root, d, state) {
  return new Promise((resolve) => {
    const reply = h('p', { class: 'feedback', role: 'status' });
    const clues = state.clues.filter((c) => c.chapter === 'ch1');
    mount(
      root,
      h(
        'section',
        { class: 'screen' },
        h('p', { class: 'eyebrow' }, 'Saatnya menyimpulkan'),
        h('details', { class: 'clue-list' }, h('summary', {}, `Baca ulang ${clues.length} petunjuk`), h('ul', {}, clues.map((c) => h('li', {}, c.text)))),
        h('h2', {}, d.question),
        h(
          'div',
          { class: 'options' },
          d.options.map((o) =>
            h(
              'button',
              {
                class: 'option',
                onclick: async () => {
                  state.history.push({ t: new Date().toISOString(), id: 'deduksi-ch1', subject: 'deduksi', topic: 'Menyimpulkan', correct: o.correct, ms: 0, skipped: false });
                  reply.textContent = o.reply;
                  reply.className = `feedback ${o.correct ? 'good' : 'soft'}`;
                  if (o.correct) {
                    sfx.clue();
                    await wait(2600);
                    resolve();
                  } else sfx.wrong();
                },
              },
              o.text
            )
          )
        ),
        reply
      )
    );
  });
}

function ending(root, cliff, summary, newCondition) {
  return new Promise((resolve) => {
    const mins = Math.max(1, Math.round(summary.durationMs / 60000));
    mount(
      root,
      h(
        'section',
        { class: 'screen center' },
        h('p', { class: 'eyebrow' }, 'Sesi selesai'),
        h('div', { class: 'bubble' }, cliff),
        h('p', {}, `Kamu fokus ${mins} menit dan menjawab ${summary.answered} soal. MasyaAllah!`),
        newCondition ? h('p', { class: 'badge big' }, `Naik ke kondisi baru: ${newCondition.name}`) : null,
        h('button', { class: 'btn primary big', onclick: resolve }, 'Kembali ke markas')
      )
    );
  });
}
