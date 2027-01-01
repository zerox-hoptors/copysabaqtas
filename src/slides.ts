// What the slides on the board and in PowerPoint have in common: colours of a subject and the size of letters. Lengths are in hundredths of the slide's width.
import { SUBJECTS } from './api';
import { gameOf, slidesOf, type About, type Core } from '../shared/lesson.js';
import { dress } from '../shared/scene/index.js';
import { turned } from '../shared/words.js';
import { lang, say } from './lang';

export type Theme = { deep: string; main: string; pale: string; spark: string };
const T = (deep: string, main: string, pale: string, spark = 'FFC83D'): Theme => ({ deep, main, pale, spark });
const KAZ = T('12355B', '2466AD', 'EAF2FB'), LIT = T('4A1942', '94377A', 'FAEEF6'), RUS = T('5B1A1A', 'B83227', 'FCEEEC'), ENG = T('1B2A6B', '3D57CF', 'ECEFFD', 'FF9A4D'), SUM = T('0B4540', '0F7A71', 'E6F6F4'), INFO = T('1C2536', '3F5FE8', 'EEF2FF', '4FE0A8'), PAST = T('4F2D0E', 'A35A15', 'FBF2E6', 'FFD166'), LAND = T('12452A', '237A4B', 'E9F7EE'), CHEM = T('35196D', '7142CF', 'F2ECFD', '6FE8CB'), PHYS = T('0F2E4F', '1968AE', 'E8F3FC', 'FF9A4D'), ARTS = T('6B1A35', 'C23560', 'FDEDF2'), DUTY = T('222D44', '46618B', 'EEF2F8', 'FF9A4D');
const ALL = [KAZ, LIT, RUS, ENG, SUM, SUM, SUM, INFO, PAST, PAST, LAND, LAND, CHEM, PHYS, LAND, ARTS, LAND, ARTS, DUTY, DUTY, DUTY, DUTY, INFO, DUTY, ARTS, DUTY, DUTY];
export const themeOf = (subject: string) => ALL[SUBJECTS.indexOf(subject)] || KAZ;
/** Colours of the three levels and of the four answers. */
export const LEVELS: Record<string, string> = { А: '177245', В: 'A85A00', С: 'B0243A' }, FOUR = ['B0243A', '1F4FB0', '8A5200', '17693F'];
/** The largest letters with which a text fills a box w × h and does not leave it. */
export function size(text: string, w: number, h: number, max: number, min = 1.35) {
  const word = Math.max(1, ...text.split(/\s/).map(x => x.length)); let f = Math.min(max, w / (word * .7));
  for (; f > min; f -= .1) { const per = Math.floor(w / (f * .56)), rows = text.split('\n').reduce((n, l) => n + Math.max(1, Math.ceil(l.length / per)), 0); if (rows * f * 1.36 <= h) break }
  return Math.max(min, Math.round(f * 10) / 10);
}
/** The slides of a lesson with a drawing on each that has a place for one. */
export const deckOf = (c: Core, o: About) => { const s = slidesOf(c, o), n = SUBJECTS.indexOf(o.subject), t = themeOf(o.subject); return lang !== 'kk' ? turned(dress(s, n, t, say), say) : dress(s, n, t) };
/** The lesson itself for games and tests, in the language of the site. */
export const gameIn = (c: Core, o: About) => { const g = gameOf(c, o); return lang !== 'kk' ? { ...g, title: say(g.title), questions: turned(g.questions, say), pairs: turned({ terms: g.pairs }, say).terms } : g };
export const FACES = ['Түсіндім', 'Сұрағым бар', 'Көмек керек'];
