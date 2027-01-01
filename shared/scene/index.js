// Chooses a drawing for every slide. A drawing is taken by the words of the slide itself; when none fits, a picture is made from the slide's own text: steps, parts, a formula, dates or an example.
import nature from './nature.js';
import people from './people.js';
import { arrow, block, circ, K, L, path, plain, rect, S, seg, text, W, words, Y } from './pen.js';

const ALL = [...nature, ...people], whole = x => x[1].source === '.';
/** The first drawing of the subject called by one of the texts; the texts go from the most important one. */
export function find(subject, texts, used) {
  for (const t of texts) { const s = String(t || '').toLowerCase(), x = ALL.find(x => !whole(x) && x[0].includes(subject) && x[1].test(s) && !used?.has(x)); if (x) return x }
  return null;
}
/** A drawing about the subject itself, for a title that calls none. */
const WORDS = ['кітап', 'кітап', 'book', 'book', 'фигура', 'функция', 'фигура', 'компьютер', 'құжат', 'құжат', 'глобус', 'өсімдік', 'реакция', 'зертхана', 'глобус', '', 'отбас', '', 'заң', '', 'заң', 'заң'];
// Steps of a laboratory lesson: their names say nothing about what to draw, the lesson's own picture does.
const STEP = /^(мақсат|жабдық|жұмыс барысы|барысы|қорытынды|идея|есептеу|қателік|дәлдік|өлшеу|нәтиже)$/i;
const common = subject => ALL.find(x => whole(x) && x[0].includes(subject)) || find(subject, [WORDS[subject]]);
const FORMULA = /(?:^|[\s(:;,])([A-Za-zΑ-Ωα-ω∠Δ√∑][A-Za-zΑ-Ωα-ω₀-₉⁰-⁹'′()·²³/ ]{0,16} = [^.;:→«»\n]*?)(?=$|[;:→\n]|,\s|\.\s|\.$| болса| –)/u;
/** A formula inside a sentence, or an empty string. */
export const formulaOf = s => { const f = (FORMULA.exec(String(s || ''))?.[1] || '').trim(); return f.length > 4 && /=.*[A-Za-zα-ω]/.test(f) && f.length < 34 && !/[а-яәғқңөұүһі]{4}/i.test(f) ? f : '' };
const yearsOf = s => [...String(s || '').matchAll(/(?<!\d)(1[0-9]{3}|20[0-3][0-9]|[5-9][0-9]{2})(?=[ –-]*(ж|–\d))/g)].map(m => m[1]);

const chain = (list, c) => { const n = list.length, h = Math.min(84, (480 - 22 * (n - 1)) / n), top = (560 - n * h - 22 * (n - 1)) / 2; return plain('#' + c.pale) + list.map((s, i) => { const y = top + i * (h + 22); return rect(70, y, 420, h, i % 2 ? '#' + c.deep : '#' + c.main, 18) + circ(104, y + h / 2, 20, W) + text(104, y + h / 2 + 9, String(i + 1), 26, '#' + c.main) + block(s, 136, y + 4, 340, h - 8, 32, W) + (i ? path(`M266 ${y - 18}h28l-14 15z`, '#' + c.spark) : '') }).join('') };
const hub = (list, name, c) => { const n = list.length, at = list.map((_, i) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [Math.round(280 + Math.cos(a) * 184), Math.round(280 + Math.sin(a) * 206)] }); return plain('#' + c.pale) + at.map(([x, y]) => seg(280, 280, x, y, '#' + c.main, 5)).join('') + circ(280, 280, 92, '#' + c.deep) + block(name, 204, 220, 152, 120, 30, W) + at.map(([x, y], i) => rect(x - 86, y - 40, 172, 80, W, 18, i % 2 ? '#' + c.main : '#' + c.spark, 5) + block(list[i], x - 78, y - 36, 156, 72, 27)).join('') };
const formula = (f, c) => { let g = plain('#' + c.pale); for (let i = 28; i < 560; i += 56) g += path(`M${i} 0V560M0 ${i}H560`, 'none', '#ffffff', 3); return g + rect(50, 180, 460, 200, W, 30, '#' + c.main, 7) + block(f, 74, 200, 412, 160, 78, '#' + c.main) };
const dates = (y, c) => plain('#' + c.pale) + arrow(40, 300, 530, 300, '#' + c.deep, 9) + y.map((v, i) => { const x = 90 + i * (370 / Math.max(1, y.length - 1)); return circ(x, 300, 20, '#' + c.spark, W, 6) + seg(x, 300, x, i % 2 ? 380 : 220, '#' + c.main, 5) + rect(x - 62, i % 2 ? 372 : 156, 124, 66, '#' + c.main, 14) + text(x, i % 2 ? 418 : 202, v, 38, W) }).join('');
const sample = (s, c) => plain('#' + c.pale) + rect(56, 70, 448, 420, W, 24) + rect(56, 70, 448, 76, '#' + c.main, 24) + rect(56, 110, 448, 36, '#' + c.main) + text(86, 120, 'Мысал', 34, W, 'start') + [434, 464].map(x => circ(x, 108, 9, W)).join('') + block(s, 84, 160, 392, 310, 42);
const list = (heads, k, c) => { const n = heads.length, h = Math.min(92, (480 - 16 * (n - 1)) / n), top = (560 - n * h - 16 * (n - 1)) / 2; return plain('#' + c.pale) + heads.map((s, i) => { const y = top + i * (h + 16), on = i === k; return rect(on ? 40 : 66, y, on ? 480 : 428, h, on ? '#' + c.main : W, 18) + circ((on ? 40 : 66) + 44, y + h / 2, 22, on ? '#' + c.spark : L) + text((on ? 40 : 66) + 44, y + h / 2 + 10, String(i + 1), 28, K) + block(s, (on ? 40 : 66) + 78, y + 4, on ? 386 : 336, h - 8, 32, on ? W : S) }).join('') };
const asking = c => plain('#' + c.main) + circ(280, 280, 210, '#ffffff22') + circ(280, 280, 150, '#ffffff22') + text(280, 400, '?', 340, W, 'middle', 800) + circ(96, 110, 18, '#' + c.spark) + circ(470, 450, 26, '#' + c.spark) + circ(460, 96, 12, W);
const team = c => plain('#' + c.pale) + [[130, 330, '#' + c.main], [280, 290, '#' + c.spark], [430, 330, '#' + c.deep]].map(([x, y, f]) => circ(x, y - 96, 44, '#F2C39B') + path(`M${x - 44} ${y - 100}a44 44 0 0 1 88 0q-44-22-88 0z`, K) + path(`M${x - 66} ${y + 70}v-60q0-54 66-54t66 54v60z`, f)).join('') + rect(40, 396, 480, 34, '#B98A5B', 10) + rect(80, 430, 26, 90, '#8F6844') + rect(454, 430, 26, 90, '#8F6844') + path('M60 60h170q18 0 18 18v44q0 18-18 18H130l-30 28v-28H60q-18 0-18-18V78q0-18 18-18z', W) + [86, 144, 202].map(x => circ(x, 100, 9, '#' + c.main)).join('') + path('M330 40h170q18 0 18 18v44q0 18-18 18H470v28l-30-28H330q-18 0-18-18V58q0-18 18-18z', '#' + c.main) + path('M380 82l18 18 36-40', 'none', Y, 10);
const flag = c => plain('#' + c.pale) + path('M20 480L200 200L300 340L370 240L540 480z', '#' + c.main) + path('M200 200L300 340L250 330L200 270L160 300L140 294z', W) + seg(200, 204, 200, 80, K, 8) + path('M204 80h110l-26 32 26 32H204z', '#' + c.spark) + path('M60 480Q130 400 150 380T196 220', 'none', '#' + c.spark, 7, '14 14') + rect(0, 476, 560, 84, '#' + c.deep);

/** The drawing called by the topic of a lesson or by one of its ideas, or an empty string. */
export function drawing(subject, texts, say = null) { const own = words.say; if (say) words.say = say; try { const x = find(subject, texts); return x ? x[2]() : '' } finally { words.say = own } }

/** Adds `art` (the inside of an SVG, 560 × 560) and `pill` (a formula) to the slides. `c` holds the four colours of the subject. The drawing is chosen by the Kazakh words; `say` puts its own words into another language. */
export function dress(slides, subject, c, say = null) {
  if (say) { const own = words.say; words.say = say; try { return dress(slides, subject, c) } finally { words.say = own } }
  const used = new Set(), points = slides.filter(s => s.kind === 'point'), heads = points.map(s => s.title), topic = slides[0]?.title || '', section = slides[0]?.sub || '';
  const take = x => { if (x) used.add(x); return x && x[2]() };
  const front = find(subject, [topic, ...heads, section]) || common(subject), first = front ? take(front) : list(heads, -1, c), seen = new Map();
  let k = -1;
  return slides.map(s => {
    if (s.kind === 'title' || s.kind === 'goals') return { ...s, art: first };
    if (s.kind === 'hook') return { ...s, art: asking(c) };
    if (s.kind === 'group') return { ...s, art: team(c) };
    if (s.kind === 'exit') return { ...s, art: flag(c) };
    if (s.kind === 'task') return s.text.length > 230 ? s : { ...s, art: first };
    if (s.kind !== 'point') return s;
    k++; const f = formulaOf(s.text), pill = f ? { pill: f } : {}, step = STEP.test(s.title), by = step ? null : find(subject, [s.title]);
    // The name of an idea may call the drawing of the title once more, but two ideas never share one.
    if (by && !seen.has(by)) { seen.set(by, 1); return { ...s, ...pill, art: take(by) } }
    if (s.flow) return { ...s, art: chain(s.flow, c) };
    if (s.tiles) return { ...s, art: hub(s.tiles, s.title, c) };
    const years = [...new Set(yearsOf(`${s.text} ${s.ex}`))].sort((a, b) => a - b); if (years.length > 1 && years.length < 6) return { ...s, art: dates(years, c) };
    const near = step ? null : take(find(subject, [s.text], used)); if (near) return { ...s, ...pill, art: near };
    if (f) return { ...s, art: formula(f, c) };
    // An example told in the picture is not repeated under the text.
    if (s.ex && s.ex.length < 170) return { ...s, ex: '', art: sample(s.ex, c) };
    if (step) return { ...s, art: first };
    return { ...s, art: take(find(subject, [topic, section], used)) || list(heads, k, c) };
  });
}
