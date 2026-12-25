import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { points } from '../server/live.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' };
const questions = Array.from({ length: 3 }, (_, i) => ({ q: 'Сұрақ ' + i, options: ['дұрыс', 'б' + i, 'в' + i, 'г' + i], answer: 0, why: 'себебі' }));
async function setup() {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'live-')), 't.sqlite'));
  const call = async (method, route, body, who = {}) => {
    const r = await api(new Request('http://localhost/api/' + route, { method, headers: { ...(who.cookie && { cookie: who.cookie }), ...(who.token && { 'x-player': who.token }) }, body: body && JSON.stringify(body) }), env, db);
    return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json()) };
  };
  const teacher = { cookie: (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie };
  const { id } = await call('POST', 'live', { title: 'Сынақ', questions, seconds: 20, teams: 2 }, teacher), look = () => call('GET', 'live?id=' + id, null, teacher), { code } = await look();
  const join = name => call('POST', 'live-join', { code, name, avatar: '🦊' });
  const step = async action => { const s = await look(); return call('POST', 'live-step', { id, action, phase: s.phase, at: s.at }, teacher) };
  // Skips the reading pause instead of waiting for it.
  const open = () => db.run('UPDATE live SET opens=opens-10000,closes=closes-10000 WHERE id=?', id);
  return { db, call, teacher, id, code, look, join, step, open };
}
test('points reward speed, streaks, «×2» and the golden question', () => {
  const p = x => points({ right: true, ms: 0, limit: 20000, x2: 0, gold: false, streak: 1, ...x });
  assert.deepEqual([p({}), p({ ms: 20000 }), p({ x2: 1 }), p({ gold: true, x2: 1 }), p({ streak: 3 }), p({ streak: 50 }), p({ right: false })], [1000, 500, 2000, 4000, 1200, 1500, 0]);
});
test('a full live game', async () => {
  const { db, call, teacher, id, code, look, join, step, open } = await setup();
  assert.match(code, /^\d{6}$/);
  assert.equal((await call('POST', 'live-join', { code: '000000', name: 'Али' })).status, 404);
  const a = await join('Али'), b = await join('Дана');
  assert.equal((await join('али')).status, 409);
  assert.equal((await join('А')).status, 400);
  assert.deepEqual((await look()).players.map(p => p.team).sort(), [0, 1]);
  const s0 = await look();
  await step('next');
  // A second click made with the old picture does nothing.
  assert.equal((await call('POST', 'live-step', { id, action: 'next', phase: s0.phase, at: s0.at }, teacher)).stale, true);
  let me = await call('GET', 'live-me', null, a);
  assert.equal(me.at, 0);
  assert.ok(!('answer' in me) && !('why' in me), 'the answer stays on the server');
  assert.ok(!('answer' in await look()));
  assert.equal((await call('POST', 'live-answer', { at: 0, choice: 0 }, a)).status, 409, 'closed while reading');
  await open();
  const good = me.options.indexOf('дұрыс');
  const { hidden } = await call('POST', 'live-fifty', { at: 0 }, a);
  assert.equal(hidden.length, 2); assert.ok(!hidden.includes(good));
  assert.equal((await call('POST', 'live-answer', { at: 0, choice: good, x2: true }, a)).status, 200);
  assert.equal((await call('POST', 'live-answer', { at: 0, choice: (good + 1) % 4 }, a)).choice, good, 'the first answer stays');
  await call('POST', 'live-answer', { at: 0, choice: (good + 1) % 4 }, b);
  assert.equal((await look()).answered.length, 2);
  assert.equal((await call('GET', 'live-me', null, a)).score, 0, 'no score before the answer is shown');
  await step('reveal');
  me = await call('GET', 'live-me', null, a);
  assert.ok(me.gain > 1000 && me.place === 1 && me.answer === good);
  assert.equal((await call('GET', 'live-me', null, b)).place, 2);
  await step('next'); await open();
  assert.equal((await call('POST', 'live-fifty', { at: 1 }, a)).status, 409, '50:50 works once');
  me = await call('GET', 'live-me', null, a); assert.equal(me.x2, false);
  const g1 = me.options.indexOf('дұрыс');
  await call('POST', 'live-answer', { at: 1, choice: g1, x2: true }, a);
  assert.equal((await db.first('SELECT x2 FROM live_answers WHERE at=1')).x2, 0, '«×2» works once');
  await step('reveal'); await step('next');
  assert.equal((await look()).gold, true);
  await open(); await db.run('UPDATE live SET closes=1 WHERE id=?', id);
  assert.equal((await call('POST', 'live-answer', { at: 2, choice: 0 }, a)).status, 409, 'too late');
  const before = (await look()).players[0].score;
  await step('end');
  const end = await look();
  assert.equal(end.phase, 'end'); assert.equal(end.players[0].score, before); assert.equal(end.players[0].right, 2);
  assert.deepEqual(end.stats.map(x => [x.right, x.all]), [[1, 2], [1, 1]]);
  assert.equal((await join('Кеш')).status, 404, 'the code stops working');
  assert.equal((await call('GET', 'live-me', null, a)).phase, 'end');
});
test('only the owner leads, a removed pupil is out, deleting clears names', async () => {
  const { db, call, teacher, id, look, join } = await setup(), a = await join('Али');
  assert.equal((await call('GET', 'live?id=' + id)).status, 401);
  await call('POST', 'users', { name: 'Б', email: 'b@x.kz', password: 'good-pass-1' }, teacher);
  const other = { cookie: (await call('POST', 'login', { email: 'b@x.kz', password: 'good-pass-1' })).cookie };
  for (const [m, p] of [['GET', 'live?id=' + id], ['DELETE', 'live'], ['POST', 'live-step'], ['POST', 'live-kick']]) assert.equal((await call(m, p, m === 'GET' ? null : { id }, other)).status, 404, p);
  await call('POST', 'live-kick', { id, player: (await look()).players[0].id }, teacher);
  assert.equal((await call('GET', 'live-me', null, a)).status, 404);
  const many = await Promise.all(Array.from({ length: 45 }, (_, i) => join('Оқушы ' + i)));
  assert.equal(many.filter(x => x.token).length, 40);
  await call('DELETE', 'live', { id }, teacher);
  assert.equal((await db.first('SELECT COUNT(*) n FROM live_players')).n, 0);
});
test('the game moves on by itself, whoever asks, and exactly once', async () => {
  const { db, call, teacher, id, look, join, step } = await setup();
  const kids = await Promise.all(['Али', 'Дана', 'Ерасыл'].map(join)), all = () => Promise.all(kids.map(k => call('GET', 'live-me', null, k)));
  await db.run('UPDATE live SET auto=7 WHERE id=?', id); await step('next');
  assert.ok((await all()).every(m => m.phase === 'question' && m.at === 0));
  // The board is gone; the time runs out.
  await db.run('UPDATE live SET opens=1,closes=2 WHERE id=?', id); await all();
  let me = await all(); assert.ok(me.every(m => m.phase === 'reveal' && m.at === 0 && m.nextIn > 5000 && m.nextIn <= 7000));
  const pass = () => db.run('UPDATE live SET next=1 WHERE id=?', id);
  await pass(); await all(); me = await all(); assert.ok(me.every(m => m.phase === 'question' && m.at === 1), 'one step, not three');
  // «Hold» keeps the answer on the board.
  assert.equal((await step('reveal')).phase, 'reveal');
  assert.equal((await call('POST', 'live-step', { id, action: 'hold', phase: 'reveal', at: 1 }, teacher)).nextIn, null);
  await all(); assert.equal((await look()).at, 1);
  // A server that died half-way through counting does not lock the class.
  await db.run('UPDATE live SET scored=0,closes=1 WHERE id=?', id); await all(); assert.equal((await all())[0].phase, 'reveal');
  await step('next'); await step('reveal'); await pass(); await all(); assert.ok((await all()).every(m => m.phase === 'end'));
});
test('an older database gets the new columns', async () => {
  const file = 'file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'old-')), 't.sqlite'), db = await openDb(file);
  await db.run('ALTER TABLE live DROP COLUMN auto'); await db.run('ALTER TABLE live DROP COLUMN next'); db.close();
  const again = await openDb(file); assert.deepEqual(await again.all('SELECT auto,next FROM live'), []);
});
