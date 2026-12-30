import test from 'node:test';
import assert from 'node:assert/strict';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';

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
