// One ready lesson is one small set of facts, tasks and questions. The slides, the worksheet and the games all grow from it,
// so they always agree with each other.
import { normalizeGame } from './docs.js';

const str = (v, n = 600) => String(v ?? '').replace(/\*\*|\|/g, '').replace(/[ \t]+/g, ' ').trim().slice(0, n);
const rows = v => (Array.isArray(v) ? v : []);
/** Checks what the AI wrote. Throws when a part is missing, so that a half-empty lesson is never stored. */
export function normalizeCore(raw) {
  const { questions, pairs } = normalizeGame({ questions: raw?.questions, pairs: raw?.terms });
  const points = rows(raw.points).map(p => ({ h: str(p?.h, 90), t: str(p?.t, 700), ex: str(p?.ex, 400) })).filter(p => p.h && p.t).slice(0, 6);
  const tasks = rows(raw.tasks).map(t => ({ level: ['A', 'B', 'C'].includes(t?.level) ? t.level : 'A', text: str(t?.text, 900), answer: str(t?.answer, 900), steps: rows(t?.steps).map(s => str(s, 200)).filter(Boolean).slice(0, 4) })).filter(t => t.text && t.answer && t.steps.length).slice(0, 6);
  const core = { goals: rows(raw.goals).map(g => str(g, 300)).filter(Boolean).slice(0, 4), hook: { q: str(raw.hook?.q), a: str(raw.hook?.a) }, points, terms: pairs, group: { name: str(raw.group?.name, 80), text: str(raw.group?.text, 900), answer: str(raw.group?.answer, 900) }, tasks, questions: questions.slice(0, 12), values: str(raw.values, 400), home: str(raw.home, 500), exit: str(raw.exit, 300) };
  const empty = [[!core.goals.length, 'goals'], [!core.hook.q || !core.hook.a, 'hook'], [points.length < 3, 'points (кемінде 3)'], [!core.group.text || !core.group.answer, 'group'], [tasks.length < 3, 'tasks (кемінде 3)'], [questions.length < 5, 'questions (кемінде 5)'], [!core.home, 'home'], [!core.exit, 'exit']].filter(x => x[0]).map(x => x[1]);
  if (empty.length) throw Error('Толық емес: ' + empty.join(', '));
  return core;
}
const lines = a => a.filter(Boolean).join('\n');
const LEVEL = { A: 'А деңгейі', B: 'В деңгейі', C: 'С деңгейі' };
/** The parts of a lesson with their share of the time; the plan and the board use the same ones. */
export const STAGES = [['Сабақтың басы', 5], ['Жаңа білім', 13], ['Топтық жұмыс', 8], ['Жеке жұмыс', 9], ['Білімді тексеру', 5], ['Сабақтың соңы', 5]];

const bare = g => g.replace(/^[\d.]+\s*/, '').replace(/[,;]:\s*/g, ': ').trim();
/** How a short text is best shown: steps joined by arrows, a set of tiles, or plain words. */
export function lookOf(t = '') {
  const x = t.trim().replace(/\.$/, ''), flow = x.split(/\s*→\s*/);
  if (flow.length > 2 && flow.length < 7 && flow.every(p => p && p.length < 34)) return { flow };
  const tiles = x.split(/[,;]\s+/); if (!/[.:?!–=]\s|=/.test(x) && tiles.length > 2 && tiles.length < 9 && tiles.every(p => p && p.length < 26)) return { tiles };
  return {};
}
/** Slides for the board, for the preview and for PowerPoint. `answer` stays hidden until the teacher opens it. */
export function slidesOf(c, o) {
  const s = (stage, kind, title, x = {}) => ({ stage, kind, title, ...x }), goals = (c.goals?.length ? c.goals : (o.objective || '').split('\n')).map(bare).filter(Boolean).slice(0, 3), quiz = c.questions.slice(0, 5);
  // Two or three short ideas stand on one slide side by side: a slide with three words on it is an empty slide.
  const short = c.points.length > 1 && c.points.length < 4 && c.points.every(p => p.t.length < 95 && (p.ex || '').length < 70);
  return [
    s(0, 'title', o.topic, { text: `${o.subject}, ${o.grade}-сынып`, sub: o.section || '' }),
    ...(goals.length ? [s(0, 'goals', 'Бүгін үйренеміз', { items: goals })] : []),
    ...(c.hook.q ? [s(0, 'hook', 'Ойланып көрейік', { text: c.hook.q, answer: c.hook.a })] : []),
    ...(short ? [s(1, 'cards', 'Басты ойлар', { cards: c.points })] : c.points.length > 2 ? [s(1, 'map', 'Сабақтың картасы', { items: c.points.map(p => p.h) })] : []),
    ...(short ? [] : c.points).map((p, i) => s(1, 'point', p.h, { text: p.t, ex: p.ex, n: i + 1, ...lookOf(p.t) })),
    ...(c.terms.length > 3 ? [s(1, 'terms', 'Есте сақтаймыз', { terms: c.terms.slice(0, 6) })] : []),
    ...(c.group?.text ? [s(2, 'group', c.group.name || 'Топтық жұмыс', { text: c.group.text, answer: c.group.answer })] : []),
    ...c.tasks.map((t, i) => s(3, 'task', `${i + 1}-тапсырма`, { text: t.text, answer: t.answer, level: LEVEL[t.level], n: i + 1 })),
    ...quiz.map((q, i) => s(4, 'quiz', `${i + 1}-сұрақ`, { q, n: i + 1 })),
    s(5, 'exit', 'Қорытынды', { text: c.exit, home: c.home }),
  ];
}
export const gameOf = (c, o) => ({ title: o.topic.slice(0, 200), subject: o.subject, questions: c.questions, pairs: c.terms });
