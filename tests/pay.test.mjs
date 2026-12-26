import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' }, DAY = 86_400_000;
async function setup() {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'sabaq-')), 'test.sqlite'));
  const call = async (method, route, body, cookie) => {
    const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db);
    return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) };
  };
  const login = async (email, password) => (await call('POST', 'login', { email, password })).cookie;
  const admin = await login(env.ADMIN_EMAIL, env.ADMIN_PASSWORD), ids = {};
  for (const x of ['a', 'b']) ids[x] = (await call('POST', 'users', { name: x, email: x + '@x.kz', password: 'good-pass-1' }, admin)).id;
  return { db, call, admin, ids, a: await login('a@x.kz', 'good-pass-1'), b: await login('b@x.kz', 'good-pass-1') };
}
const days = t => Math.round((t - Date.now()) / DAY);

test('the server counts the sum itself: 700 a month and 1200 a year for each grade', async () => {
  const { call, a } = await setup();
  const month = await call('POST', 'plan', { grades: [5, 5, '6', 12, 0], period: 'month', amount: 1 }, a);
  assert.deepEqual([month.order.grades, month.order.amount], [[5, 6], 1400]);
  const year = await call('POST', 'plan', { grades: Array.from({ length: 11 }, (_, i) => i + 1), period: 'year' }, a);
  assert.equal(year.order.amount, 13_200);
  assert.equal((await call('GET', 'plan', null, a)).orders.length, 1, 'an unpaid order is replaced');
  for (const bad of [{ grades: [], period: 'month' }, { grades: [1], period: 'week' }, { grades: [1], period: 'toString' }, { grades: 5, period: 'year' }]) assert.equal((await call('POST', 'plan', bad, a)).status, 400);
  assert.equal((await call('POST', 'plan', { grades: [1], period: 'month' })).status, 401);
});

test('grades open only after the administrator confirms, and once for one payment', async () => {
  const { call, a, b, admin, ids } = await setup();
  const { order } = await call('POST', 'plan', { grades: [5, 6], period: 'month' }, a);
  assert.equal((await call('GET', 'orders', null, admin)).orders.length, 0, 'unpaid orders do not bother the administrator');
  assert.equal((await call('POST', 'paid', { id: order.id, payer: '' }, a)).status, 400);
  assert.equal((await call('POST', 'paid', { id: order.id, payer: 'Айгүл С.' }, b)).status, 409, 'not somebody else’s order');
  assert.equal((await call('POST', 'paid', { id: order.id, payer: 'Айгүл С.', receipt: 'data:image/svg+xml;base64,AAAA' }, a)).status, 400);
  assert.equal((await call('POST', 'paid', { id: order.id, payer: 'Айгүл С.', receipt: 'data:image/png;base64,AAAA' }, a)).status, 200);
  assert.deepEqual((await call('GET', 'plan', null, a)).access, {});
  assert.equal((await call('GET', 'stats', null, admin)).payments, 1);
  assert.equal((await call('GET', 'receipt?id=' + order.id, null, b)).status, 404);
  assert.equal((await call('GET', 'receipt?id=' + order.id, null, admin)).receipt, 'data:image/png;base64,AAAA');
  for (const [m, p] of [['GET', 'orders'], ['POST', 'orders'], ['POST', 'access'], ['DELETE', 'access'], ['GET', 'access?user=' + ids.a]])
    assert.equal((await call(m, p, m === 'GET' ? null : { id: order.id, approve: true, user: ids.a, grades: [1], period: 'year' }, a)).status, 403, m + p);
  const twice = await Promise.all([1, 2].map(() => call('POST', 'orders', { id: order.id, approve: true }, admin)));
  assert.deepEqual(twice.map(x => x.status).sort(), [200, 409]);
  const { access, orders } = await call('GET', 'plan', null, a);
  assert.deepEqual(Object.keys(access), ['5', '6']);
  assert.ok(days(access[5]) >= 28 && days(access[5]) <= 31, 'one month, not two');
  assert.equal(orders[0].status, 'paid');
  assert.deepEqual((await call('GET', 'plan', null, b)).access, {});
});

test('new time is added to what is left; a refusal opens nothing; ended time is closed', async () => {
  const { call, db, a, admin, ids } = await setup();
  const buy = async (grades, period, approve, note) => { const { order } = await call('POST', 'plan', { grades, period }, a); await call('POST', 'paid', { id: order.id, payer: 'А. С.' }, a); return call('POST', 'orders', { id: order.id, approve, note }, admin) };
  await buy([7], 'month', true); await buy([7], 'year', true);
  let plan = await call('GET', 'plan', null, a);
  assert.ok(days(plan.access[7]) >= 392 && days(plan.access[7]) <= 397);
  await buy([8], 'year', false, 'Ақша түспеді');
  plan = await call('GET', 'plan', null, a);
  assert.equal(plan.access[8], undefined);
  assert.deepEqual([plan.orders[0].status, plan.orders[0].note], ['rejected', 'Ақша түспеді']);
  await db.run('UPDATE access SET until=? WHERE grade=7', Date.now() - DAY);
  assert.deepEqual((await call('GET', 'plan', null, a)).access, {});
  await buy([7], 'month', true);
  assert.ok(days((await call('GET', 'plan', null, a)).access[7]) <= 31, 'the time without a subscription is not counted');
  assert.deepEqual(Object.keys((await call('POST', 'access', { user: ids.b, grades: [1, 2], period: 'month' }, admin)).access), ['1', '2']);
  assert.deepEqual(Object.keys((await call('DELETE', 'access', { user: ids.b, grade: 1 }, admin)).access), ['2']);
  assert.equal((await call('POST', 'access', { user: 'nobody', grades: [1], period: 'month' }, admin)).status, 404);
  assert.equal((await call('DELETE', 'users', { id: ids.a }, admin)).status, 200);
});

