import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { restore } from '../server/backup.js';
import { openDb } from '../server/db.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' }, fresh = () => openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'bk-')), 'd.sqlite'));
const callOf = db => async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db), text = await r.text(); return { status: r.status, size: text.length, cookie: r.headers.get('set-cookie')?.split(';')[0], ...JSON.parse(text) } };

test('the copy holds everything but secrets, comes in parts, and goes into an empty database only', async () => {
  const db = await fresh(), call = callOf(db), a = (await call('POST', 'register', { name: 'Айша', email: 'a@x.kz', password: 'good-pass-1', school: '№5' })).cookie, admin = (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie;
  const id = (await call('GET', 'me', null, a)).user.id, receipt = 'data:image/png;base64,' + 'A'.repeat(690_000);
  for (let i = 0; i < 27; i++) await db.run("INSERT INTO orders(id,user_id,code,grades,period,amount,payer,receipt,status,note,created,sent,decided,promo,off) VALUES(?,?,?,'[5]','month',700,'А',?,'paid','',1,1,1,'',0)", 'o' + i, id, 'T' + i, receipt);
  await db.run('INSERT INTO access(user_id,grade,until) VALUES(?,5,?)', id, Date.now() + 1e9);
  assert.equal((await call('GET', 'desk/backup', null, a)).status, 403); assert.equal((await call('GET', 'desk/backup')).status, 401);
  const { tables } = await call('GET', 'desk/backup', null, admin), copy = { site: 'Sabaq-time', tables: {} };
  for (const t of ['sessions', 'attempts', 'resets', 'joins', 'telegram']) { assert.ok(!tables.includes(t), t); assert.equal((await call('GET', 'desk/backup?table=' + t, null, admin)).status, 404) }
  for (const t of tables) { copy.tables[t] = []; let after = 0; do { const p = await call('GET', `desk/backup?table=${t}&after=${after}`, null, admin); assert.equal(p.status, 200); assert.ok(p.size < 4_200_000); copy.tables[t].push(...p.rows); after = p.next } while (after) }
  assert.equal(copy.tables.orders.length, 27); assert.equal(new Set(copy.tables.orders.map(o => o.id)).size, 27); assert.equal(copy.tables.users.length, 2);
  assert.doesNotMatch(JSON.stringify(copy.tables.users), /password/);
  const file = JSON.parse(JSON.stringify(copy)); await assert.rejects(restore(db, file)); await assert.rejects(restore(await fresh(), { ...file, site: 'x' }));
  const db2 = await fresh(); await restore(db2, file);
  for (const t of tables) assert.equal((await db2.first(`SELECT COUNT(*) n FROM "${t}"`)).n, copy.tables[t].length, t);
  assert.equal((await db2.first("SELECT p.school FROM users u JOIN profiles p ON p.user_id=u.id WHERE u.email='a@x.kz'")).school, '№5');
  assert.equal((await callOf(db2)('POST', 'login', { email: 'a@x.kz', password: 'good-pass-1' })).status, 401);
});
