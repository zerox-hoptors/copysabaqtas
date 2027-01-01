// Every piece of text a teacher sees in one file of a lesson, in Kazakh. The browser and the server take the same list, so what the server translates is what the page shows.
import { find, SUBJECTS } from './plan.js';
import { bookOf } from './plan/one.js';
import { slidesOf } from './lesson.js';
import { drawing, dress } from './scene/index.js';

const LEAVE = new Set(['art', 'pill', 'kind', 'id', 'source', 'space', 'lang', 'w', 'subject', 'room', 'stage']);
/** The same object with every text changed by `f`. Names of kinds, drawings and formulas stay. */
export const walk = (x, f) => typeof x === 'string' ? f(x) : Array.isArray(x) ? x.map(y => walk(y, f)) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, LEAVE.has(k) ? v : walk(v, f)])) : x;
/** Puts a file of a lesson into Russian after everything in it has been chosen. Answers, names or meanings that came out alike keep their Kazakh word beside them, so a test never has two equal answers. */
export function turned(x, say) {
  const apart = a => { const out = a.map(say), same = out.map(s => s.toLowerCase()); return out.map((s, i) => same.indexOf(same[i]) !== same.lastIndexOf(same[i]) && s !== a[i] ? `${s} (${a[i]})` : s) };
  const go = (x, k) => typeof x === 'string' ? say(x) : Array.isArray(x) ? /^(options|table|bank)$/.test(k) ? apart(x) : k === 'terms' ? apart(x.map(t => t[0])).map((a, i) => [a, say(x[i][1])]) : x.map(y => go(y, '')) : x && typeof x === 'object' ? Object.fromEntries(Object.entries(x).map(([k, v]) => [k, LEAVE.has(k) ? v : go(v, k)])) : x;
  return go(x, '');
}
/** What the AI or a person wrote for a laboratory, the bank of games or a trial test, as one object that `turned` can change. */
export const labText = f => f && { slide: f.slide.map(s => Array.isArray(s[2]) ? [s[1], s[2]] : [s[1], s[6]]), read: f.read.map(r => [r[1], r[2]]), goals: f.goals.map(g => g[0]), tell: f.tell.map(x => x.slice(0, 2)), quiz: f.quiz.map(q => ({ q: q[0], options: q.slice(1) })) };
export const labBack = (f, t) => f && { ...f, slide: f.slide.map((s, i) => Array.isArray(s[2]) ? [s[0], t.slide[i][0], t.slide[i][1], s[3]] : [s[0], t.slide[i][0], ...s.slice(2, 6), t.slide[i][1]]), read: f.read.map((r, i) => [r[0], t.read[i][0], t.read[i][1], r[3]]), goals: f.goals.map((g, i) => [t.goals[i], g[1]]), tell: f.tell.map((x, i) => [...t.tell[i], x[2]]), quiz: t.quiz.map(q => [q.q, ...q.options]) };
/** Every text with words in it. */
export const stringsOf = x => { const out = new Set(); walk(x, s => { if (/[Ѐ-ӿ]{2}|^[Ѐ-ӿ]$/.test(s)) out.add(s); return s }); return [...out] };
const GREY = { deep: '000000', main: '000000', pale: '000000', spark: '000000' };
/** «sheets» is a sheet of the pack of a term: its test does not know the longer lesson. */
/** What the presenters of a video say. */
export const filmText = c => ({ hook: c.hook, points: c.points, terms: c.terms, questions: c.questions.slice(0, 1), exit: c.exit });
export const KINDS = ['deck', 'film', 'plan', 'sheet', 'sheets', 'exam'], WHOLE = ['lab', 'bank', 'ubt'];
/** Texts for reading in the tests of Kazakh stay Kazakh. */
export const study = e => e?.l && SUBJECTS.indexOf(e.l.subject) === 0 ? { ...e, tasks: e.tasks.map(t => t.typeNo === 4 ? { ...t, text: t.text.split('\n')[0], answer: '', descriptors: [] } : t) } : e;

/** Texts of Russian and English lessons are left as they are, only what is Kazakh in them is translated. */
export const leftOf = (id, list) => { const s = Number(id.split('-')[1]); return s === 2 || s === 3 ? list.filter(x => /[әғқңөұүһі]/i.test(x) || (s === 3 && /[а-яё]{3}/i.test(x))) : list };

/** `core` is a lesson written earlier by the AI or a sample. */
export async function textsOf(id, kind, { core = null, points } = {}) {
  const l = find(await bookOf(id), id), out = new Set(), take = s => { out.add(s); return s }; if (!l || Boolean(l.kind) !== (kind === 'exam')) return [];
  if (kind === 'deck') {
    const d = await (await import('./deck/index.js')).lessonDeck(id, core); if (!d) return [];
    walk(dress(slidesOf(d.core, { ...l, subject: l.course }), SUBJECTS.indexOf(l.course), GREY, take), take); walk([d.core.questions, d.core.terms], take);
  } else if (kind === 'film') {
    const d = await (await import('./deck/index.js')).lessonDeck(id, core); if (d) walk(filmText(d.core), take);
  } else if (kind === 'plan') {
    const { handOf, qmj } = await import('./qmj/index.js'), { textsOfPlan } = await import('./qmj/plan.js'), c = await (await import('./deck/index.js')).written(id);
    if (c) { const plan = qmj(l, c, await handOf(id)); textsOfPlan(plan).forEach(take); drawing(SUBJECTS.indexOf(l.subject), [l.topic, ...c.points.map(p => p.h)], take) }
  } else if (kind !== 'exam') walk(await (await import('./sheet.js')).sheet(id, kind === 'sheet' ? await (await import('./deck/index.js')).written(id) || core : null), take);
  else { const { examOf } = await import('./exam.js'); for (const variant of [1, 2]) walk(study(await examOf(id, { points, variant })), take) }
  return [...out].filter(Boolean);
}
