// Narasi suara pakai mesin suara bawaan HP (bahasa Indonesia). Tanpa musik.
// Teks Arab (matan, mufradat) TIDAK dibacakan: lafaznya bisa salah.

let enabled = true;
let voice = null;

export const setVoice = (on) => {
  enabled = on;
  if (!on) stop();
};

const supported = () => typeof window !== 'undefined' && 'speechSynthesis' in window;

function pickVoice() {
  if (!supported()) return null;
  const vs = speechSynthesis.getVoices();
  return vs.find((v) => /^id(-|_)ID/i.test(v.lang)) || vs.find((v) => /^id/i.test(v.lang)) || null;
}
if (supported()) {
  voice = pickVoice();
  speechSynthesis.onvoiceschanged = () => (voice = pickVoice());
}

// Buang huruf Arab dan simbol yang tidak enak dibacakan.
export function speakable(text) {
  return String(text || '')
    .replace(/[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]+/g, ' ')
    .replace(/×/g, ' kali ')
    .replace(/(\d)\s*:\s*(\d)/g, '$1 dibagi $2')
    .replace(/___/g, ' titik-titik ')
    .replace(/[→…]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function speak(text) {
  if (!enabled || !supported()) return;
  const t = speakable(text);
  if (!t || t.length < 2) return;
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(t);
  u.lang = 'id-ID';
  if (voice) u.voice = voice;
  u.rate = 0.95;
  u.pitch = 1.05;
  speechSynthesis.speak(u);
}

export function stop() {
  if (supported()) speechSynthesis.cancel();
}
