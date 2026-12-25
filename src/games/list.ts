import type { GameSet } from '../bank';
export type Mode = { id: string; name: string; text: string; is3d?: boolean; uses: 'questions' | 'pairs' | 'words'; group: '3d' | 'team' | 'solo' | 'word' };
export const GROUPS = [['3d', '3D ойындар'], ['team', 'Топпен ойнау'], ['solo', 'Сұрақ-жауап'], ['word', 'Сөз бен жұп']] as const;
const m = (group: Mode['group'], uses: Mode['uses'], id: string, name: string, text: string): Mode => ({ id, name, text, uses, group, is3d: group === '3d' });
export const MODES: Mode[] = [
  m('3d', 'questions', 'map', 'Қазақстан картасы', 'Бүркітпен 20 өңірге ұшып, картаны ашасыз. Жалғыз не 2–4 топпен.'),
  m('3d', 'questions', 'world', 'Әлем картасы', '3D глобуста 195 елге ұшып, астанасын, туын, көршілерін танисыз.'),
  m('3d', 'questions', 'race', 'Атпен жарыс', 'Дұрыс жауап атты алға шаптырады. Жалғыз не 2–4 топпен.'),
  m('3d', 'questions', 'eagle', 'Қыран', 'Бүркітпен ұшып, дұрыс жауап жазылған шеңберден өтіңіз.'),
  m('3d', 'questions', 'asyk', 'Асық ату', 'Сақаны көздеп, дұрыс жауаптың асығын атып түсіріңіз.'),
  m('3d', 'questions', 'archery', 'Жамбы ату', 'Тербелген жамбылардың ішінен дұрысын садақпен атыңыз.'),
  m('3d', 'questions', 'penalty', 'Пенальти', 'Дұрыс жауап гол болады, қатесін қақпашы ұстап қалады.'),
  m('3d', 'questions', 'basket', 'Баскетбол', 'Допты дұрыс жауаптың себетіне салыңыз.'),
  m('3d', 'questions', 'space', 'Ғарыш шайқасы', 'Зымыранмен дұрыс жауаптың астероидын жарыңыз.'),
  m('3d', 'questions', 'balloon', 'Әуе шары', 'Дұрыс шар көкке көтеріледі, қатесі жарылады.'),
  m('3d', 'questions', 'bridge', 'Тас өткел', 'Дұрыс тасқа секіріп, арғы жағаға өтіңіз. Қате тас батады.'),
  m('3d', 'questions', 'chest', 'Қазына сандығы', 'Төрт сандықтың біреуінде ғана алтын бар.'),
  m('3d', 'questions', 'tower', 'Мұнара', 'Әр дұрыс жауап мұнараны бір қабатқа биіктетеді.'),
  m('team', 'questions', 'teams', 'Ұпай алаңы', 'Топтар ұпайы әртүрлі сұрақтарды кезекпен таңдайды.'),
  m('team', 'questions', 'tug', 'Арқан тарту', 'Екі топ бір экранда қатар жауап беріп, арқанды өзіне тартады.'),
  m('team', 'questions', 'xo', 'Үш қатар', 'Дұрыс жауап берген топ ұяшыққа белгісін қояды.'),
  m('team', 'questions', 'ladders', 'Жылан мен баспалдақ', 'Дұрыс жауаптан кейін сүйек тастап, тақтамен жүресіз.'),
  m('team', 'questions', 'wheel', 'Бақыт дөңгелегі', 'Дөңгелек сұрақтың қанша ұпай тұратынын шешеді.'),
  m('team', 'questions', 'bomb', 'Сағатты бомба', 'Дұрыс жауап бомбаны келесі топқа береді. Кімде жарылады?'),
  m('solo', 'questions', 'quiz', 'Викторина', 'Әр сұраққа 20 секунд. Жылдам жауапқа көп ұпай.'),
  m('solo', 'questions', 'million', 'Миллионер', 'Ұпай баспалдағы және үш көмек: 50:50, зал, сұрақ ауыстыру.'),
  m('solo', 'questions', 'blitz', 'Блиц', '60 секундта қанша сұраққа дұрыс жауап бересіз?'),
  m('solo', 'questions', 'truth', 'Рас па, жалған ба?', 'Берілген жауаптың дұрыс-бұрысын тез шешіңіз.'),
  m('solo', 'questions', 'hidden', 'Құпия сурет', 'Әр дұрыс жауап суреттің бір бөлігін ашады.'),
  m('solo', 'questions', 'whack', 'Суыр ұста', 'Інінен шыққан суырлардың ішінен дұрыс жауабы барын басыңыз.'),
  m('solo', 'questions', 'snake', 'Жылан', 'Жыланды басқарып, дұрыс жауаптың әрпін жегізіңіз.'),
  m('solo', 'questions', 'maze', 'Лабиринт', 'Дұрыс жауап тұрған бұрышқа жол табыңыз.'),
  m('solo', 'questions', 'escape', 'Қамаудан шығу', 'Бес құлыпты ашып, құпия кодты жинап, есіктен шығыңыз.'),
  m('word', 'pairs', 'match', 'Сәйкестендіру', 'Ұғымды анықтамасымен жұптаңыз.'),
  m('word', 'pairs', 'memory', 'Жұбын тап', 'Жабық карталардан сәйкес жұпты есте сақтап табыңыз.'),
  m('word', 'pairs', 'cards', 'Карточкалар', 'Картаны аударып жаттаңыз. Білмегеніңіз қайта шығады.'),
  m('word', 'pairs', 'domino', 'Домино', 'Ұғым мен анықтаманы жалғап, тізбекті аяқтаңыз.'),
  m('word', 'pairs', 'bingo', 'Бинго', 'Анықтамасы айтылған ұғымды белгілеп, үш қатар жинаңыз.'),
  m('word', 'pairs', 'rain', 'Сөз жаңбыры', 'Керек ұғымды жерге түспей тұрып ұстап қалыңыз.'),
  m('word', 'pairs', 'type', 'Жауабын жаз', 'Анықтамасын оқып, ұғымды өзіңіз теріңіз.'),
  m('word', 'words', 'word', 'Сөз құра', 'Шашылған әріптерден анықтамаға сай ұғымды құраңыз.'),
  m('word', 'words', 'search', 'Сөз ізде', 'Әріп торынан жасырын ұғымдарды табыңыз.'),
  m('word', 'words', 'guess', 'Әріп тап', 'Жасырын сөзді әріптеп ашыңыз. Алты рет қана қателесуге болады.'),
  m('word', 'words', 'cross', 'Сөзжұмбақ', 'Анықтамалар бойынша торды толтырыңыз.'),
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
