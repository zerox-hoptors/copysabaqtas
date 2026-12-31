import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { createHmac } from 'node:crypto';
import { createClient } from '@libsql/client';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { handle } from '../server/node.js';

const SITE = 'https://site.test', TOKEN = '1:abc', HOOK = createHmac('sha256', TOKEN).update('sabaq-time hook').digest('hex');
async function setup(t) {
  const env = { ADMIN_EMAIL: 'boss@gmail.com', ADMIN_PASSWORD: 'test-pw', TELEGRAM_BOT_TOKEN: TOKEN, GOOGLE_CLIENT_ID: 'cid', GOOGLE_CLIENT_SECRET: 'sec' }, sent = [], card = {}, real = globalThis.fetch;
  t.after(() => { globalThis.fetch = real });
  globalThis.fetch = async (u, o) => {
    if (String(u) === 'https://oauth2.googleapis.com/token') { assert.equal(o.body.get('redirect_uri'), SITE + '/api/google/back'); assert.ok(o.body.get('code_verifier')); return Response.json({ id_token: 'x.' + Buffer.from(JSON.stringify({ aud: 'cid', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 60, email_verified: true, ...card })).toString('base64url') + '.y' }) }
    if (!String(u).startsWith('https://api.telegram.org/')) return real(u, o);
    const name = String(u).split('/').at(-1); if (name === 'sendMessage') sent.push(JSON.parse(o.body));
    return Response.json({ ok: true, result: name === 'getMe' ? { username: 'sabaq_bot' } : name === 'getWebhookInfo' ? { url: SITE + '/api/telegram/hook' } : {} });
  };
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'so-')), 'd.sqlite'));
  const raw = (method, route, body, cookie, more = {}) => api(new Request(SITE + '/api/' + route, { method, headers: { ...(cookie && { cookie }), ...more }, body: body && JSON.stringify(body) }), env, db);
  const call = async (...a) => { const r = await raw(...a); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json()) } };
  const press = (start, id = 77, chat = id) => call('POST', 'telegram/hook', { message: { text: '/start in_' + start, chat: { id: chat, type: 'private' }, from: { id, first_name: 'Айша', last_name: 'Т' } } }, '', { 'x-telegram-bot-api-secret-token': HOOK });
  const tg = async (id, cookie) => { const s = await call('POST', 'telegram/start', {}, cookie), start = s.link.split('in_')[1]; await press(start, id); return { ...s, start, code: /\d{6}/.exec(sent.at(-1).text)[0] } };
  /** A whole trip to Google and back; returns where it ended and the session. */
  const google = async (who, { cookie = '', query = '', spoil } = {}) => {
    const a = await raw('GET', 'google/start' + query, null, cookie), at = new URL(a.headers.get('location'), SITE); if (at.host !== 'accounts.google.com') return { end: at.hash };
    const kept = a.headers.get('set-cookie').split(';')[0]; for (const k in card) delete card[k]; Object.assign(card, { nonce: at.searchParams.get('nonce') }, who);
    const b = await raw('GET', `google/back?code=c&state=${spoil ? 'x' : at.searchParams.get('state')}`, null, [cookie, kept].filter(Boolean).join('; ')), set = b.headers.getSetCookie();
    assert.ok(set.some(c => /^sabaqtime_google=;.*Max-Age=0/.test(c)));
    return { end: b.headers.get('location'), cookie: set.find(c => c.startsWith('sabaqtime_session='))?.split(';')[0] };
  };
  const me = async c => (await call('GET', 'me', null, c)).user, join = async (email, name = 'Б') => (await call('POST', 'register', { name, email, password: 'old-pass-1' })).cookie;
  return { env, db, sent, call, press, tg, google, me, join };
}
const G = { sub: '900', email: 'a@gmail.com', name: 'Айгүл' }, wrong = c => c === '111111' ? '222222' : '111111';

