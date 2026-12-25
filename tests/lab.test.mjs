import test from 'node:test';
import assert from 'node:assert/strict';
import { CALC } from '../shared/lab/calc.js';
import { FULL, met } from '../shared/lab/full.js';
import { LABS } from '../shared/lab/list.js';

const steps = s => Array.isArray(s[2]) ? s[2].map((_, i) => i) : Array.from({ length: Math.round((s[3] - s[2]) / s[4]) + 1 }, (_, i) => +(s[2] + i * s[4]).toFixed(6));
test('every experiment is complete and every task can really be done with its sliders', () => {
  assert.deepEqual(LABS.map(l => l.id).sort(), Object.keys(FULL).sort());
  assert.deepEqual([...new Set(LABS.map(l => l.grade))], Array.from({ length: 11 }, (_, i) => i + 1));
  for (const [id, f] of Object.entries(FULL)) {
    for (const s of f.slide) assert.ok(steps(s).includes(Array.isArray(s[2]) ? s[3] : s[5]), `${id}: ${s[1]} start`);
    let all = [{}]; for (const s of f.slide) all = all.flatMap(v => steps(s).map(x => ({ ...v, [s[0]]: x }))).slice(0, 2_000_000);
    const left = new Set(f.goals);
    for (const v of all) {
      const r = CALC[id](v);
      for (const [k] of f.read) assert.ok(r[k] !== undefined && !Number.isNaN(r[k]), `${id}.${k}`);
      for (const g of left) if (met(g[1], { ...v, ...r })) left.delete(g);
      if (!left.size && all.length > 60_000) break;
    }
    assert.deepEqual([...left].map(g => id + ': ' + g[0]), []);
    const start = Object.fromEntries(f.slide.map(s => [s[0], Array.isArray(s[2]) ? s[3] : s[5]]));
    assert.ok(f.goals.some(g => !met(g[1], { ...start, ...CALC[id](start) })), id + ' starts unsolved');
    for (const q of f.quiz) assert.equal(new Set(q).size, 5); assert.equal(f.tell.length, 3);
  }
});
test('the science is right', () => {
  const near = (a, b, d = .02) => assert.ok(Math.abs(a - b) <= Math.abs(b) * d + 1e-9, `${a} ≈ ${b}`);
  near(CALC.ohm({ U: 6, R: 3 }).I, 2); near(CALC.lens({ F: 10, d: 30, h: 3 }).f, 15); near(CALC.throw({ v: 20, a: 45, g: 0 }).L, 40.8);
  near(CALC.pend({ l: 1, g: 0 }).T, 2.006); near(CALC.titr({ V: 0 }).pH, 1); near(CALC.titr({ V: 25 }).pH, 7); near(CALC.titr({ V: 50 }).pH, 12.52);
  near(CALC.gas({ T: 0, V: 22.4 }).P, 101.3); near(CALC.photoeff({ l: 400, m: 1 }).Ek, .74); near(CALC.seasons({ m: 6.7 }).len, 16.4); near(CALC.solid({ s: 1, r: 3, h: 4 }).S, 75.4);
  assert.equal(CALC.atom({ Z: 17 }).e, '2, 8, 7'); assert.equal(CALC.atom({ Z: 20 }).n, 20); assert.equal(CALC.moon({ t: 15 }).phase, 'Толған ай');
});
