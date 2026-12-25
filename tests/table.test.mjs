import test from 'node:test';
import assert from 'node:assert/strict';
import { byDate, cleanTable, goodTerms, lessonsOn, shift, termAt, weekday } from '../shared/table.js';
import { TERMS } from '../shared/year.js';
import g5 from '../shared/plan/g5.js';

test('timetable: bad input is refused, good input is ordered', () => {
  const ok = { d: 1, t: '08:00', g: 5, l: 'а', s: 4 };
  assert.deepEqual(cleanTable({ slots: [{ ...ok, d: 3 }, ok, ok] }), { slots: [{ ...ok, l: 'А' }, { ...ok, l: 'А', d: 3 }], terms: null });
  for (const bad of [{ d: 6 }, { t: '25:00' }, { g: 12 }, { s: 99 }, { l: '<b>' }]) assert.equal(cleanTable({ slots: [{ ...ok, ...bad }] }), null, JSON.stringify(bad));
  assert.equal(cleanTable({ slots: Array(61).fill(ok) }), null); assert.equal(cleanTable(null), null);
  assert.ok(goodTerms(TERMS)); assert.ok(!goodTerms([...TERMS].reverse())); assert.ok(!goodTerms([['2026-09-01', '2099-01-01'], ...TERMS.slice(1)]));
});
test('timetable: the day shows the lesson that the year plan has on it', () => {
  const slots = cleanTable({ slots: [{ d: 1, t: '08:00', g: 5, l: 'А', s: 6 }, { d: 3, t: '09:00', g: 5, l: 'А', s: 6 }, { d: 3, t: '09:50', g: 5, l: 'А', s: 6 }] }).slots, course = g5.find(c => c.s === 6) || g5[0], use = slots.map(x => ({ ...x, s: course.s }));
  const all = byDate(5, course, [0, 1, 0, 2, 0, 0]), days = [...new Set(all.map(x => x.date))];
  const seen = days.flatMap(d => lessonsOn(d, use, { 5: g5 }).map(x => x.row?.topic));
  assert.deepEqual(seen, all.map(x => x.row.topic)); assert.ok(all.every(x => x.row.ids.length));
  assert.equal(lessonsOn('2026-12-31', use, { 5: g5 })[0].row, null);
});
test('timetable: weeks of the term', () => {
  assert.equal(weekday('2026-12-25'), 4); assert.equal(shift('2026-12-31', 1), '2027-01-01');
  assert.deepEqual([termAt('2026-12-25').term, termAt('2026-12-25').week, termAt('2026-12-25').weeks], [2, 8, 8]);
  assert.equal(termAt('2026-12-30').on, false); assert.equal(termAt('2026-12-30').term, 3); assert.equal(termAt('2027-06-01'), null); assert.equal(termAt('2026-09-01').week, 1);
});
