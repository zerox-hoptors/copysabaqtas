import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';

const read = f => readFileSync(new URL('../src/' + f, import.meta.url), 'utf8'), { world, kz, rooms } = JSON.parse(read('ru/maps.json')), KAZ = /[әғқңөұүһі]/i;
const nums = s => (s.match(/\d+/g) || []).sort().join();
test('both map games are known in Russian as a whole', () => {
  const rows = [...read('world/data.ts').matchAll(/\["([A-Z]{2})","\w\w","[^"]*","[^"]*","([^"]*)"/g)]; assert.equal(rows.length, 195);
  for (const [, id, fact] of rows) { assert.equal(world[id]?.length, 5, id); for (const s of world[id]) assert.ok(s && !KAZ.test(s), id + ' ' + s); if (nums(fact) && nums(world[id][2])) for (const n of nums(fact).split(',')) if (n.length > 2) assert.ok(world[id][2].includes(n), `${id}: ${fact} / ${world[id][2]}`) }
  const own = new Set([...read('kz/info.ts').matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(m => m[1]).filter(s => /[а-я]{2}/i.test(s) || KAZ.test(s)));
  for (const s of own) { assert.ok(kz[s] && !KAZ.test(kz[s]), s); assert.equal(nums(kz[s]), nums(s), s) }
  // Four answers of one question must stay different.
  for (const [, row] of read('kz/info.ts').matchAll(/^\s+\[('.*')\][,\]]/gm)) { const a = [...row.matchAll(/'([^']*)'/g)].slice(1, 5).map(m => kz[m[1]] ?? m[1]); assert.equal(new Set(a).size, 4, row) }
});
test('every room inside a building has a Russian title and stories', () => {
  const dir = new URL('../src/assets/inside/', import.meta.url), files = readdirSync(dir).filter(f => f.endsWith('.json')); assert.ok(files.length > 40);
  for (const f of files) { const r = JSON.parse(readFileSync(new URL(f, dir), 'utf8')), w = rooms[f.slice(0, -5)]; assert.equal(w?.length, 1 + r.items.length * 2, f); assert.ok(w.every(Boolean), f); r.items.forEach((x, i) => assert.equal(nums(w[2 + i * 2]), nums(x.t), f + ' ' + x.n)) }
});
