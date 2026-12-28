import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOK } from '../shared/plan/index.js';
import { find, lessonsOf } from '../shared/plan.js';
import { DECKS, lessonDeck, written } from '../shared/deck/index.js';
import { slidesOf } from '../shared/lesson.js';

test('every lesson has slides at once, none of them empty', async () => {
  for (const [g, list] of Object.entries(BOOK)) for (const c of list) for (const x of lessonsOf(g, c)) for (const l of x.lessons) {
    const d = await lessonDeck(l.id); assert.ok(d, l.id);
    const s = slidesOf(d.core, { topic: l.topic, objective: l.goals, subject: 'x', grade: g, section: x.name });
    assert.ok(s.length > 5, l.id); assert.doesNotMatch(JSON.stringify(s), /undefined|null|"text":""|"answer":""/, l.id);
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
      for (const q of c.questions) { at[q.answer]++; assert.ok(q.options.length === 4 && new Set(q.options).size === 4 && q.options.every(Boolean) && q.why, `${name}: ${q.q}`) }
    }
    assert.ok(Math.min(...at) > ids.length / 2, `${id} ${at}`);
  }
});
