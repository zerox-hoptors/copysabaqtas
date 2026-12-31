import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { pickMore } from '../server/homework.js';
import { normalizeMore } from '../server/check.js';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' }, HOUR = 3_600_000;
const questions = Array.from({ length: 4 }, (_, i) => ({ q: 'Сұрақ ' + i, options: ['дұрыс', 'б' + i, 'в' + i, 'г' + i], answer: 0, why: 'себебі' }));
async function setup(more = {}) {
  const db = await openDb('file::memory:');
  const call = async (method, route, body, who = {}) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: { ...(who.cookie && { cookie: who.cookie }), ...(who.token && { 'x-player': who.token }) }, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json()) } };
  const teacher = { cookie: (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie };
  const give = x => call('POST', 'homework', { title: 'Ом заңы', subject: 'Физика', questions, ends: Date.now() + HOUR, tries: 1, ...x }, teacher), { id, code } = await give(more);
  const start = name => call('POST', 'hw-start', { code, name }), open = who => call('GET', 'hw-open?code=' + code, null, who), look = () => call('GET', 'homework?id=' + id, null, teacher);
  const key = JSON.parse((await db.first('SELECT content FROM homework')).content).map(x => x.answer), late = () => db.run('UPDATE homework SET ends=?', Date.now() - 10 * 60_000);
  return { db, call, teacher, give, id, code, start, open, look, key, late };
}
test('a pupil does the work at home and the teacher sees the points', async () => {
  const { call, code, start, open, look, key, teacher, late } = await setup();
  assert.match(code, /^[a-z2-9]{10}$/);
  const front = await open(); assert.equal(front.total, 4); assert.equal(front.questions, undefined); assert.equal(front.closed, false);
  const a = await start('Әлия'), b = await start('Дана');
  assert.equal((await start('ӘЛИЯ')).status, 409); assert.equal((await start('Ә')).status, 400);
  const page = await open(a); assert.equal(page.questions.length, 4); assert.equal(JSON.stringify(page).includes('answer'), false); assert.equal(JSON.stringify(page).includes('себебі'), false);
  const wrong = (key[3] + 1) % 4, r = await call('POST', 'hw-send', { turn: 0, answers: [key[0], key[1], null, wrong] }, a);
  assert.equal(r.now, 2); assert.equal(r.right, 2); assert.equal(r.left, 0); assert.equal(r.review, undefined);
  // The same request once more does not change anything; a new attempt is refused.
  assert.equal((await call('POST', 'hw-send', { turn: 0, answers: key }, a)).right, 2); assert.equal((await call('POST', 'hw-send', { turn: 1, answers: key }, a)).status, 409);
  assert.equal((await open(a)).questions, undefined);
  let w = await look(); assert.deepEqual(w.done.map(d => [d.name, d.best, d.used]), [['Әлия', 2, 1], ['Дана', 0, 0]]); assert.deepEqual(w.stats.map(s => s.right), [1, 1, 0, 0]);
  await late(); assert.equal((await call('POST', 'hw-send', { turn: 0, answers: key }, b)).status, 409); assert.equal((await start('Ержан')).status, 409);
  const after = await open(a); assert.equal(after.closed, true); assert.equal(after.review.length, 4); assert.equal(after.review[3].choice, wrong); assert.equal((await open(b)).review, undefined);
  w = (await call('GET', 'homeworks', null, teacher)).works; assert.equal(w.length, 1); assert.equal(w[0].done, 1); assert.equal(w[0].content, undefined);
});
test('of several attempts the best one stays, and the answers wait for the last', async () => {
  const { call, start, look, key } = await setup({ tries: 2, reveal: true }), a = await start('Арман');
  const one = await call('POST', 'hw-send', { turn: 0, answers: [key[0], key[1], key[2], null] }, a); assert.equal(one.left, 1); assert.equal(one.review, undefined);
  const two = await call('POST', 'hw-send', { turn: 1, answers: [key[0]] }, a); assert.equal(two.now, 1); assert.equal(two.right, 3); assert.equal(two.left, 0); assert.equal(two.review[2].choice, key[2]);
  const w = await look(); assert.equal(w.done[0].best, 3); assert.deepEqual(w.stats.map(s => s.right), [1, 1, 1, 0]);
});
test('only the owner sees and changes the work, and bad input is refused', async () => {
  const { db, call, teacher, give, id, look, start, open } = await setup();
  assert.equal((await give({ ends: Date.now() - 1 })).status, 400); assert.equal((await give({ ends: Date.now() + 100 * 24 * HOUR })).status, 400); assert.equal((await give({ ends: 'x' })).status, 400); assert.equal((await give({ questions: questions.slice(0, 1) })).status, 400);
  assert.equal((await call('GET', 'homework?id=' + id)).status, 401); assert.equal((await call('GET', 'hw-open?code=aaaaaaaaaa')).status, 404); assert.equal((await call('GET', "hw-open?code='")).status, 404); assert.equal((await call('POST', 'hw-send', { answers: [] }, { token: 'x' })).status, 404);
  const u = await call('POST', 'users', { name: 'Екінші', email: 'two@school.test', role: 'teacher', password: 'long-enough-1' }, teacher), other = { cookie: (await call('POST', 'login', { email: 'two@school.test', password: u.password || 'long-enough-1' })).cookie };
  assert.ok(other.cookie); for (const [m, p] of [['GET', 'homework?id=' + id], ['DELETE', 'homework'], ['POST', 'homework-ends'], ['DELETE', 'homework-done']]) assert.equal((await call(m, p, m === 'GET' ? null : { id, stop: true }, other)).status, 404, p);
  assert.deepEqual((await call('GET', 'homeworks', null, other)).works, []);
  const a = await start('Арман'); await start('Дана'); await call('DELETE', 'homework-done', { id, pupil: a.token }, teacher); assert.deepEqual((await look()).done.map(d => d.name), ['Дана']); assert.ok((await start('Арман')).token);
  await call('POST', 'homework-ends', { id, stop: true }, teacher); await new Promise(r => setTimeout(r, 5)); assert.equal((await open()).closed, true); await call('POST', 'homework-ends', { id, ends: Date.now() + HOUR }, teacher); assert.equal((await open()).closed, false);
  await call('DELETE', 'homework', { id }, teacher); assert.equal((await db.first('SELECT COUNT(*) n FROM homework_done')).n, 0); assert.equal((await open()).status, 404);
});
test('the pages and the answers of the server have Russian words', async () => {
  const fs = await import('node:fs'), { translator } = await import('../shared/translate.js'), read = f => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8'), t = translator(JSON.parse(read('src/ru.json'))), kazakh = /[әғқңөұүһі]/i, left = [];
  for (const f of ['src/pages/Homework.tsx', 'server/homework.js', 'src/pages/BookPages.tsx', 'src/pages/BookExam.tsx']) {
    const s = read(f).replace(/\/\*\*?[\s\S]*?\*\/|^\s*\/\/.*$/gm, '').replace(/const text = .*$/m, '').replace(/\$\{[^{}]*\}/g, '7');
    for (const m of s.matchAll(/'([^'\n]*)'|"([^"\n]*)"|`([^`\n]*)`|(?<!=)>([^<>{}\n]+)(?=[<{])/g)) { const x = m.slice(1).find(v => v !== undefined); if (kazakh.test(x) && !/=$/.test(x) && kazakh.test(t(x).replace(/Аружан С\./, ''))) left.push(x) }
  }
  assert.deepEqual(left, []);
});

