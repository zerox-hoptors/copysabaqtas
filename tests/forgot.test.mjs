import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';

async function setup(more = {}) {
  const box = [], env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw', ...more };
  if (!('sendMail' in more) || more.sendMail) env.sendMail = async m => { await more.sendMail?.(m); box.push(m) };
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'fg-')), 'd.sqlite'));
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  /** Opens an account the way a teacher does: with the code from the letter when letters are on. */
  const join = async who => { const r = await call('POST', 'register', who); return r.wait ? call('POST', 'register', { ...who, code: /\d{6}/.exec(box.at(-1).text)[0] }) : r };
  const cookie = (await join({ name: 'Айша', email: 'a@gmail.com', password: 'old-pass-1' })).cookie; box.length = 0;
  return { db, call, join, box, cookie, code: () => /\d{6}/.exec(box.at(-1).text)[0], later: () => db.run('DELETE FROM attempts') };
}
const wrongOf = c => c === '111111' ? '222222' : '111111';

test('the code from the letter sets a new password once and signs every device out', async () => {
  const { call, box, cookie, code } = await setup();
  assert.equal((await call('GET', 'status')).mail, true);
  assert.equal((await call('POST', 'forgot', { email: ' A@Gmail.com ' })).status, 200);
  assert.equal(box.length, 1); assert.equal(box[0].to, 'a@gmail.com');
  assert.equal((await call('POST', 'reset', { email: 'a@gmail.com', code: code(), password: 'short' })).status, 400);
  assert.equal((await call('POST', 'reset', { email: 'a@gmail.com', code: code(), password: 'new-pass-1' })).status, 200);
  assert.equal((await call('GET', 'me', null, cookie)).user, null);
  assert.equal((await call('POST', 'login', { email: 'a@gmail.com', password: 'old-pass-1' })).status, 401);
  assert.equal((await call('POST', 'login', { email: 'a@gmail.com', password: 'new-pass-1' })).status, 200);
  assert.equal((await call('POST', 'reset', { email: 'a@gmail.com', code: code(), password: 'third-pass' })).status, 410);
});
test('five wrong guesses close the code, also when they come together', async () => {
  const { call, code } = await setup(); await call('POST', 'forgot', { email: 'a@gmail.com' });
  const r = await Promise.all(Array.from({ length: 12 }, () => call('POST', 'reset', { email: 'a@gmail.com', code: wrongOf(code()), password: 'new-pass-1' })));
  assert.equal(r.filter(x => x.status === 400).length, 5); assert.equal(r.filter(x => x.status === 410).length, 7);
  assert.equal((await call('POST', 'reset', { email: 'a@gmail.com', code: code(), password: 'new-pass-1' })).status, 410);
});
test('a code grows old, a newer one replaces it, and it fits only its own account', async () => {
  const { db, call, join, box, code, later } = await setup(); await join({ name: 'Б', email: 'b@gmail.com', password: 'old-pass-2' }); box.length = 0;
  await call('POST', 'forgot', { email: 'a@gmail.com' }); const first = code();
  assert.equal((await call('POST', 'forgot', { email: 'a@gmail.com' })).status, 429); assert.equal(box.length, 1);
  assert.equal((await call('POST', 'reset', { email: 'b@gmail.com', code: first, password: 'new-pass-1' })).status, 410);
  await later(); await call('POST', 'forgot', { email: 'a@gmail.com' });
  if (first !== code()) assert.equal((await call('POST', 'reset', { email: 'a@gmail.com', code: first, password: 'new-pass-1' })).status, 400);
  await db.run('UPDATE resets SET until=?', Date.now() - 1);
  assert.equal((await call('POST', 'reset', { email: 'a@gmail.com', code: code(), password: 'new-pass-1' })).status, 410);
});
test('no letter to strangers or for the main administrator; a failed letter can be asked for again', async () => {
  const { call, box } = await setup(); await call('POST', 'login', { email: 'boss@school.test', password: 'test-pw' });
  assert.equal((await call('POST', 'forgot', { email: 'boss@school.test' })).status, 403); assert.equal((await call('POST', 'forgot', { email: 'no@gmail.com' })).status, 404); assert.equal(box.length, 0);
  let down = true; const b = await setup({ sendMail: async () => { if (down) throw Error('down') } });
  assert.equal((await b.call('POST', 'forgot', { email: 'a@gmail.com' })).status, 502); down = false; assert.equal((await b.call('POST', 'forgot', { email: 'a@gmail.com' })).status, 200);
  const c = await setup({ sendMail: undefined }); assert.equal((await c.call('GET', 'status')).mail, false); assert.equal((await c.call('POST', 'forgot', { email: 'a@gmail.com' })).status, 503);
});
test('the test letter is for administrators; a blocked teacher stays blocked after a new password', async () => {
  const { db, call, cookie, code, box } = await setup({ GMAIL_USER: 'site@gmail.com' }), admin = (await call('POST', 'login', { email: 'boss@school.test', password: 'test-pw' })).cookie;
  assert.equal((await call('POST', 'mail', {}, cookie)).status, 403); assert.equal((await call('POST', 'mail', {}, admin)).status, 200); assert.equal(box[0].to, 'site@gmail.com');
  const id = (await db.first("SELECT id FROM users WHERE email='a@gmail.com'")).id; await call('POST', 'desk/block', { id, on: true, why: 'x' }, admin);
  if (!await db.first('SELECT 1 y FROM blocks WHERE user_id=?', id)) await db.run('INSERT INTO blocks SELECT ?,?,?', id, 'x', Date.now()).catch(() => {});
  await call('POST', 'forgot', { email: 'a@gmail.com' }); await call('POST', 'reset', { email: 'a@gmail.com', code: code(), password: 'new-pass-1' });
  assert.equal((await call('POST', 'login', { email: 'a@gmail.com', password: 'new-pass-1' })).status, 403);
});
test('the code is checked first, and a right one leaves room to choose a password', async () => {
  const { call, code } = await setup(), check = c => call('POST', 'forgot-code', { email: 'a@gmail.com', code: c }); await call('POST', 'forgot', { email: 'a@gmail.com' });
  for (let i = 0; i < 4; i++) assert.equal((await check(wrongOf(code()))).status, 400);
  assert.equal((await check(code())).status, 200);
  assert.equal((await call('POST', 'login', { email: 'a@gmail.com', password: 'old-pass-1' })).status, 200);
  assert.equal((await call('POST', 'reset', { email: 'a@gmail.com', code: wrongOf(code()), password: 'new-pass-1' })).status, 400);
  assert.equal((await call('POST', 'reset', { email: 'a@gmail.com', code: code(), password: 'new-pass-1' })).status, 200);
  assert.equal((await check(code())).status, 410);
});
test('an account opens only with the code from the letter', async () => {
  const { db, call, box, code, later } = await setup(), who = { name: 'Берік', email: 'B@gmail.com', password: 'good-pass-1' }, exists = () => db.first("SELECT id FROM users WHERE email='b@gmail.com'");
  const r = await call('POST', 'register', who); assert.equal(r.wait, true); assert.equal(r.cookie, undefined); assert.equal(await exists(), null); assert.equal(box[0].to, 'b@gmail.com');
  assert.equal((await call('POST', 'register', who)).status, 429);
  assert.equal((await call('POST', 'register', { ...who, code: '' })).status, 400); assert.equal((await call('POST', 'register', { ...who, code: wrongOf(code()) })).status, 400);
  assert.equal((await call('POST', 'register', { ...who, email: 'c@gmail.com', code: code() })).status, 410);
  const done = await call('POST', 'register', { ...who, code: code() }); assert.equal(done.status, 200); assert.equal((await call('GET', 'me', null, done.cookie)).user.email, 'b@gmail.com');
  assert.equal((await call('POST', 'register', { ...who, code: code() })).status, 409);
  await later(); const x = { ...who, email: 'd@gmail.com' }; await call('POST', 'register', x);
  const all = await Promise.all(Array.from({ length: 9 }, () => call('POST', 'register', { ...x, code: wrongOf(code()) }))); assert.equal(all.filter(y => y.status === 400).length, 5);
  assert.equal((await call('POST', 'register', { ...x, code: code() })).status, 410);
});
test('a refused address is told about; a broken mailbox of the site does not close the door', async () => {
  let fault = null; const { db, call } = await setup({ sendMail: async () => { if (fault) throw Object.assign(Error('x'), { code: fault }) } });
  fault = 'EENVELOPE'; assert.equal((await call('POST', 'register', { name: 'В', email: 'v@gmial.zz', password: 'good-pass-1' })).status, 400); assert.equal(await db.first("SELECT id FROM users WHERE email='v@gmial.zz'"), null);
  fault = 'EAUTH'; const r = await call('POST', 'register', { name: 'В', email: 'v@gmail.com', password: 'good-pass-1' }); assert.equal(r.status, 200); assert.ok(r.cookie);
});