test('Telegram: a new person is asked first, then gets one account and comes back to it', async t => {
  const { call, tg, me, db } = await setup(t); assert.equal((await call('GET', 'status')).telegram, true);
  const a = await tg(77); assert.equal((await call('POST', 'telegram/code', { id: a.id, code: a.code })).fresh, true); assert.equal((await db.first('SELECT COUNT(*) n FROM users')).n, 0);
  const made = await call('POST', 'telegram/code', { id: a.id, code: a.code, create: true }), user = await me(made.cookie); assert.equal(user.name, 'Айша Т'); assert.equal(user.role, 'teacher');
  assert.equal((await call('POST', 'telegram/code', { id: a.id, code: a.code, create: true })).status, 410);
  const b = await tg(77), back = await call('POST', 'telegram/code', { id: b.id, code: b.code }); assert.equal((await me(back.cookie)).id, user.id);
  assert.equal((await call('POST', 'login', { email: user.email, password: '-' })).status, 401); assert.equal((await call('DELETE', 'logins', { provider: 'telegram' }, back.cookie)).status, 400);
  assert.equal((await call('POST', 'register', { name: 'x', email: 'tg5@telegram.invalid', password: 'old-pass-1' })).status, 400);
  await db.run("INSERT INTO blocks(user_id,why,created) VALUES(?,'спам',1)", user.id); const c = await tg(77), no = await call('POST', 'telegram/code', { id: c.id, code: c.code }); assert.equal(no.status, 403); assert.match(no.error, /спам/);
});
test('Telegram: the link alone, a foreign code, wrong guesses and an old code open nothing', async t => {
  const { call, tg, press, db, sent } = await setup(t), a = await tg(77), b = await tg(78);
  assert.equal((await call('POST', 'telegram/code', { id: a.start, code: a.code })).status, 410);
  if (a.code !== b.code) assert.equal((await call('POST', 'telegram/code', { id: a.id, code: b.code })).status, 400);
  const before = sent.length; await press(a.start, 99); assert.doesNotMatch(sent.at(-1).text, /\d{6}/); assert.equal(sent.length, before + 1); await press(b.start, 78, 5); assert.equal(sent.length, before + 1);
  const c = await tg(79), all = await Promise.all(Array.from({ length: 12 }, () => call('POST', 'telegram/code', { id: c.id, code: wrong(c.code) }))); assert.equal(all.filter(x => x.status === 400).length, 5);
  assert.equal((await call('POST', 'telegram/code', { id: c.id, code: c.code })).status, 410);
  const d = await tg(80); await db.run('UPDATE tg_codes SET until=1'); assert.equal((await call('POST', 'telegram/code', { id: d.id, code: d.code })).status, 410);
  const s = await call('POST', 'telegram/start', {}); assert.equal((await call('POST', 'telegram/code', { id: s.id, code: '000000' })).status, 410);
  assert.equal((await call('POST', 'telegram/hook', { message: { text: '/start in_' + s.link.split('in_')[1], chat: { id: 1, type: 'private' }, from: { id: 1 } } })).status, 403);
});
test('a teacher joins Telegram to the account they have; another account cannot take it', async t => {
  const { call, tg, me, join, db } = await setup(t), one = await join('one@mail.kz'), two = await join('two@mail.kz'), id = (await me(one)).id;
  const a = await tg(77, one); assert.equal((await call('POST', 'telegram/code', { id: a.id, code: a.code, link: true }, one)).ok, true); assert.deepEqual((({ list, password }) => ({ list, password }))(await call('GET', 'logins', null, one)), { list: ['telegram'], password: true });
  const b = await tg(77, two); assert.equal((await call('POST', 'telegram/code', { id: b.id, code: b.code, link: true }, two)).status, 409);
  const c = await tg(77), back = await call('POST', 'telegram/code', { id: c.id, code: c.code }); assert.equal((await me(back.cookie)).id, id);
  const boss = (await call('POST', 'login', { email: 'boss@gmail.com', password: 'test-pw' })).cookie; assert.equal((await call('POST', 'telegram/start', {}, boss)).status, 403);
  await call('DELETE', 'users', { id }, boss); assert.equal((await db.first('SELECT COUNT(*) n FROM logins')).n, 0);
  const mine = await call('POST', 'telegram', { step: 'start' }, boss); await call('POST', 'telegram/hook', { message: { text: '/start ' + mine.link.split('start=')[1], chat: { id: 5, type: 'private' }, from: { id: 5 } } }, '', { 'x-telegram-bot-api-secret-token': HOOK }); assert.equal((await call('GET', 'telegram', null, boss)).on, true);
});
test('Google: opens an account, knows the person again, and joins a Gmail address that is already here', async t => {
  const { google, me, join, call, db } = await setup(t), a = await google(G); assert.equal(a.end, '/index.html#/login'); const u = await me(a.cookie); assert.equal(u.email, 'a@gmail.com'); assert.equal(u.name, 'Айгүл');
  assert.equal((await me((await google({ ...G, email: 'new@gmail.com' })).cookie)).id, u.id); assert.equal((await google({ ...G, sub: '901' })).end, '/index.html#/login/google-exists');
  const old = (await me(await join('b@gmail.com'))).id; assert.equal((await me((await google({ sub: '5', email: 'b@gmail.com' })).cookie)).id, old); assert.equal((await call('POST', 'login', { email: 'b@gmail.com', password: 'old-pass-1' })).status, 200);
  const c = await join('c@mail.kz'); assert.equal((await google({ sub: '6', email: 'c@mail.kz' })).end, '/index.html#/login/google-exists');
  assert.equal((await google({ sub: '6', email: 'c@mail.kz' }, { cookie: c, query: '?link=1' })).end, '/index.html#/profile/google-ok'); assert.equal((await me((await google({ sub: '6', email: 'c@mail.kz' })).cookie)).email, 'c@mail.kz');
  assert.equal((await google({ sub: '5' }, { cookie: c, query: '?link=1' })).end, '/index.html#/profile/google-taken'); assert.equal((await db.first('SELECT COUNT(*) n FROM users')).n, 3);
});
test('Google: a foreign state, a foreign card, an unconfirmed address, the administrator and a blocked teacher stay outside', async t => {
  const { google, env, db, me } = await setup(t), end = async (who, o) => { const r = await google(who, o); assert.equal(r.cookie, undefined); return r.end.split('google-')[1] };
  assert.equal(await end(G, { spoil: true }), 'old'); assert.equal(await end({ ...G, nonce: 'z' }), 'fail'); assert.equal(await end({ ...G, aud: 'other' }), 'fail'); assert.equal(await end({ ...G, exp: 1 }), 'fail'); assert.equal(await end({ ...G, iss: 'https://evil.test' }), 'fail');
  assert.equal(await end({ ...G, email_verified: false }), 'mail'); assert.equal(await end({ sub: '1', email: 'boss@gmail.com' }), 'admin'); assert.equal((await db.first('SELECT COUNT(*) n FROM users')).n, 0);
  const id = (await me((await google(G)).cookie)).id; await db.run("INSERT INTO blocks(user_id,why,created) VALUES(?,'',1)", id); assert.equal(await end(G), 'block');
  await db.run('DELETE FROM blocks'); await db.run("UPDATE users SET role='admin' WHERE id=?", id); assert.equal(await end(G), 'admin');
  delete env.GOOGLE_CLIENT_SECRET; assert.equal(await end(G), 'off');
});
test('both cookies of one answer reach the browser, and an old database gets the new tables', async t => {
  const { env, db } = await setup(t), state = 's'.repeat(8), server = http.createServer((q, r) => handle(q, r, env, db)).listen(0, '127.0.0.1'); await new Promise(r => server.once('listening', r)); t.after(() => server.close());
  env.VERCEL = '1'; const kept = globalThis.fetch; globalThis.fetch = async (u, o) => /googleapis/.test(u) ? Response.json({ id_token: 'x.' + Buffer.from(JSON.stringify({ aud: 'cid', iss: 'accounts.google.com', exp: Date.now() / 1000 + 60, nonce: 'n', sub: '1', email: 'q@gmail.com', email_verified: true })).toString('base64url') + '.y' }) : kept(u, o);
  const cookies = await new Promise((yes, no) => http.get({ port: server.address().port, host: '127.0.0.1', path: `/api/google/back?code=c&state=${state}`, headers: { cookie: `sabaqtime_google=${state}.v.n..` } }, r => { r.resume(); yes(r.headers['set-cookie']) }).on('error', no));
  assert.equal(cookies.length, 2);
  const file = 'file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'so-')), 'o.sqlite'), first = await openDb(file); first.close(); const c = createClient({ url: file }); await c.execute('DROP TABLE logins'); await c.execute('DROP TABLE tg_codes'); c.close();
  const again = await openDb(file); assert.deepEqual(await again.all('SELECT * FROM logins'), []); again.close();
});

