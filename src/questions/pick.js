// Memilih soal untuk satu misi: utamakan topik berkarat, lalu soal yang belum lama muncul.
import { makeMathQuestion } from './math.js';
import { shuffle } from '../ui/dom.js';
import { rustyTopics } from '../game/state.js';

export function pickQuestions(state, bank, subject, count) {
  const level = state.levels[subject] || 1;

  if (subject === 'matematika') {
    return Array.from({ length: count }, () => prepare(makeMathQuestion(level)));
  }

  const pool = (bank[subject] || []).filter((q) => q.level <= level);
  const usable = pool.length ? pool : bank[subject] || [];
  if (!usable.length) return [];

  const rusty = new Set(rustyTopics(state).filter((r) => r.subject === subject).map((r) => r.topic));
  const recent = new Set(state.history.slice(-40).map((a) => a.id));
  const ranked = shuffle(usable).sort((a, b) => score(b) - score(a));
  function score(q) {
    return (rusty.has(q.topic) ? 2 : 0) + (recent.has(q.id) ? 0 : 1) + (q.level === level ? 0.5 : 0);
  }

  const out = [];
  for (let i = 0; out.length < count; i++) out.push(prepare(ranked[i % ranked.length]));
  return out;
}

export function prepare(q) {
  const copy = { ...q };
  if (q.options) copy.options = shuffle(q.options);
  if (q.type === 'susun') copy.pieces = shuffle(q.answer);
  return copy;
}

export function isCorrect(q, given) {
  if (q.type === 'susun') return Array.isArray(given) && given.join('|') === q.answer.join('|');
  return String(given).trim() === String(q.answer).trim();
}
