import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build } from 'esbuild';

const out = await build({ entryPoints: [new URL('../src/award.ts', import.meta.url).pathname], bundle: true, write: false, format: 'esm' });
const { namesOf, placed, pdf, LOOKS } = await import('data:text/javascript;base64,' + Buffer.from(out.outputFiles[0].text).toString('base64'));

test('a list of pupils copied from anywhere becomes clean names', () => {
  assert.deepEqual(namesOf('1. Айгерім Серікқызы\n 2)Тимур\n\n3  Дана   Әли\r\n  \nЕржан'), ['Айгерім Серікқызы', 'Тимур', 'Дана Әли', 'Ержан']);
  assert.equal(namesOf('а'.repeat(200))[0].length, 80);
});
test('every winner gets the right place, also in a text changed by hand', () => {
  assert.equal(placed('жарыста {p} орын алғаны үшін', 'III'), 'жарыста III орын алғаны үшін');
  assert.equal(placed('физикадан I орын алғаны үшін', 'II'), 'физикадан II орын алғаны үшін');
  assert.equal(placed('за I место в конкурсе', 'III'), 'за III место в конкурсе');
  assert.equal(placed('есепті дұрыс шығарғаны үшін', 'II'), 'есепті дұрыс шығарғаны үшін');
});
test('the PDF has one page a pupil and a correct table of objects', async () => {
  const ctx = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === 'measureText' ? s => ({ width: String(s).length * 20 }) : k.startsWith('create') ? () => ({ addColorStop() {} }) : () => {}, set: (o, k, v) => { o[k] = v; return true }, has: (o, k) => k in o });
  globalThis.document = { createElement: () => ({ getContext: () => ctx, toBlob: f => f(new Blob([new Uint8Array([255, 216, 255, 217])])) }) };
  const base = { title: 'Грамота', degree: '', sub: '', text: 'есепті дұрыс шығарғаны үшін', school: '', who: '', date: '' }, list = Object.keys(LOOKS).map((look, i) => ({ ...base, look, tall: i % 2 === 1, name: 'Дана ' + i }));
  const seen = [], raw = Buffer.from(await (await pdf(list, i => seen.push(i))).arrayBuffer()).toString('latin1');
  assert.deepEqual(seen, [1, 2, 3, 4]); assert.match(raw, /\/Count 4\//); assert.equal(raw.match(/\/Type\/Page\//g).length, 4);
  const start = +/startxref\n(\d+)/.exec(raw)[1], rows = raw.slice(start).match(/\d{10} 00000 n/g); assert.equal(raw.slice(start, start + 4), 'xref'); assert.equal(rows.length, 14);
  rows.forEach((r, i) => assert.ok(raw.startsWith(`${i + 1} 0 obj`, +r.slice(0, 10)), 'object ' + (i + 1)));
});
test('every word of the page has a Russian and an English translation', () => {
  const own = JSON.parse(readFileSync(new URL('../src/en.json', import.meta.url), 'utf8')), dict = JSON.parse(readFileSync(new URL('../src/ru.json', import.meta.url), 'utf8')), src = readFileSync(new URL('../src/pages/Award.tsx', import.meta.url), 'utf8').replace(/const W = lang[\s\S]*?\n};/, '').replace(/^const MONTHS.*$/m, '');
  const words = [...src.matchAll(/'([^'\n]*[әғқңөұүһіӘҒҚҢӨҰҮҺІ][^'\n]*)'|"([^"\n]*[әғқңөұүһіӘҒҚҢӨҰҮҺІ][^"\n]*)"|>([^<>{}\n]*[әғқңөұүһіӘҒҚҢӨҰҮҺІ][^<>{}\n]*)</g)].map(m => m[1] || m[2] || m[3]);
  assert.ok(words.length > 20); for (const w of words) assert.ok(w in dict && w in own || w === ' орын', w);
});
