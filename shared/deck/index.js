// Slides of every lesson. The hand-written ones are complete lessons; the others are put together from the lesson plan. No AI service is asked.
import { handOf } from '../qmj/index.js';
import { sheet } from '../sheet.js';

const of = f => async () => (await f()).default;
export const DECKS = {
  '5-0': of(() => import('./5-0.js')),
  '7-7': of(() => import('./7-7.js')),
  '7-10': of(() => import('./7-10.js')),
  '7-12': of(() => import('./7-12.js')),
  '7-13': of(() => import('./7-13.js')),
  '7-20': of(() => import('./7-20.js')),
  '7-26': of(() => import('./7-26.js')),
  '8-13': of(() => import('./8-13.js')),
  '11-5': of(() => import('./11-5.js')),
  '11-6': of(() => import('./11-6.js')),
  '11-7': of(() => import('./11-7.js')),
  '11-21': of(() => import('./11-21.js')),
  '11-26': of(() => import('./11-26.js')),
  '11-8': of(() => import('./11-8.js')),
  '11-10': of(() => import('./11-10.js')),
  '11-9': of(() => import('./11-9.js')),
  '11-18': of(() => import('./11-18.js')),
  '11-19': of(() => import('./11-19.js')),
  '11-22': of(() => import('./11-22.js')),
  '11-25': of(() => import('./11-25.js')),
  '11-23': of(() => import('./11-23.js')),
  '11-0': of(() => import('./11-0.js')),
  '11-1': of(() => import('./11-1.js')),
  '11-2': of(() => import('./11-2.js')),
  '11-3': of(() => import('./11-3.js')),
  '9-0': of(() => import('./9-0.js')),
  '9-1': of(() => import('./9-1.js')),
  '9-2': of(() => import('./9-2.js')),
  '9-3': of(() => import('./9-3.js')),
  '9-5': of(() => import('./9-5.js')),
  '9-6': of(() => import('./9-6.js')),
  '9-7': of(() => import('./9-7.js')),
  '9-8': of(() => import('./9-8.js')),
  '9-9': of(() => import('./9-9.js')),
  '9-10': of(() => import('./9-10.js')),
  '9-11': of(() => import('./9-11.js')),
  '9-12': of(() => import('./9-12.js')),
  '9-13': of(() => import('./9-13.js')),
  '9-15': of(() => import('./9-15.js')),
  '9-18': of(() => import('./9-18.js')),
  '9-21': of(() => import('./9-21.js')),
  '9-23': of(() => import('./9-23.js')),
  '9-26': of(() => import('./9-26.js')),
  '8-0': of(() => import('./8-0.js')),
  '8-1': of(() => import('./8-1.js')),
  '8-2': of(() => import('./8-2.js')),
  '8-3': of(() => import('./8-3.js')),
  '8-5': of(() => import('./8-5.js')),
  '8-6': of(() => import('./8-6.js')),
  '8-8': of(() => import('./8-8.js')),
  '8-7': of(() => import('./8-7.js')),
  '8-9': of(() => import('./8-9.js')),
  '8-10': of(() => import('./8-10.js')),
  '8-11': of(() => import('./8-11.js')),
  '8-12': of(() => import('./8-12.js')),
  '8-15': of(() => import('./8-15.js')),
  '8-21': of(() => import('./8-21.js')),
  '8-23': of(() => import('./8-23.js')),
  '8-26': of(() => import('./8-26.js')),
  '7-0': of(() => import('./7-0.js')),
  '7-1': of(() => import('./7-1.js')),
  '7-2': of(() => import('./7-2.js')),
  '7-3': of(() => import('./7-3.js')),
  '7-5': of(() => import('./7-5.js')),
  '7-6': of(() => import('./7-6.js')),
  '7-8': of(() => import('./7-8.js')),
  '7-9': of(() => import('./7-9.js')),
  '7-11': of(() => import('./7-11.js')),
  '7-15': of(() => import('./7-15.js')),
  '7-23': of(() => import('./7-23.js')),
  '6-0': of(() => import('./6-0.js')),
  '6-1': of(() => import('./6-1.js')),
  '6-2': of(() => import('./6-2.js')),
  '6-3': of(() => import('./6-3.js')),
  '6-4': of(() => import('./6-4.js')),
  '6-7': of(() => import('./6-7.js')),
  '6-8': of(() => import('./6-8.js')),
  '6-9': of(() => import('./6-9.js')),
  '6-14': of(() => import('./6-14.js')),
  '6-15': of(() => import('./6-15.js')),
  '6-17': of(() => import('./6-17.js')),
  '6-20': of(() => import('./6-20.js')),
  '6-23': of(() => import('./6-23.js')),
  '6-26': of(() => import('./6-26.js')),
  '5-1': of(() => import('./5-1.js')),
  '5-7': of(() => import('./5-7.js')),
  '5-20': of(() => import('./5-20.js')),
  '5-8': of(() => import('./5-8.js')),
  '5-9': of(() => import('./5-9.js')),
  '5-14': of(() => import('./5-14.js')),
  '5-15': of(() => import('./5-15.js')),
  '5-17': of(() => import('./5-17.js')),
  '5-23': of(() => import('./5-23.js')),
  '5-26': of(() => import('./5-26.js')),
  '5-3': of(() => import('./5-3.js')),
  '5-2': of(() => import('./5-2.js')),
  '5-4': of(() => import('./5-4.js')),
  '4-0': of(() => import('./4-0.js')),
  '4-7': of(() => import('./4-7.js')),
  '4-24': of(() => import('./4-24.js')),
  '4-14': of(() => import('./4-14.js')),
  '4-15': of(() => import('./4-15.js')),
  '4-16': of(() => import('./4-16.js')),
  '4-17': of(() => import('./4-17.js')),
  '4-23': of(() => import('./4-23.js')),
  '4-1': of(() => import('./4-1.js')),
  '10-0': of(() => import('./10-0.js')),
  '10-1': of(() => import('./10-1.js')),
  '10-2': of(() => import('./10-2.js')),
  '10-3': of(() => import('./10-3.js')),
  '10-5': of(() => import('./10-5.js')),
  '10-6': of(() => import('./10-6.js')),
  '10-7': of(() => import('./10-7.js')),
  '10-8': of(() => import('./10-8.js')),
  '10-9': of(() => import('./10-9.js')),
  '10-10': of(() => import('./10-10.js')),
  '10-11': of(() => import('./10-11.js')),
  '10-12': of(() => import('./10-12.js')),
  '10-13': of(() => import('./10-13.js')),
  '10-18': of(() => import('./10-18.js')),
  '10-19': of(() => import('./10-19.js')),
  '10-21': of(() => import('./10-21.js')),
  '10-22': of(() => import('./10-22.js')),
  '10-23': of(() => import('./10-23.js')),
  '10-25': of(() => import('./10-25.js')),
  '10-26': of(() => import('./10-26.js')),
  '11-11': of(() => import('./11-11.js')),
  '11-12': of(() => import('./11-12.js')),
  '11-13': of(() => import('./11-13.js')),
};
/** A complete lesson written by hand, or null. */
export const written = async id => { const f = DECKS[id.split('-').slice(0, 2).join('-')]; return f ? (await f())[id] || null : null };
const flat = s => String(s || '').toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
/** A question belongs to the lesson when it asks about the lesson's own ideas or tasks, not about a neighbour's. */
const ours = (q, h) => {
  const own = [...(h.points || []).flat(), ...(h.terms || []).flat(), ...(h.tasks || []).map(t => t[1]), ...(h.ask || []).flat()].map(flat).filter(x => x.length > 2), text = flat(q.q.replace(/[.:]? *(Бұл не|Что это|What is it)\?$/, '')), right = flat(q.options[q.answer]);
  return own.some(x => x === text || (text.length > 11 && x.includes(text)) || (x.length > 11 && text.includes(x))) || (h.points || []).some(p => flat(p[0]) === right || (flat(p[0]).length > 3 && text.includes(flat(p[0]))));
};
const dot = s => /[.!?…:»)]$/.test(s) ? s : s + '.';
/** A shorter lesson from the material of its plan. */
export async function gathered(id) {
  const [h, w] = await Promise.all([handOf(id), sheet(id)]); if (!w) return null;
  const said = String(h.open?.[1] || '').split('– ').slice(1).join('– ').trim(), got = String(h.open?.[2] || '').split('Күтілетін жауап: ')[1] || '';
  const answers = w.parts.map((p, i) => ({ ...p, a: w.key[i][1] })), points = (h.points || []).map(p => ({ h: p[0], t: p[1], ex: p[2] || '' }));
  // The lessons of grade 8 Kazakh carry a whole text, or rules, in place of points.
  if (!points.length && h.text) h.text.slice(1).forEach((t, i) => points.push({ h: i ? `${h.text[0]}, ${i + 1}-бөлім` : h.text[0], t, ex: '' }));
  if (!points.length) (h.rule || []).forEach((r, i) => { const [t, ...ex] = r.replace(/^•\s*/, '').replace(/\*\*/g, '').split(': '); points.push({ h: `${i + 1}-ереже`, t, ex: ex.join(': ') }) });
  return {
    goals: [], hook: said ? { q: said.split('\n')[0], a: got || (h.open[2] || '') } : h.look ? { q: 'Қарап көр, нені байқадың?\n' + h.look[0], a: h.look[1] } : { q: '', a: '' }, points: points.slice(0, 5).map(p => ({ ...p, t: dot(p.t) })), terms: h.terms || [], group: { name: '', text: '', answer: '' },
    tasks: answers.filter(p => p.level).map(p => ({ level: p.level, text: p.table ? `${p.text}\n${p.table.map((t, i) => `${i + 1}) ${t}`).join('\n')}\n${p.bank.join(' · ')}` : p.text, answer: p.a, steps: [] })),
    questions: w.test.filter(q => ours(q, h)).map(q => ({ ...q, why: '' })), values: '', home: String(h.home || ''), exit: 'Бүгін не білдің? Қай жері қиын болды? Бір сөйлеммен айт.',
  };
}
/** What to show for a lesson: our own text first, then a ready lesson, then the short one. `full` tells that games and the test have enough questions. */
export async function lessonDeck(id, ready = null) {
  const own = await written(id).catch(() => null), core = own || ready || await gathered(id);
  return core && { core, own: Boolean(own), full: Boolean(own || ready) };
}