const say = x => Response.json({ candidates: [{ finishReason: 'STOP', content: { parts: [{ text: JSON.stringify(x) }] } }] });
const group = (name, of, n = 5) => ({ name, of, questions: Array.from({ length: n }, (_, i) => ({ q: `${name} жаңа ${i}`, options: ['дұрыс', 'б', 'в', 'г'], answer: 0, why: 'жолы' })) });
/** A teacher of a school with an AI that answers what the test wants. */
async function class_(t, reply, more) {
  const x = await setup(more), real = globalThis.fetch, seen = []; t.after(() => { globalThis.fetch = real; delete env.GEMINI_API_KEY }); env.GEMINI_API_KEY = 'k';
  globalThis.fetch = async (u, o) => { seen.push(o.body); return reply(seen.length) };
  const send = (who, answers, turn = 0) => x.call('POST', 'hw-send', { turn, answers }, who);
  return { ...x, seen, send, make: (b, who = x.teacher) => x.call('POST', 'homework-more', { id: x.id, ...b }, who) };
}
test('a pupil gets new questions only on the topics of the mistakes, and the mark stays', async t => {
  const c = await class_(t, () => say({ groups: [group('Кедергі', [1, 2]), group('Кернеу', [3, 4])] })), bad = i => (c.key[i] + 1) % 4;
  const a = await c.start('Әлия'), b = await c.start('Дана'), e = await c.start('Ержан');
  const before = await c.send(a, [c.key[0], bad(1), c.key[2], c.key[3]]); assert.equal(before.more, undefined, 'no pool yet, nothing is offered');
  assert.deepEqual(await c.make(), { status: 200, cookie: undefined, ok: true }); assert.equal(c.seen.length, 1); assert.ok(!/Әлия|Дана/.test(c.seen[0])); assert.match(c.seen[0], /Сұрақ 3/);
  await c.make(); assert.equal(c.seen.length, 1, 'the second request costs nothing');
  const page = await c.open(a); assert.deepEqual(page.more, { topics: ['Кедергі'] }); assert.equal(page.review, undefined);
  const one = (await c.call('POST', 'hw-more', {}, a)).more; assert.equal(one.questions.length, 5); assert.ok(one.questions.every(q => q.q.startsWith('Кедергі'))); assert.ok(!/answer|why|жолы/.test(JSON.stringify(one)));
  await c.make({ again: true }); assert.equal(c.seen.length, 2); assert.deepEqual((await c.call('POST', 'hw-more', {}, a)).more, one, 'the same questions after a refresh');
  await c.late(); // practice works after the last day
  const answers = one.questions.map(q => q.options.indexOf('дұрыс')); answers[4] = null;
  const r = (await c.call('POST', 'hw-more-send', { answers }, a)).more; assert.equal(r.right, 4); assert.equal(r.review[4].choice, null); assert.equal(r.review[0].why, 'жолы');
  assert.equal((await c.call('POST', 'hw-more-send', { answers: [] }, a)).more.right, 4, 'sent once'); assert.equal((await c.open(a)).more.right, 4);
  const w = await c.look(), row = w.done.find(d => d.name === 'Әлия'); assert.deepEqual([row.best, row.used, row.more], [3, 1, [4, 5]]); assert.equal(row.extra, undefined); assert.deepEqual(w.stats.map(s => s.right), [1, 0, 1, 1]); assert.deepEqual(w.more.map(g => g.name), ['Кедергі', 'Кернеу']);
  assert.equal((await c.call('POST', 'hw-more', {}, b)).status, 409, 'nothing was sent'); assert.equal((await c.call('POST', 'hw-more', {}, { token: 'x' })).status, 404);
  await c.call('POST', 'homework-ends', { id: c.id, ends: Date.now() + HOUR }, c.teacher); assert.equal((await c.send(e, c.key)).more, undefined, 'no mistakes, no practice'); assert.equal((await c.call('POST', 'hw-more', {}, e)).status, 404);
});
test('practice waits for the last attempt and is spread over the weak topics', async t => {
  const c = await class_(t, () => say({ groups: [group('А', [1, 2, 3]), group('Б', [4])] }), { tries: 2 }); await c.make(); const a = await c.start('Арман');
  assert.equal((await c.send(a, [])).more, undefined); assert.equal((await c.call('POST', 'hw-more', {}, a)).status, 409);
  assert.deepEqual((await c.send(a, [], 1)).more.topics, ['А', 'Б']);
  const n = weak => pickMore(weak).reduce((o, x) => ({ ...o, [x.topic]: (o[x.topic] || 0) + 1 }), {});
  assert.deepEqual(n([{ ...group('А', []), bad: 3 }, { ...group('Б', []), bad: 1 }]), { А: 4, Б: 1 }); assert.deepEqual(n([{ ...group('А', []), bad: 1 }]), { А: 5 }); assert.deepEqual(n([{ ...group('А', [], 4), bad: 1 }]), { А: 4 });
});
test('a failure of the AI leaves the homework whole and returns the use', async t => {
  let reply = { groups: [] }; const c = await class_(t, () => say(reply)), join = async e => ({ cookie: (await c.call('POST', 'register', { name: 'А', email: e, password: 'good-pass-1' })).cookie }), who = await join('t@x.kz');
  const w = await c.call('POST', 'homework', { title: 'x', subject: 'Физика', questions, ends: Date.now() + HOUR, tries: 1 }, who), left = async () => (await c.call('GET', 'ai-left', null, who)).left;
  assert.equal((await c.make({}, who)).status, 404, 'another teacher'); assert.equal(await left(), 10); assert.equal(c.seen.length, 0);
  assert.equal((await c.make({ id: w.id }, who)).status, 502); assert.equal(await left(), 10); assert.equal((await c.call('GET', 'homework?id=' + w.id, null, who)).more, null);
  reply = { groups: [group('А', [1, 2, 3, 4])] }; const two = await Promise.all([c.make({ id: w.id }, who), c.make({ id: w.id }, who)]); assert.ok(two.some(r => r.status === 200)); assert.ok(two.every(r => [200, 409].includes(r.status))); assert.equal(await left(), 9);
  await c.db.run('UPDATE homework SET extra=?', '~' + Date.now()); assert.equal((await c.make()).status, 409); assert.equal((await c.look()).more, 'wait'); await c.db.run('UPDATE homework SET extra=?', '~1'); assert.equal((await c.look()).more, null); assert.equal((await c.make()).status, 200);
});
test('groups cover every question once and never repeat the homework', () => {
  const list = Array.from({ length: 10 }, (_, i) => ({ q: 'Сұрақ ' + i }));
  assert.deepEqual(normalizeMore({ groups: [group('А', [1, 2, 3, 3, 99, 'x']), group('Б', [3, 5, 6, 7, 8, 9, 10])] }, list).map(g => g.of), [[0, 1, 2, 3], [4, 5, 6, 7, 8, 9]]);
  assert.throws(() => normalizeMore({ groups: [group('А', [1, 2])] }, list), /of/); assert.throws(() => normalizeMore({}, list));
  const same = group('А', [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]); same.questions[0].q = 'СҰРАҚ 1'; assert.equal(normalizeMore({ groups: [same] }, list)[0].questions.length, 4);
});
test('a database made before practice gets the columns and keeps its work', async () => {
  const file = 'file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'hw-')), 't.sqlite'), db = await openDb(file);
  await db.run("INSERT INTO users(id,email,name,role,password,created) VALUES('u','u@x.kz','U','teacher','x',1)"); await db.run("INSERT INTO homework(id,code,owner,title,subject,content,total,ends,tries,reveal,created) VALUES('h','aaaaaaaaaa','u','Ескі','Физика','[]',0,1,1,0,1)");
  await db.run('ALTER TABLE homework DROP COLUMN extra'); await db.run('ALTER TABLE homework_done DROP COLUMN extra'); db.close();
  const again = await openDb(file); assert.deepEqual({ ...await again.first('SELECT title,extra FROM homework') }, { title: 'Ескі', extra: '' }); assert.equal((await again.all('SELECT extra FROM homework_done')).length, 0); again.close();
});
