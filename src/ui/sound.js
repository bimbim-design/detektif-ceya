// Efek suara pendek (tanpa musik), dibuat dengan Web Audio, tanpa file audio.
let ctx;
let enabled = true;

export const setSound = (on) => {
  enabled = on;
};

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  try {
    ctx = ctx || new (window.AudioContext || window.webkitAudioContext)();
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = type;
    o.frequency.value = freq;
    g.gain.setValueAtTime(gain, ctx.currentTime + start);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + start + dur);
    o.connect(g).connect(ctx.destination);
    o.start(ctx.currentTime + start);
    o.stop(ctx.currentTime + start + dur);
  } catch {
    /* suara bukan hal wajib */
  }
}

export const sfx = {
  correct: () => enabled && (tone(660, 0, 0.12), tone(880, 0.1, 0.18)),
  wrong: () => enabled && tone(220, 0, 0.2, 'triangle', 0.08),
  clue: () => enabled && (tone(523, 0, 0.12), tone(659, 0.12, 0.12), tone(784, 0.24, 0.25)),
  tap: () => enabled && tone(440, 0, 0.05, 'sine', 0.05),
};
