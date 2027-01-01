import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' }, place = () => 'file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'rt-')), 'd.sqlite');
async function setup(url = place()) {
  const db = await openDb(url);
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  const join = async email => (await call('POST', 'register', { name: email[0], email, password: 'good-pass-1' })).cookie;
  return { db, call, join, admin: (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie };
}

test('a guest and a wrong rating are turned away', async () => {
  const { db, call, join } = await setup(), a = await join('a@x.kz');
  assert.equal((await call('POST', 'rate', { kind: 'site', stars: 5 })).status, 401); assert.equal((await call('GET', 'rate?kind=site')).status, 401);
  for (const b of [{ kind: 'site', stars: 0 }, { kind: 'site', stars: 6 }, { kind: 'site', stars: 4.5 }, { kind: 'site', stars: '5' }, { kind: 'site' }, { kind: 'none', ref: 'x', stars: 5 }, { kind: 'constructor', ref: 'x', stars: 5 }, { kind: 'chat', stars: 5 }, { kind: 'chat', ref: '<b>', stars: 5 }, { kind: 'chat', ref: 'x'.repeat(61), stars: 5 }]) assert.equal((await call('POST', 'rate', b, a)).status, 400, JSON.stringify(b).slice(0, 60));
  assert.equal((await db.first('SELECT COUNT(*) n FROM ratings')).n, 0);
});
test('a second thought replaces the first one', async () => {
  const { db, call, join } = await setup(), a = await join('a@x.kz');
  await call('POST', 'rate', { kind: 'site', stars: 2, note: ' Баяу ' }, a); await call('POST', 'rate', { kind: 'site', ref: 'other', stars: 5, note: 'x'.repeat(900) }, a);
  const r = await call('GET', 'rate?kind=site', null, a); assert.equal(r.stars, 5); assert.equal(r.note.length, 500); assert.equal(r.average, undefined);
  assert.equal((await db.first('SELECT COUNT(*) n FROM ratings')).n, 1);
});
test('the average of a lesson appears with the third voice, never a name or a note', async () => {
  const { call, join } = await setup(), who = [await join('a@x.kz'), await join('b@x.kz'), await join('c@x.kz')], get = () => call('GET', 'rate?kind=lesson&ref=8-13-31', null, who[0]);
  for (const [i, stars] of [[0, 5], [1, 4]]) await call('POST', 'rate', { kind: 'lesson', ref: '8-13-31', stars, note: 'құпия' + i }, who[i]);
  assert.equal((await get()).average, undefined);
  await call('POST', 'rate', { kind: 'lesson', ref: '8-13-31', stars: 4 }, who[2]);
  const r = await get(); assert.deepEqual([r.average, r.count, r.stars, r.note], [4.3, 3, 5, 'құпия0']);
  assert.equal((await call('GET', 'rate?kind=ailesson&ref=8-13-31', null, who[0])).stars, 0);
});
test('the administrator reads every voice, a teacher does not', async () => {
  const { call, join, admin } = await setup(), a = await join('a@x.kz');
  await call('POST', 'rate', { kind: 'chat', ref: 'r1', stars: 1, note: 'Қате жауап' }, a); await call('POST', 'rate', { kind: 'site', stars: 5 }, a);
  assert.equal((await call('GET', 'desk/ratings', null, a)).status, 403);
  const all = await call('GET', 'desk/ratings', null, admin); assert.equal(all.list.length, 2); assert.deepEqual(all.kinds.find(k => k.kind === 'chat'), { kind: 'chat', n: 1, average: 1, low: 1 });
  for (const show of ['low', 'note']) { const r = await call('GET', 'desk/ratings?show=' + show, null, admin); assert.equal(r.list.length, 1); assert.equal(r.list[0].note, 'Қате жауап'); assert.equal(r.list[0].name, 'a') }
});
test('an account takes its stars with it', async () => {
  const { db, call, join, admin } = await setup(), a = await join('a@x.kz');
  await call('POST', 'rate', { kind: 'site', stars: 5 }, a);
  const { id } = await db.first("SELECT id FROM users WHERE email='a@x.kz'"); assert.equal((await call('DELETE', 'users', { id }, admin)).status, 200);
  assert.equal((await db.first('SELECT COUNT(*) n FROM ratings')).n, 0);
});
test('a database made before the stars gets the table', async () => {
  const url = place(), db = await openDb(url); await db.run('DROP TABLE ratings'); db.close();
  const { call, join } = await setup(url), a = await join('a@x.kz'); assert.equal((await call('POST', 'rate', { kind: 'site', stars: 3 }, a)).status, 200);
});
