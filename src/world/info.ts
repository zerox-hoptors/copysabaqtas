import { shuffle, type Question } from '../bank';
import flags from '../assets/world/flags.webp';
import { ROWS } from './data';

export type Country = { id: string; part: string; name: string; capital: string; fact: string; money: string; tongue: string; near: string[]; km: number; people: number; flag: number };
export const COUNTRIES: Country[] = ROWS.map(([id, part, name, capital, fact, money, tongue, near, km, people], flag) => ({ id, part, name, capital, fact, money, tongue, near: near ? near.split(' ') : [], km, people, flag }));
const BY = Object.fromEntries(COUNTRIES.map(c => [c.id, c]));
/** Puts the texts about the countries into Russian, before the game is shown. */
export function rename(w: Record<string, string[]>) { for (const c of COUNTRIES) if (w[c.id]) { const [name, capital, fact, money, tongue] = w[c.id]; Object.assign(c, { name, capital, fact, money, tongue }) } }
export const country = (id: string) => BY[id];
export const PARTS: Record<string, string> = { eu: 'Еуропа', as: 'Азия', af: 'Африка', na: 'Солтүстік Америка', sa: 'Оңтүстік Америка', oc: 'Аустралия және Океания' };
export const FLAGS = { src: flags, cols: 14, w: 112, h: 84 };
/** Style of a flag cut from the common sheet. */
export const flagStyle = (id: string) => { const n = BY[id].flag, rows = Math.ceil(COUNTRIES.length / FLAGS.cols); return { backgroundImage: `url(${flags})`, backgroundSize: `${FLAGS.cols * 100}% ${rows * 100}%`, backgroundPosition: `${n % FLAGS.cols / (FLAGS.cols - 1) * 100}% ${Math.floor(n / FLAGS.cols) / (rows - 1) * 100}%` } };
const digits = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, ' '), one = (n: number) => (n >= 100 ? String(Math.round(n)) : n.toFixed(1).replace(/\.0$/, '').replace('.', ','));
export const people = (n: number) => 'шамамен ' + (n >= 1e9 ? one(n / 1e9) + ' млрд' : n >= 1e6 ? one(n / 1e6) + ' млн' : n >= 1e4 ? Math.round(n / 1e3) + ' мың' : digits(Math.round(n / 100) * 100));
export const area = (n: number) => (n >= 1e6 ? one(n / 1e6) + ' млн' : n < 10 ? String(n).replace('.', ',') : digits(Math.round(n))) + ' км²';

// Flags that pupils cannot tell apart never meet in one question.
const TWINS = ['TD RO MD AD', 'ID MC PL SG', 'NL LU PY HR', 'IE CI IT', 'SN ML GN CM', 'AU NZ FJ TV', 'VE CO EC', 'NO IS DK FI SE', 'SI SK RU RS', 'HN SV NI GT AR', 'YE SY IQ EG SD', 'JO PS KW AE', 'QA BH', 'IN NE', 'LR US MY', 'GH BF BO ET', 'BE DE', 'AT LV PE'].map(x => x.split(' '));
const twins = (a: string, b: string) => TWINS.some(t => t.includes(a) && t.includes(b));
// These lie in two parts of the world, or are counted differently.
const TWO = 'RU TR KZ EG GE AZ AM CY ID TL PA TT'.split(' ');
const root = (s: string) => s.toLowerCase().slice(0, 4), given = (value: string, c: Country) => value.toLowerCase().split(/[\s-]+/).some(w => root(w) === root(c.name));
/** Options that start with `flag:` are shown as pictures. */
export function worldQuestion(id: string, seed: number): Question {
  const c = BY[id], same = shuffle(COUNTRIES.filter(x => x !== c && x.part === c.part)), rest = [...same, ...shuffle(COUNTRIES.filter(x => x !== c && x.part !== c.part))];
  const ask = (q: string, right: string, wrong: string[], why: string): Question | null => { const three = [...new Set(wrong)].filter(x => x && x !== right).slice(0, 3); if (three.length < 3) return null; const options = shuffle([right, ...three]); return { q: `${c.name}. ${q}`, options, answer: options.indexOf(right), why } };
  const odd = (s: string) => /[(,/]/.test(s), kinds: (() => Question | null)[] = [
    () => odd(c.capital) || given(c.capital, c) || given(c.name, { ...c, name: c.capital }) ? null : ask('Астанасы қай қала?', c.capital, rest.filter(x => !odd(x.capital)).map(x => x.capital), `Астанасы: ${c.capital}.`),
    () => ask('Туы қайсы?', 'flag:' + id, rest.filter((x, i, all) => !twins(id, x.id) && !all.slice(0, i).some(y => twins(y.id, x.id))).map(x => 'flag:' + x.id), c.fact),
    () => { const n = shuffle(c.near).map(x => BY[x]).filter(Boolean)[0]; return n ? ask('Қай елмен шектеседі?', n.name, rest.filter(x => !c.near.includes(x.id)).map(x => x.name), `Көршілері: ${c.near.map(x => BY[x]?.name).filter(Boolean).join(', ')}.`) : null },
    () => odd(c.money) || given(c.money, c) ? null : ask('Ақшасы қалай аталады?', c.money, rest.filter(x => !odd(x.money)).map(x => x.money), `Ақшасы: ${c.money}.`),
    () => odd(c.tongue) || given(c.tongue, c) ? null : ask('Мемлекеттік тілі қайсы?', c.tongue, rest.filter(x => !odd(x.tongue)).map(x => x.tongue), `Мемлекеттік тілі: ${c.tongue}.`),
    () => TWO.includes(id) ? null : ask('Дүниенің қай бөлігінде?', PARTS[c.part], shuffle(Object.keys(PARTS).filter(x => x !== c.part)).map(x => PARTS[x]), `Дүние бөлігі: ${PARTS[c.part]}.`),
  ];
  // The capital and the flag come most often; a second try brings another kind.
  const line = shuffle([0, 0, 0, 1, 1, 2, 2, 3, 4, 5]).filter((x, i, a) => a.indexOf(x) === i), first = line.slice(seed % 2), last = line.slice(0, seed % 2);
  for (const k of [...first, ...last]) { const q = kinds[k](); if (q) return q }
  return kinds[1]()!;
}
