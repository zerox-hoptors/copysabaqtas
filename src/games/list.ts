import type { GameSet } from '../bank';
export type Mode = { id: string; name: string; text: string; is3d?: boolean; uses: 'questions' | 'pairs' | 'words' };
const m = (is3d: boolean, uses: Mode['uses'], id: string, name: string, text: string): Mode => ({ id, name, text, uses, is3d });
export const MODES: Mode[] = [
  m(true, 'questions', 'map', 'Қазақстан картасы', 'Бүркітпен 20 өңірге ұшып, картаны ашасыз. Жалғыз не 2–4 топпен.'),
  m(true, 'questions', 'world', 'Әлем картасы', '3D глобуста 195 елге ұшып, астанасын, туын, көршілерін танисыз.'),
  m(true, 'questions', 'race', 'Атпен жарыс', 'Дұрыс жауап атты алға шаптырады. Жалғыз не 2–4 топпен.'),
  m(true, 'questions', 'eagle', 'Қыран', 'Бүркітпен ұшып, дұрыс жауап жазылған шеңберден өтіңіз.'),
  m(true, 'questions', 'asyk', 'Асық ату', 'Сақаны көздеп, дұрыс жауаптың асығын атып түсіріңіз.'),
  m(true, 'questions', 'penalty', 'Пенальти', 'Дұрыс жауап гол болады, қатесін қақпашы ұстап қалады.'),
  m(false, 'questions', 'teams', 'Ұпай алаңы', 'Топтар ұпайы әртүрлі сұрақтарды кезекпен таңдайды.'),
  m(false, 'questions', 'tug', 'Арқан тарту', 'Екі топ бір экранда қатар жауап беріп, арқанды өзіне тартады.'),
  m(false, 'questions', 'quiz', 'Викторина', 'Әр сұраққа 20 секунд. Жылдам жауапқа көп ұпай.'),
  m(false, 'questions', 'million', 'Миллионер', 'Ұпай баспалдағы және үш көмек: 50:50, зал, сұрақ ауыстыру.'),
  m(false, 'pairs', 'match', 'Сәйкестендіру', 'Ұғымды анықтамасымен жұптаңыз.'),
  m(false, 'words', 'cross', 'Сөзжұмбақ', 'Анықтамалар бойынша торды толтырыңыз.'),
];
export const COUNT3D = MODES.filter(x => x.is3d).length;
/** Pictures of the 3D games, bundled so that a saved HTML game has them too. */
export const ART3D: Record<string, string> = Object.fromEntries(Object.entries(import.meta.glob<string>('../assets/games/*.webp', { eager: true, import: 'default', query: '?url' })).map(([k, v]) => [k.split('/').pop()!.slice(0, -5), v]));
/** One-word terms that letter games can use, with their clue. */
export function wordsOf(set: GameSet, max = 12) {
  const ok = (s: string) => /^[\p{L}]+$/u.test(s) && s.length >= 3 && s.length <= max, seen = new Set<string>();
  return set.pairs.flatMap(([a, b]) => ok(a) ? [{ word: a.toUpperCase(), clue: b }] : ok(b) ? [{ word: b.toUpperCase(), clue: a }] : []).filter(w => !seen.has(w.word) && seen.add(w.word));
}
let ctx: AudioContext | null = null;
/** A saved HTML game may open where storage is blocked. */
export const store = { get(k: string) { try { return localStorage.getItem(k) } catch { return null } }, set(k: string, v: string) { try { localStorage.setItem(k, v) } catch { /* private window or a file */ } } };
export const sound = { on: store.get('sound') !== '0' };
export function beep(kind: 'good' | 'bad' | 'win') {
  if (!sound.on) return;
  try {
    ctx ??= new AudioContext();
    const notes = kind === 'good' ? [660, 880] : kind === 'bad' ? [220, 165] : [523, 659, 784, 1047];
    notes.forEach((f, i) => {
      const o = ctx!.createOscillator(), g = ctx!.createGain(), t = ctx!.currentTime + i * .11;
      o.type = kind === 'bad' ? 'sawtooth' : 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(.12, t); g.gain.exponentialRampToValueAtTime(.001, t + .22);
      o.connect(g).connect(ctx!.destination); o.start(t); o.stop(t + .24);
    });
  } catch { /* sound is optional */ }
}
