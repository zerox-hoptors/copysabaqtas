import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOK } from '../shared/plan/index.js';
import { find, lessonsOf } from '../shared/plan.js';
import { DECKS, lessonDeck, written } from '../shared/deck/index.js';
import { slidesOf } from '../shared/lesson.js';
import { dress, formulaOf } from '../shared/scene/index.js';

test('every lesson has slides at once, none of them empty', async () => {
  for (const [g, list] of Object.entries(BOOK)) for (const c of list) for (const x of lessonsOf(g, c)) for (const l of x.lessons) {
    const d = await lessonDeck(l.id); assert.ok(d, l.id);
    const s = slidesOf(d.core, { topic: l.topic, objective: l.goals, subject: 'x', grade: g, section: x.name });
    assert.ok(s.length > 5, l.id); assert.doesNotMatch(JSON.stringify(s), /undefined|null|"text":""|"answer":""/, l.id);
    for (const p of dress(s, c.s, { deep: '111111', main: '222222', pale: 'eeeeee', spark: 'ffcc00' })) if (!['map', 'terms', 'quiz'].includes(p.kind) && (p.kind !== 'task' || p.text.length <= 230)) assert.ok(p.art.length > 200 && !/undefined|NaN/.test(p.art), `${l.id} ${p.title}`);
  }
});
test('hand-written slides are complete and cover their whole course', async () => {
  for (const id of Object.keys(DECKS)) {
    const [g, n] = id.split('-').map(Number), ids = lessonsOf(g, BOOK[g].find(c => c.s === n)).flatMap(x => x.lessons.map(l => l.id)), all = await DECKS[id](), at = [0, 0, 0, 0];
    assert.deepEqual(Object.keys(all).sort(), [...ids].sort(), id);
    for (const l of ids) {
      const c = await written(l), name = `${l} ${find(BOOK, l).topic}`;
      assert.ok(c.points.length > 2 && c.terms.length > 3 && c.tasks.length === 3 && c.questions.length > 3, name);
      assert.ok(c.hook.q && c.hook.a && c.group.text && c.group.answer && c.home && c.exit && c.tasks.every(t => t.text && t.answer) && c.points.every(p => p.h && p.t), name);
      for (const q of c.questions) { at[q.answer]++; assert.ok(q.options.length === 4 && new Set(q.options).size === 4 && q.options.every(Boolean) && (q.why === '' || /[\s0-9=→]/.test(q.why)), `${name}: ${q.q}`) }
    }
    assert.ok(Math.min(...at) > ids.length / 2, `${id} ${at}`);
  }
});
test('drawings: a formula is found in a sentence, foreign text cannot become markup', () => {
  assert.equal(formulaOf('Күш пен жолдың көбейтіндісі: A = F · s. Бірлігі – джоуль.'), 'A = F · s'); assert.equal(formulaOf('V = 0,002 м³'), '');
  const [, p] = dress([{ kind: 'title', title: 'x', stage: 0 }, { kind: 'point', stage: 1, n: 1, title: '…', text: '…', ex: '<img src=x onerror=1>' }], 19, { deep: '1', main: '2', pale: '3', spark: '4' }); assert.ok(p.art.includes('&lt;img') && !p.art.includes('<img'));
});
