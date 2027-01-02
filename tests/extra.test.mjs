import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { LABS } from '../shared/lab/list.js';
import { olympId, olympOf, olympSet, SETS } from '../shared/olymp.js';
import { checkPart, examSets, FREE_UBT, mark, PAIRS, partsOf, setOf, worth } from '../shared/ubt.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw', GEMINI_API_KEY: 'k' };
async function setup() {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'extra-')), 'test.sqlite'));
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  const admin = (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie, { id } = await call('POST', 'users', { name: 'a', email: 'a@x.kz', password: 'good-pass-1' }, admin);
  return { call, admin, id, a: (await call('POST', 'login', { email: 'a@x.kz', password: 'good-pass-1' })).cookie };
}
const one = (i, text = 0) => ({ type: 'one', q: 'С' + i, options: ['а', 'б', 'в', 'г'], answers: [i % 4], left: [], text, why: '' });
const paper = part => ({ texts: part === 'text' || part === 'half' ? [{ title: 'М', text: 'мәтін' }] : [], questions: part === 'mix' ? Array.from({ length: 12 }, (_, i) => i % 2 ? { type: 'many', q: 'К' + i, options: ['1', '2', '3', '4', '5', '6'], answers: [0, 2], why: '' } : { type: 'match', q: 'Ж' + i, left: ['x', 'y'], options: ['1', '2', '3', '4'], answers: [1, 3], why: '' }) : Array.from({ length: 12 }, (_, i) => one(i, part === 'text' || part === 'half' && i > 5 ? 1 : 0)) });

test('a trial has 120 questions and 140 points', () => {
  for (const pair of PAIRS) {
    const list = examSets(pair, 1).flat().map(setOf), all = list.flatMap(x => checkPart({ texts: [], ...paper(x.part), questions: paper(x.part).questions.map(q => ({ left: [], text: 0, ...q })) }, x.part).questions);
    assert.equal(all.length, 120); assert.equal(all.reduce((n, q) => n + worth(q), 0), 140);
  }
  assert.equal(setOf('math-6-0'), null); assert.equal(setOf('toString-1-0'), null); assert.equal(setOf('kt-1-2'), null); assert.equal(partsOf('math').length, 4);
});
test('marks follow the rule: one mistake costs one point', () => {
  const many = { type: 'many', options: 'abcdef'.split(''), answers: [0, 2] }, match = { type: 'match', answers: [1, 3] };
  assert.deepEqual([[0, 2], [0], [0, 2, 4], [0, 1], [1], [], [0, 1, 2, 3, 4, 5]].map(a => mark(many, a)), [2, 1, 1, 0, 0, 0, 0]);
  assert.deepEqual([[1, 3], [1, 0], [0, 0]].map(a => mark(match, a)), [2, 1, 0]); assert.equal(mark(one(1), undefined), 0);
  for (const p of Object.values(FREE_UBT)) for (const q of p.questions) { assert.equal(new Set(q.options).size, 4, q.q); assert.ok(q.why, q.q) }
});
test('the laboratory opens by grade and the server keeps the rest', async () => {
  const { call, a, admin, id } = await setup();
  assert.ok((await call('GET', 'lab?id=ohm', null, a)).full.slide.length); for (const id of ['ohm', 'lens']) { const r = await call('GET', 'lab?id=' + id); assert.equal(r.status, 401); assert.equal(r.full, undefined) }
  assert.equal((await call('GET', 'lab?id=lens', null, a)).locked, true); assert.equal((await call('GET', 'lab?id=toString', null, a)).status, 404);
  await call('POST', 'access', { user: id, grades: [8], period: 'month' }, admin);
  assert.ok((await call('GET', 'lab?id=lens', null, a)).full); assert.equal((await call('GET', 'lab?id=gas', null, a)).locked, true);
  assert.deepEqual((await call('GET', 'mine', null, a)).grades, [8]); for (const l of LABS) assert.ok((await call('GET', 'lab?id=' + l.id, null, admin)).full);
});
test('a part of the trial is written once and shared; results stay with their teacher', async t => {
  const { call, a, admin, id } = await setup(), real = globalThis.fetch; let asked = 0; t.after(() => { globalThis.fetch = real });
  globalThis.fetch = async () => { asked++; return new Response('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(paper('mix')) }] }, finishReason: 'STOP' }] }) + '\r\n\r\n', { headers: { 'content-type': 'text/event-stream' } }) };
  assert.equal((await call('POST', 'ubt', { id: 'math-1-3' })).status, 401); assert.equal((await call('POST', 'ubt', { id: 'math-1-3' }, a)).status, 402);
  await call('POST', 'access', { user: id, grades: [11], period: 'month' }, admin);
  const r = await call('POST', 'ubt', { id: 'math-1-3' }, a); assert.equal(r.status, 200, r.error); assert.equal(r.paper.questions.length, 10);
  await call('POST', 'ubt', { id: 'math-1-3' }, admin); assert.equal(asked, 1);
  assert.equal((await call('POST', 'ubt', { id: 'math-9-3' }, a)).status, 404);
  await call('POST', 'ubt-result', { name: 'Асан', pair: 'Математика, Физика', variant: 1, detail: [['Математика', 40, 50], ['Физика', 999, 50]] }, a);
  const mine = (await call('GET', 'ubt', null, a)); assert.deepEqual([mine.open, mine.ready, mine.results[0].score], [true, ['math-1-3'], 90]); assert.equal((await call('GET', 'ubt', null, admin)).results.length, 0);
});
test('olympiad sets belong to their grade: only the paid grade opens', async t => {
  for (let g = 1; g <= 11; g++) for (const k of Object.keys(olympOf(g))) for (let v = 1; v <= SETS; v++) assert.equal(olympSet(olympId(g, k, v)).grade, g);
  for (const bad of ['o12-math-1', 'o0-math-1', 'o1-phys-1', 'o5-math-5', 'o5-toString-1', 'math-1-0']) assert.equal(olympSet(bad), null, bad);
  const { call, a, admin, id } = await setup(), real = globalThis.fetch; let said = ''; t.after(() => { globalThis.fetch = real });
  globalThis.fetch = async (u, o) => { said = o.body; return new Response('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(paper('one')) }] }, finishReason: 'STOP' }] }) + '\r\n\r\n', { headers: { 'content-type': 'text/event-stream' } }) };
  await call('POST', 'access', { user: id, grades: [3], period: 'month' }, admin);
  assert.equal((await call('POST', 'ubt', { id: 'o4-math-1' }, a)).status, 402); assert.equal((await call('POST', 'ubt', { id: 'math-1-0' }, a)).status, 402);
  const r = await call('POST', 'ubt', { id: 'o3-logic-2' }, a); assert.equal(r.status, 200, r.error); assert.equal(r.paper.questions.length, 10); assert.match(said, /3-сынып/); assert.match(said, /Логика/);
});
