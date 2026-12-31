import assert from 'node:assert/strict';
import test from 'node:test';
import { examDoc, examOf, MARKS, pool, sourceOf } from '../shared/exam.js';
import { hasTerm, hasTests, testsOf } from '../shared/plan.js';
import { BOOK } from '../shared/plan/index.js';

const ids = Object.entries(BOOK).flatMap(([g, list]) => Number(g) < 2 ? [] : list.filter(c => hasTests(c.s)).flatMap(c => [...(Number(g) >= 5 ? testsOf(Number(g), c).map(t => t.id) : []), ...(hasTerm(c.s) ? [...new Set(c.sections.map(x => x[0]))].map(t => `${g}-${c.s}-t${t}`) : [])]));
test('every test of the programme is built, adds up to its marks and has room for every answer', async () => {
  assert.ok(ids.length > 1000, String(ids.length));
  for (const id of ids) {
    const kind = (await examOf(id))?.kind; assert.ok(kind, id);
    for (const points of new Set([MARKS[kind][0], MARKS[kind][1], undefined])) {
      const e = await examOf(id, { points }), d = await examDoc(id, { points, pupil: true });
      if (points) assert.equal(e.max, points, id);
      assert.equal(e.tasks.reduce((n, t) => n + t.points, 0), e.max, id);
      for (const t of e.tasks) { assert.ok(t.text && t.answer && !/undefined|NaN|\|/.test(t.text + t.answer), id); assert.equal(t.descriptors.reduce((n, x) => n + x.points, 0), t.points, id) }
      assert.equal(new Set(e.tasks.map(t => t.text)).size, e.tasks.length, id);
      assert.ok((d.md.match(/\[\[(жол|орын):|: _{20}/g) || []).length >= e.tasks.length, id);
      assert.ok(!/дескриптор|жауап кілті/i.test(d.md), id);
      const full = (await examDoc(id, { points })).md, spec = full.slice(full.search(/^## (Тапсырмалар сипаттамасы|Характеристика заданий|Task specification)/m)).split('\n').slice(4, 4 + e.tasks.length);
      for (const row of spec) { const c = row.slice(2, -2).split(' | '); assert.equal(c.length, 6, id); assert.ok(c[1].length > 1 && full.slice(0, 6000).includes(c[1]), id + row) }
    }
  }
});
test('a term test takes from 20 to 30 marks, and calculation subjects use written-out questions only', async () => {
  assert.deepEqual(MARKS['ТЖБ'], [20, 30]);
  for (let points = 20; points <= 30; points++) assert.equal((await examOf('8-13-t2', { points })).max, points);
  for (const id of ids.filter(x => /^\d+-(4|5|6|13)-/.test(x))) assert.ok(pool(await sourceOf(id)).tasks.every(t => t.asked), id);
});
test('a test is not made of simple questions, and every task names a topic of the test itself', async () => {
  const { SUBJECTS } = await import('../shared/plan.js'), count = {};
  for (const id of ids.filter(x => x.includes('-b'))) {
    const e = await examOf(id), topics = (await sourceOf(id)).list.map(y => y.topic), s = SUBJECTS.indexOf(e.l.subject);
    for (const t of e.tasks) assert.ok(topics.includes(t.topic), `${id}: ${t.topic}`);
    const c = count[s] ??= [0, 0]; c[0] += e.tasks.filter(t => /^(Білу|Знание|Knowledge)/.test(t.level)).length; c[1] += e.tasks.length;
  }
  for (const [s, [easy, all]] of Object.entries(count)) assert.ok(easy / all < .34, `${s}: ${easy}/${all}`);
  assert.ok((await examOf('8-13-b31')).tasks.every(t => !/тізбегі/.test(t.topic) || !/Кедергісі \d+ Ом өткізгіштен/.test(t.text)));
});
test('marks follow the class: a term test has 30 from class 6 and 20 below, a section test has 10; the variants share no task', async () => {
  for (const [id, max] of [['3-4-t1', 20], ['4-1-t2', 20], ['5-8-t1', 20], ['6-4-t1', 30], ['11-9-t3', 30], ['5-4-b11', 10], ['9-13-b21', 10]]) {
    const a = await examOf(id), b = await examOf(id, { variant: 2 }); assert.equal(a.max, max, id); assert.equal(b.max, max, id);
    assert.ok(!b.tasks.some(t => a.tasks.some(x => x.text === t.text)), id);
  }
});