test('Google from the app: the browser only shows digits, the app enters with them, and leaving one place leaves both', async t => {
  const { call, me, join, sent, env, db } = await setup(t), kept = globalThis.fetch; let nonce, who = { sub: '900', email: 'a@gmail.com', name: 'Айгүл' };
  globalThis.fetch = async (u, o) => /oauth2.googleapis/.test(u) ? Response.json({ id_token: 'x.' + Buffer.from(JSON.stringify({ aud: 'cid', iss: 'https://accounts.google.com', exp: Date.now() / 1000 + 60, email_verified: true, nonce, ...who })).toString('base64url') + '.y' }) : kept(u, o);
  const trip = async (body = {}, cookie) => { const a = await call('POST', 'google/ask', body, cookie), at = new URL(a.link); nonce = at.searchParams.get('nonce'); const path = 'google/back?code=c&state=' + at.searchParams.get('state'), r = await api(new Request(SITE + '/api/' + path), env, db); assert.equal(r.headers.getSetCookie().length, 0); return { id: a.id, path, end: r.headers.get('location').split('#/code/')[1] } };
  const a = await trip(); assert.match(a.end, /^\d{6}$/); assert.match((await api(new Request(SITE + '/api/' + a.path), env, db)).headers.get('location'), /google-old$/);
  assert.equal((await call('POST', 'telegram/code', { id: a.id, code: wrong(a.end) })).status, 400);
  const app = (await call('POST', 'telegram/code', { id: a.id, code: a.end })).cookie; assert.equal((await me(app)).email, 'a@gmail.com');
  const b = await trip(), site = (await call('POST', 'telegram/code', { id: b.id, code: b.end })).cookie; assert.equal((await me(site)).id, (await me(app)).id);
  await call('POST', 'logout', {}, site); assert.equal(await me(app), null);
  const own = await join('c@mail.kz'); who = { sub: '7', email: 'z@gmail.com' }; const c = await trip({ link: true }, own); assert.equal((await call('POST', 'telegram/code', { id: c.id, code: c.end })).status, 410); assert.equal((await call('POST', 'telegram/code', { id: c.id, code: c.end, link: true }, own)).ok, true); assert.deepEqual((await call('GET', 'logins', null, own)).list, ['google']);
  who = { sub: '8', email: 'boss@gmail.com' }; assert.equal((await trip()).end, 'google-admin'); assert.equal((await call('POST', 'google/ask', { link: true })).status, 401);
});
test('a pass carries an open account into the app once, never an administrator', async t => {
  const { call, me, join, db } = await setup(t), site = await join('c@mail.kz'), { pass } = await call('POST', 'pass', {}, site);
  const app = (await call('POST', 'pass/use', { pass })).cookie; assert.equal((await me(app)).email, 'c@mail.kz'); assert.equal((await call('POST', 'pass/use', { pass })).status, 410);
  const old = await call('POST', 'pass', {}, site); await db.run('UPDATE tg_codes SET until=1'); assert.equal((await call('POST', 'pass/use', { pass: old.pass })).status, 410);
  assert.equal((await call('POST', 'telegram/code', { id: (await call('POST', 'pass', {}, site)).pass, code: '000000' })).status, 410);
  const boss = (await call('POST', 'login', { email: 'boss@gmail.com', password: 'test-pw' })).cookie; assert.equal((await call('POST', 'pass', {}, boss)).status, 403); assert.equal((await call('POST', 'pass', {})).status, 401);
});
