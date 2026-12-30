import { placeOf } from '../shared/seen.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { dayOf } from '../server/desk.js';
import { GRADES, PRICES, ROWS } from '../shared/price.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw' };
async function setup() {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'dk-')), 'd.sqlite'));
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  const join = async email => (await call('POST', 'register', { name: email[0], email, password: 'good-pass-1' })).cookie;
  return { db, call, join, admin: (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie };
}
const rows = (base, more = {}) => Object.fromEntries(ROWS.map(k => [k, { base: k === 'all' ? '' : base, sale: '', until: '', ...more[k] }]));
const day = n => dayOf(Date.now() + n * 86_400_000);

test('the desk is for the administrator only', async () => {
  const { call, join } = await setup(), a = await join('a@x.kz');
  for (const [m, p] of [['GET', 'report'], ['GET', 'settings'], ['POST', 'prices'], ['POST', 'free'], ['POST', 'notice'], ['GET', 'letters'], ['POST', 'letters'], ['POST', 'block']]) { assert.equal((await call(m, 'desk/' + p, m === 'POST' ? {} : null, a)).status, 403, p); assert.equal((await call(m, 'desk/' + p, m === 'POST' ? {} : null)).status, 401, p) }
});
test('a new price is what the server charges, and it is told to every page', async () => {
  const { call, join, admin } = await setup(), a = await join('a@x.kz'), buy = async () => (await call('POST', 'plan', { grades: [5, 6], period: 'month' }, a)).order.amount;
  assert.equal(await buy(), 2 * PRICES.month);
  const list = (month, year, more = {}) => ({ tariff: { month: rows(month, more.month), year: rows(year, more.year) } }), post = v => call('POST', 'desk/prices', v, admin);
  for (const v of [list(0, 500), list(900, 800), list('x', 900), list(900.5, 2000), {}, { tariff: { month: rows(900) } }, list(900, 2000, { month: { 5: { base: 900, sale: 900 } } }), list(900, 2000, { month: { 5: { base: 900, sale: -5 } } }), list(900, 2000, { month: { 5: { base: 900, sale: 500, until: '10.01.2027' } } })]) assert.equal((await post(v)).status, 400, JSON.stringify(v).slice(0, 90));
  assert.equal((await post(list(900, 2000))).status, 200);
  assert.deepEqual((await call('GET', 'status')).tariff.month[5], { base: 900, sale: 0, until: 0 }); assert.equal(await buy(), 1800);
  // A discount for one grade holds until the end of its day, then the usual price returns by itself.
  assert.equal((await post(list(900, 2000, { month: { 5: { base: 900, sale: 600, until: day(1) } } }))).status, 200); assert.equal(await buy(), 1500);
  assert.equal((await post(list(900, 2000, { month: { 5: { base: 900, sale: 600, until: day(0) } } }))).status, 200); assert.equal(await buy(), 1500);
  assert.equal((await post(list(900, 2000, { month: { 5: { base: 900, sale: 600, until: day(-1) } } }))).status, 200); assert.equal(await buy(), 1800);
  // All grades together have a price of their own, but never a higher one than grade by grade.
  const whole = async () => (await call('POST', 'plan', { grades: GRADES, period: 'year' }, a)).order.amount;
  await post(list(900, 2000)); assert.equal(await whole(), 22_000);
  await post(list(900, 2000, { year: { all: { base: 15_000, sale: 9000, until: '' } } })); assert.equal(await whole(), 9000);
  await post(list(900, 2000, { year: { all: { base: 50_000 } } })); assert.equal(await whole(), 22_000);
});
test('a price that was saved before the table still counts', async () => {
  const { db, call, join } = await setup(), a = await join('a@x.kz');
  await db.run("INSERT INTO settings(key,value) VALUES('prices','{\"month\":800,\"year\":1900}')");
  assert.equal((await call('POST', 'plan', { grades: [5, 6], period: 'year' }, a)).order.amount, 3800);
});
test('a free period opens everything and closes by itself', async () => {
  const { call, join, admin, db } = await setup(), a = await join('a@x.kz'), open = async () => (await call('GET', 'mine', null, a)).grades.length;
  assert.equal(await open(), 0); assert.equal((await call('GET', 'ubt', null, a)).open, false);
  for (const until of [day(-1), '2026-13-40', 'x', day(900)]) assert.equal((await call('POST', 'desk/free', { until }, admin)).status, 400, until);
  assert.equal((await call('POST', 'desk/free', { until: day(0) }, admin)).status, 200);
  assert.equal(await open(), 11); assert.equal((await call('GET', 'ubt', null, a)).open, true); assert.equal((await call('GET', 'mine')).grades.length, 0, 'not for strangers');
  await db.run("UPDATE settings SET value=? WHERE key='free'", JSON.stringify({ until: Date.now() - 1 }));
  assert.equal(await open(), 0); assert.equal((await call('GET', 'ubt', null, a)).open, false); assert.equal((await call('GET', 'status')).free, 0);
});
test('a notice for everybody and letters both ways', async () => {
  const { call, join, admin, db } = await setup(), a = await join('a@x.kz'), b = await join('b@x.kz');
  assert.equal((await call('POST', 'desk/notice', { title: 'Сәлем', until: 'x' }, admin)).status, 400); await call('POST', 'desk/notice', { title: 'Сәлем', text: 'мәтін', until: day(2) }, admin);
  assert.equal((await call('GET', 'status')).notice.title, 'Сәлем'); await call('POST', 'desk/notice', {}, admin); assert.equal((await call('GET', 'status')).notice, null);
  assert.equal((await call('POST', 'letters', { text: ' ' }, a)).status, 400); assert.equal((await call('POST', 'letters', { text: 'Сұрақ' })).status, 401); await call('POST', 'letters', { text: 'Сұрақ' }, a);
  const { people } = await call('GET', 'desk/letters', null, admin); assert.deepEqual([people.length, people[0].fresh, people[0].text], [1, 1, 'Сұрақ']); assert.equal((await call('GET', 'stats', null, admin)).letters, 1);
  await call('GET', 'desk/letters?user=' + people[0].id, null, admin); assert.equal((await call('GET', 'stats', null, admin)).letters, 0);
  assert.equal((await call('POST', 'desk/letters', { user: 'nobody', text: 'x' }, admin)).status, 404); await call('POST', 'desk/letters', { user: people[0].id, text: 'Жауап' }, admin);
  assert.deepEqual((await call('GET', 'letters', null, a)).letters.map(l => [l.mine, l.text]), [[1, 'Сұрақ'], [0, 'Жауап']]); assert.equal((await call('GET', 'letters', null, b)).letters.length, 0);
  assert.equal((await call('DELETE', 'users', { id: people[0].id }, admin)).status, 200); assert.equal((await db.all('SELECT * FROM letters')).length, 0);
});
test('a blocked teacher is out at once and comes back whole', async () => {
  const { call, join, admin } = await setup(), a = await join('a@x.kz'), { users, root } = await call('GET', 'users', null, admin), id = users.find(u => u.email === 'a@x.kz').id, enter = p => call('POST', 'login', { email: 'a@x.kz', password: p });
  assert.equal((await call('POST', 'desk/block', { id: root, block: true }, admin)).status, 400); assert.equal((await call('POST', 'desk/block', { id: 'x', block: true }, admin)).status, 404);
  assert.equal((await call('POST', 'desk/block', { id, block: true, why: 'Спам' }, admin)).status, 200);
  assert.equal((await call('GET', 'letters', null, a)).status, 401); const r = await enter('good-pass-1'); assert.equal(r.status, 403); assert.match(r.error, /Спам/); assert.equal(r.cookie, undefined); assert.equal((await enter('wrong-pass')).status, 401, 'the reason is only for the owner of the password');
  assert.equal((await call('GET', 'users', null, admin)).users.find(u => u.id === id).block, 'Спам');
  await call('POST', 'desk/block', { id }, admin); assert.equal((await enter('good-pass-1')).status, 200);
});
test('the report counts teachers, days and money, not the administrator', async () => {
  const { call, join, admin, db } = await setup(), a = await join('a@x.kz'); await join('b@x.kz'); await call('GET', 'me', null, admin); await call('GET', 'me', null, a); await call('GET', 'me', null, a);
  const id = (await db.first("SELECT id FROM users WHERE email='a@x.kz'")).id; await db.run('INSERT INTO visits(user_id,day,ai) VALUES(?,?,3)', id, day(-2));
  const { order } = await call('POST', 'plan', { grades: [5], period: 'year' }, a); await call('POST', 'paid', { id: order.id, payer: 'Айгүл С.' }, a); assert.equal((await call('GET', 'desk/report?days=7', null, admin)).payments, 1); await call('POST', 'orders', { id: order.id, approve: true }, admin);
  const pick = r => [r.joined, r.came, r.back, r.ai, r.aiUsers, r.paid, r.money, r.teachers, r.open];
  assert.deepEqual(pick(await call('GET', 'desk/report?days=7', null, admin)), [2, 1, 1, 3, 1, 1, PRICES.year, 2, 1]); assert.deepEqual(pick(await call('GET', 'desk/report?days=1', null, admin)), [2, 1, 0, 0, 0, 1, PRICES.year, 2, 1]);
  const u = (await call('GET', 'users', null, admin)).users.find(x => x.id === id); assert.deepEqual([u.seen, u.open], [day(0), '5']);
});

