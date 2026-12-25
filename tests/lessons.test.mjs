import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { BOOK } from '../shared/plan/index.js';
import { find, lessonsOf, SUBJECTS } from '../shared/plan.js';
import { normalizeCore, planOf, sheetOf, slidesOf } from '../shared/lesson.js';
import { SAMPLES } from '../shared/samples/index.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw', GEMINI_API_KEY: 'test' }, CORE = JSON.stringify(Object.values(SAMPLES)[7]);
const setup = async () => {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sabaq-')), 'test.sqlite'));
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  const login = async (email, password) => (await call('POST', 'login', { email, password })).cookie, admin = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD);
  const id = (await call('POST', 'users', { name: 'a', email: 'a@x.kz', password: 'good-pass-1' }, admin)).id;
  return { db, call, admin, id, a: await login('a@x.kz', 'good-pass-1') };
};
/** Counts requests to the AI and answers with a whole lesson. */
const fakeAI = t => { const real = globalThis.fetch, seen = []; t.after(() => { globalThis.fetch = real }); globalThis.fetch = async (u, o) => { if (!String(u).includes('generativelanguage')) return real(u, o); seen.push(o.body); const body = { candidates: [{ content: { parts: [{ text: CORE }] }, finishReason: 'STOP' }] }; return String(u).includes('stream') ? new Response('data: ' + JSON.stringify(body) + '\r\n\r\n', { headers: { 'content-type': 'text/event-stream' } }) : Response.json(body) }; return seen };

