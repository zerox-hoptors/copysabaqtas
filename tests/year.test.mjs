import test from 'node:test';
import assert from 'node:assert/strict';
import { testsOf } from '../shared/plan.js';
import { BOOK } from '../shared/plan/index.js';
import { days, TERMS, weekOf, yearDoc, yearOf } from '../shared/year.js';

test('school days skip breaks, holidays and the extra break of the first grade', () => {
  const all = TERMS.flatMap(t => days(t, [1, 1, 1, 1, 1, 0], 5)); assert.equal(all[0], '2026-09-01'); assert.equal(all.at(-1), '2027-05-25');
  for (const d of ['2026-10-26', '2026-12-16', '2027-01-07', '2027-03-08', '2027-03-15', '2027-03-23', '2027-05-03', '2027-05-10']) assert.ok(!all.includes(d), d);
  assert.ok(all.includes('2027-02-10')); assert.ok(!days(TERMS[2], [1, 1, 1, 1, 1, 0], 1).includes('2027-02-10'));
});
test('the year plan of every course uses each hour once and loses no topic', () => {
  for (const [g, list] of Object.entries(BOOK)) for (const c of list) {
    const week = weekOf(c.h), y = yearOf(+g, c, week), name = `${g} ${c.s}`, text = y.flatMap(t => t.rows).map(r => r.topic).join('; ');
    for (const s of c.sections) for (const [topic] of s[2]) assert.ok(text.includes(topic), `${name} ${topic}`);
    y.forEach(t => { assert.equal(t.rows.reduce((n, r) => n + r.hours, 0), t.hours, name); const d = t.rows.flatMap(r => r.dates); assert.equal(d.length, t.hours, name); assert.deepEqual(d, [...d].sort()) });
    const total = y.reduce((n, t) => n + t.hours, 0), half = +g === 1 && c.s === 7 ? 2 : 1; assert.ok(Math.abs(total - c.h * 34 / half) <= Math.max(5, c.h * 4), `${name}: ${total} hours for ${c.h} a week`);
    if (![15, 17, 19, 20, 21, 22, 23, 24].includes(c.s) && +g >= 5) for (const [k, t] of y.entries()) { assert.equal(t.rows.filter(r => r.note === 'ТЖБ').length, c.s === 7 ? 0 : 1, name); assert.deepEqual(t.rows.flatMap(r => r.ids.filter(id => /-b/.test(id))), testsOf(+g, c).filter(x => x.term === k + 1).map(x => x.id), name) }
  }
  const c = BOOK[8].find(c => c.s === 13), md = yearDoc({ subject: 'Физика', grade: 8, teacher: '', school: '', week: 2 }, yearOf(8, c, weekOf(2)));
  assert.match(md, /8\.4\.2\.6/); assert.match(md, /БЖБ №1/);
});
