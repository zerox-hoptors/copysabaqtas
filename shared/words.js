// Every piece of text a teacher sees in one file of a lesson, in Kazakh. The browser and the server take the same list, so what the server translates is what the page shows.
import { find, SUBJECTS } from './plan.js';
import { BOOK } from './plan/index.js';
import { slidesOf } from './lesson.js';
import { dress } from './scene/index.js';

const LEAVE = new Set(['art', 'pill', 'kind', 'id', 'source', 'space', 'lang', 'w', 'subject', 'room', 'stage']);
/** The same object with every text changed by `f`. Names of kinds, drawings and formulas stay. */
export const walk = (x, f) => typeof x === 'string' ? f(x) : Array.isArray(x) ? x.map(y => walk(y, f)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, LEAVE.has(k) ? v : walk(v, f)])) : x;
/** Puts a file of a lesson into Russian after everything in it has been chosen. Answers, names or meanings that came out alike keep their Kazakh word beside them, so a test never has two equal answers. */
export function turned(x, say) {
  const apart = a => { const out = a.map(say), same = out.map(s => s.toLowerCase()); return out.map((s, i) => same.indexOf(same[i]) !== same.lastIndexOf(same[i]) && s !== a[i] ? `${s} (${a[i]})` : s) };
  const go = (x, k) => typeof x === 'string' ? say(x) : Array.isArray(x) ? /^(options|table|bank)$/.test(k) ? apart(x) : k === 'terms' ? apart(x.map(t => t[0])).map((a, i) => [a, say(x[i][1])]) : x.map(y => go(y, '')) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, LEAVE.has(k) ? v : go(v, k)])) : x;
  return go(x, '');
}
const GREY = { deep: '000000', main: '000000', pale: '000000', spark: '000000' };
/** «sheets» is a sheet of the pack of a term: its test does not know the longer lesson. */
export const KINDS = ['deck', 'plan', 'sheet', 'sheets', 'exam'];
/** Texts for reading in the tests of Kazakh stay Kazakh. */
export const study = e => e?.l && SUBJECTS.indexOf(e.l.subject) === 0 ? { ...e, tasks: e.tasks.map(t => t.typeNo === 4 ? { ...t, text: t.text.split('\n')[0], answer: '', descriptors: [] } : t) } : e;

/** `core` is a lesson written earlier by the AI or a sample. */
export async function textsOf(id, kind, { core = null, sample = null, points } = {}) {
  const l = find(BOOK, id), out = new Set(), take = s => { out.add(s); return s }; if (!l || Boolean(l.kind) !== (kind === 'exam')) return [];
  if (kind === 'deck') {
    const d = await (await import('./deck/index.js')).lessonDeck(id, core); if (!d) return [];
    walk(dress(slidesOf(d.core, { ...l, subject: l.course }), SUBJECTS.indexOf(l.course), GREY, take), take); walk([d.core.questions, d.core.terms], take);
  } else if (kind === 'plan') {
    const { fromSample, handOf, qmj } = await import('./qmj/index.js');
    for (const line of qmj(l, {}, await handOf(id) || (sample && fromSample(sample))).split('\n')) if (line.startsWith('|')) { if (!/^\|[-|]+$/.test(line)) line.slice(1, -1).split('|').forEach(c => take(c.trim().replace(/<br>/g, '\n'))) } else take(line.replace(/^(#+|[*-]) /, ''));
  } else if (kind !== 'exam') walk(await (await import('./sheet.js')).sheet(id, kind === 'sheet' ? await (await import('./deck/index.js')).written(id) || core : null), take);
  else { const { examOf } = await import('./exam.js'); for (const variant of [1, 2]) walk(study(await examOf(id, { points, variant })), take) }
  return [...out].filter(Boolean);
}