test('the catalogue covers grades 1–11, every course has four terms and every id leads back to its topic', () => {
  assert.deepEqual(Object.keys(BOOK).map(Number), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  const used = new Set();
  for (const [g, list] of Object.entries(BOOK)) {
    assert.equal(new Set(list.map(c => c.s)).size, list.length);
    for (const c of list) {
      used.add(c.s); const s = lessonsOf(g, c), terms = s.map(x => x.term);
      assert.deepEqual([...new Set(terms)], [1, 2, 3, 4], `${g} ${SUBJECTS[c.s]}`); assert.deepEqual(terms, [...terms].sort());
      for (const x of s) { assert.equal(find(BOOK, x.key)?.section, x.name); for (const l of x.lessons) assert.equal(find(BOOK, l.id)?.topic, l.topic) }
    }
  }
  assert.equal(used.size, SUBJECTS.length);
  for (const bad of ['', '12-0-0', '1-99-0', '8-13-999', '8-13-b99', '8-13-t5', '__proto__', '8-13--1']) assert.equal(find(BOOK, bad), null, bad);
});
test('every grade has a free lesson from which the plan, slides and worksheet are made', () => {
  assert.deepEqual([...new Set(Object.keys(SAMPLES).map(id => +id.split('-')[0]))].sort((a, b) => a - b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  for (const [id, core] of Object.entries(SAMPLES)) {
    const l = find(BOOK, id); assert.ok(l, id); assert.ok(normalizeCore(core)); assert.equal(core.questions.length, 8);
    assert.ok(new Set(core.questions.map(q => q.answer)).size === 4, id + ': answers stand in different places');
    assert.ok(planOf(core, l).includes(l.topic)); assert.ok(sheetOf(core, l).includes('Жауап кілті')); assert.ok(slidesOf(core, l).length >= 14);
  }
});
test('a lesson is closed without a subscription, written once and then shared', async t => {
  const { db, call, admin, id, a } = await setup(), seen = fakeAI(t), free = Object.keys(SAMPLES)[7];
  assert.equal((await call('GET', 'lesson?id=' + free)).free, true);
  for (const who of [undefined, a]) { const r = await call('GET', 'lesson?id=8-13-0', null, who); assert.equal(r.locked, true); assert.equal(r.content, null) }
  assert.equal((await call('POST', 'lesson', { id: '8-13-0' })).status, 401);
  assert.equal((await call('POST', 'lesson', { id: '8-13-0' }, a)).status, 402); assert.equal(seen.length, 0);
  await call('POST', 'access', { user: id, grades: [8], period: 'month' }, admin);
  const made = await call('POST', 'lesson', { id: '8-13-0' }, a); assert.equal(made.status, 200); assert.ok(made.content.points.length >= 3);
  await call('POST', 'lesson', { id: '8-13-0' }, a); assert.equal(seen.length, 1);
  assert.equal((await call('POST', 'lesson', { id: '9-13-0' }, a)).status, 402);
  assert.deepEqual((await call('GET', 'lessons?grade=8', null, a)).ready, ['8-13-0']);
  await call('POST', 'lesson', { id: '8-13-0', again: true }, a); assert.equal(seen.length, 1, 'only the administrator rewrites');
  await call('POST', 'lesson', { id: '8-13-0', again: true }, admin); assert.equal(seen.length, 2);
  await db.run("UPDATE lessons SET topic='another topic'");
  assert.deepEqual((await call('GET', 'lessons?grade=8', null, a)).ready, []); assert.equal((await call('GET', 'lesson?id=8-13-0', null, a)).content, null);
  await call('POST', 'lesson', { id: '8-13-0' }, a); assert.equal(seen.length, 3); assert.ok((await call('GET', 'lesson?id=8-13-0', null, a)).content);
  await db.run('UPDATE access SET until=1'); assert.equal((await call('GET', 'lesson?id=8-13-0', null, a)).locked, true, 'a finished subscription closes the grade');
});
test('section and term tests come in the official form, the youngest and crafts have none', async t => {
  const { call, admin } = await setup(), real = globalThis.fetch; t.after(() => { globalThis.fetch = real });
  const text = JSON.stringify({ objectives: ['Жылу берілу'], tasks: [1, 2, 3, 4].map(i => ({ text: 'Тапсырма ' + i, type: 'Қысқа жауап', objective: 'мақсат', criterion: 'критерий ' + i, level: 'Қолдану', answer: 'Жауабы ' + i, descriptors: [{ text: 'формуланы жазады', points: 1 }, { text: 'есептейді', points: 2 }] })) });
  globalThis.fetch = async () => new Response('data: ' + JSON.stringify({ candidates: [{ content: { parts: [{ text }] }, finishReason: 'STOP' }] }) + '\r\n\r\n', { headers: { 'content-type': 'text/event-stream' } });
  for (const [id, name] of [['8-13-b0', 'БЖБ'], ['8-13-t2', 'ТЖБ'], ['3-4-t1', 'Аралық бағалау']]) { const r = await call('POST', 'lesson', { id }, admin); assert.equal(r.status, 200, r.error); assert.equal(r.lesson.exam, name); assert.match(r.content.md, /Жауабы 1/) }
  for (const id of ['1-4-t1', '3-4-b0', '8-15-t1']) assert.equal((await call('POST', 'lesson', { id }, admin)).status, 400, id);
});
test('the phone turns the slides of the board, and mistakes reach the administrator', async () => {
  const { call, admin, a } = await setup(), { token } = await call('POST', 'board', { total: 3 }, a);
  for (let i = 0; i < 5; i++) await call('POST', 'pult', { t: token, move: 1 });
  assert.equal((await call('GET', 'pult?t=' + token)).step, 2); await call('POST', 'pult', { t: token, move: -1 }); assert.equal((await call('GET', 'pult?t=' + token)).step, 1);
  assert.equal((await call('GET', 'pult?t=nothing')).status, 404);
  assert.equal((await call('POST', 'lesson-note', { id: '8-13-0', text: 'Жауабы қате' }, a)).status, 200);
  assert.notEqual((await call('GET', 'lesson-notes', null, a)).status, 200);
  const { notes } = await call('GET', 'lesson-notes', null, admin); assert.equal(notes[0].text, 'Жауабы қате'); await call('POST', 'lesson-notes', { id: notes[0].id }, admin); assert.equal((await call('GET', 'lesson-notes', null, admin)).notes.length, 0);
});