test('promo codes: only the administrator makes them, the server counts the discount', async () => {
  const { call, a, b, admin } = await setup();
  for (const m of ['GET', 'POST', 'DELETE']) assert.equal((await call(m, 'promos', m === 'GET' ? null : { code: 'AAA', percent: 100 }, a)).status, 403);
  for (const bad of [{ code: 'A', percent: 10 }, { code: 'ABC', percent: 0 }, { code: 'ABC', percent: 101 }, { code: 'A B<', percent: 5 }, { code: 'ABC', percent: 5, until: '2020-01-01' }, { code: 'ABC', percent: 5, until: 'x' }, { code: 'ABC', percent: 5, grades: 12 }]) assert.equal((await call('POST', 'promos', bad, admin)).status, 400, JSON.stringify(bad));
  assert.equal((await call('POST', 'promos', { code: 'ustaz20', percent: 20, uses: 1, period: 'month', grades: 2 }, admin)).code, 'USTAZ20');
  assert.equal((await call('POST', 'promos', { code: 'USTAZ20', percent: 50 }, admin)).status, 409);
  assert.equal((await call('POST', 'promo', { code: 'USTAZ20' })).status, 401);
  assert.equal((await call('POST', 'promo', { code: 'nope' }, a)).status, 404);
  assert.deepEqual((await call('POST', 'promo', { code: ' ustaz20 ' }, a)).promo, { code: 'USTAZ20', percent: 20, period: 'month', grades: 2 });
  assert.equal((await call('POST', 'plan', { grades: [5], period: 'year', promo: 'USTAZ20' }, a)).status, 400, 'only for a month');
  assert.equal((await call('POST', 'plan', { grades: [5, 6, 7], period: 'month', promo: 'USTAZ20' }, a)).status, 400, 'two grades at most');
  const { order } = await call('POST', 'plan', { grades: [5, 6], period: 'month', promo: 'ustaz20', off: 99 }, a);
  assert.deepEqual([order.amount, order.off, order.status], [1120, 20, 'open']);
  assert.deepEqual((await call('GET', 'plan', null, a)).access, {}, 'a discount still waits for the money');
  assert.equal((await call('POST', 'plan', { grades: [5], period: 'month', promo: 'USTAZ20' }, b)).status, 400, 'the only place is held');
  assert.equal((await call('POST', 'plan', { grades: [6], period: 'month', promo: 'USTAZ20' }, a)).status, 200, 'the same teacher may choose again');
  const again = (await call('GET', 'plan', null, a)).orders[0]; await call('POST', 'paid', { id: again.id, payer: 'А. С.' }, a);
  assert.equal((await call('POST', 'orders', { id: again.id, approve: false }, admin)).status, 200);
  assert.equal((await call('POST', 'promo', { code: 'USTAZ20' }, a)).status, 200, 'a refusal gives the code back');
  assert.equal((await call('DELETE', 'promos', { code: 'USTAZ20' }, admin)).status, 200);
  assert.equal((await call('POST', 'promo', { code: 'USTAZ20' }, a)).status, 404);
  assert.equal((await call('POST', 'plan', { grades: [6], period: 'month' }, a)).order.amount, 700);
});

test('a 100 % code opens grades at once, one time for one teacher, even when pressed many times', async () => {
  const { call, db, a, b, admin } = await setup();
  await call('POST', 'promos', { code: 'SYILYQ', percent: 100, uses: 1, period: 'month', grades: 1 }, admin);
  const all = await Promise.all([a, a, b, b].map(c => call('POST', 'plan', { grades: [8], period: 'month', promo: 'SYILYQ' }, c)));
  assert.equal(all.filter(x => x.status === 200).length, 1); assert.equal(all.find(x => x.status === 200).order.status, 'paid');
  const plans = await Promise.all([a, b].map(c => call('GET', 'plan', null, c))), won = plans.filter(p => p.access[8]);
  assert.equal(won.length, 1); assert.ok(days(won[0].access[8]) <= 31, 'one month only');
  assert.equal((await call('GET', 'promos', null, admin)).promos[0].used, 1);
  assert.equal((await call('GET', 'stats', null, admin)).payments, 0, 'nothing to check');
  await call('POST', 'promos', { code: 'ESKI', percent: 100 }, admin); await db.run("UPDATE promos SET until=1 WHERE code='ESKI'");
  assert.match((await call('POST', 'promo', { code: 'ESKI' }, a)).error, /мерзімі/);
});

test('an older database gets the promo columns and keeps its orders', async () => {
  const file = 'file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'old-')), 'old.sqlite'), old = await openDb(file);
  await old.batch([['ALTER TABLE orders DROP COLUMN promo'], ['ALTER TABLE orders DROP COLUMN off'], ['DROP TABLE promos'], ["INSERT INTO users(id,email,name,role,password,created) VALUES('u','u@x.kz','U','teacher','x',1)"], ["INSERT INTO orders(id,user_id,code,grades,period,amount,payer,receipt,status,note,created,sent,decided) VALUES('o','u','T1','[5]','month',700,'','','open','',1,0,0)"]]); old.close();
  const db = await openDb(file); assert.deepEqual(await db.first('SELECT id,promo,off FROM orders'), { id: 'o', promo: '', off: 0 }); assert.deepEqual(await db.all('SELECT * FROM promos'), []);
});
