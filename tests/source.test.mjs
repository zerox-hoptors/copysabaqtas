import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' }, place = () => 'file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sr-')), 'd.sqlite');
async function setup(url = place()) {
  const db = await openDb(url);
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  const join = async (email, invite) => (await call('POST', 'register', { name: email[0], email, password: 'good-pass-1', invite })).cookie;
  return { db, call, join, ask: async c => Boolean((await call('GET', 'me', null, c)).user.ask), admin: (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie };
}

test('a new teacher is asked once, the first answer stays', async () => {
  const { db, call, join, ask, admin } = await setup(), a = await join('a@x.kz');
  assert.equal((await call('POST', 'source', { from: 'tiktok' })).status, 401); assert.equal(await ask(a), true); assert.equal(await ask(admin), false);
  for (const from of ['', 'toString', '<b>', null]) assert.equal((await call('POST', 'source', { from }, a)).status, 400);
  assert.equal((await call('POST', 'source', { from: 'tiktok' }, a)).status, 200); await call('POST', 'source', { from: 'google' }, a);
  assert.equal(await ask(a), false); assert.equal((await db.first('SELECT src FROM sources')).src, 'tiktok');
});
test('nobody is asked who came by a link, closed the question or joined long ago', async () => {
  const { db, call, join, ask } = await setup(), a = await join('a@x.kz'), { code } = await call('GET', 'invite', null, a), b = await join('b@x.kz', code), c = await join('c@x.kz');
  assert.equal(await ask(b), false); await call('POST', 'source', { from: 'skip' }, c); assert.equal(await ask(c), false);
  await db.run('UPDATE users SET created=? WHERE email=?', Date.now() - 15 * 86_400_000, 'a@x.kz'); assert.equal(await ask(a), false);
});
test('the administrator sees the sums, a closed question is not one of them', async () => {
  const { db, call, join, admin } = await setup(), a = await join('a@x.kz'), { code } = await call('GET', 'invite', null, a); await join('b@x.kz', code);
  for (const [who, from] of [['c', 'tiktok'], ['d', 'tiktok'], ['e', 'friend'], ['f', 'skip']]) await call('POST', 'source', { from }, await join(who + '@x.kz'));
  const r = await call('GET', 'desk/report?days=7', null, admin); assert.deepEqual(r.from, [{ src: 'tiktok', n: 2 }, { src: 'friend', n: 1 }]); assert.equal(r.link, 1);
  const { id } = await db.first("SELECT id FROM users WHERE email='c@x.kz'"); assert.equal((await call('DELETE', 'users', { id }, admin)).status, 200); assert.equal((await db.first('SELECT COUNT(*) n FROM sources')).n, 3);
});
test('a database made before the question gets the table', async () => {
  const url = place(), db = await openDb(url); await db.run('DROP TABLE sources'); db.close();
  const { join, ask } = await setup(url); assert.equal(await ask(await join('a@x.kz')), true);
});