test('visitors are counted as sums of the day: no names, no programs, no invented words', async () => {
  const { join, admin, db, call: ask } = await setup(), a = await join('a@x.kz');
  const seen = (what, ua = 'Mozilla/5.0 (Linux; Android 14)', ip = '1.1.1.1') => api(new Request('http://localhost/api/seen', { method: 'POST', headers: { 'user-agent': ua, 'x-real-ip': ip }, body: JSON.stringify({ what }) }), env, db).then(r => r.status);
  assert.equal(await seen(['new', 'day', 'from:tiktok', 'new', 'hello', 'from:evil']), 200); assert.equal(await seen(['new', 'lesson'], undefined, '2.2.2.2'), 200);
  assert.equal(await seen(['hello']), 400); assert.equal(await seen('new'), 400); await seen(['new'], 'Googlebot/2.1');
  const r = await ask('GET', 'desk/report?days=1', null, admin); assert.deepEqual(r.counts, { new: 2, day: 1, 'from:tiktok': 1, lesson: 1 }); assert.equal(r.counted, day(0));
  assert.equal((await ask('GET', 'desk/report?days=1', null, a)).status, 403); assert.deepEqual(Object.keys(await db.first('SELECT * FROM counts')), ['day', 'what', 'n']);
  await db.run("UPDATE counts SET day=?", day(-9)); assert.deepEqual((await ask('GET', 'desk/report?days=7', null, admin)).counts, {}); assert.equal((await ask('GET', 'desk/report?days=30', null, admin)).counts.new, 2);
  let last = 0; for (let i = 0; i < 301; i++) last = await seen(['day'], undefined, '3.3.3.3'); assert.equal(last, 429);
});
test('the place a visitor came from', () => {
  for (const [from, ref, want] of [['tiktok', 'https://www.google.com/', 'tiktok'], ['evil', 'https://www.google.kz/search', 'google'], ['', '', 'direct'], ['', 'https://gemini.google.com/', 'ai'], ['', 'https://chatgpt.com/', 'ai'], ['', 'https://me.test/sabaq/', 'list'], ['', 'https://l.instagram.com/', 'instagram'], ['', 'android-app://org.telegram.messenger/', 'telegram'], ['', 'https://nottiktok.com/', 'other'], ['constructor', 'x', 'direct']]) assert.equal(placeOf(from, ref, 'me.test'), want, from + ref);
});
