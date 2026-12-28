import test from 'node:test';
import assert from 'node:assert/strict';
import { BOOK } from '../shared/plan/index.js';
import { lessonsOf } from '../shared/plan.js';
import { sheet, sheets } from '../shared/sheet.js';

test('every lesson of every grade has a complete worksheet', async () => {
  let n = 0, quiz = 0;
  for (const g of Object.keys(BOOK).map(Number)) for (const c of BOOK[g]) for (const l of lessonsOf(g, c).flatMap(x => x.lessons)) {
    const d = await sheet(l.id); assert.ok(d, l.id); n++;
    assert.equal(d.parts.filter(p => p.level).map(p => p.level).join(''), 'ABC', l.id); assert.equal(d.key.length, d.parts.length + (d.test.length ? 1 : 0), l.id);
    for (const p of d.parts) { assert.ok(p.text.length > 3, l.id); assert.ok(p.table ? p.table.length > 1 && p.bank.length === p.table.length : p.n > 0, l.id) }
    for (const [, a] of d.key) { assert.ok(a.trim(), l.id); assert.doesNotMatch(a, /undefined|null|Өлшемі: [^:]*Өлшемі/, l.id) }
    for (const q of d.test) { assert.equal(q.options.length, 4, l.id); assert.equal(new Set(q.options.map(o => o.toLowerCase().trim())).size, 4, l.id + q.q); assert.ok(q.answer >= 0 && q.answer < 4 && q.q.length > 4, l.id) }
    if (d.test.length) quiz++;
  }
  assert.ok(n > 6200); assert.ok(quiz / n > .75, String(quiz / n));
});
test('a worksheet is the same each time, and a term comes in the order of lessons', async () => {
  assert.deepEqual(await sheet('8-13-30'), await sheet('8-13-30')); assert.equal(await sheet('8-13-b1'), null); assert.equal(await sheet('nope'), null);
  const l = await sheets(5, 0, 2); assert.ok(l.length > 5); assert.ok(l.every((d, i) => d.term === 2 && (!i || d.no > l[i - 1].no)));
});
