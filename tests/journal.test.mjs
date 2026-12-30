import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { api } from '../server/app.js';
import { openDb } from '../server/db.js';
import { chat, complete, aiReady } from '../server/ai.js';

const env = { ADMIN_EMAIL: 'boss@school.test', ADMIN_PASSWORD: 'test-pw', TELEGRAM_BOT_TOKEN: '1:secret' };
async function setup() {
  const db = await openDb('file:' + path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'jr-')), 'j.sqlite'));
  const call = async (method, route, body, cookie) => { const r = await api(new Request('http://localhost/api/' + route, { method, headers: cookie ? { cookie } : {}, body: body && JSON.stringify(body) }), env, db); return { status: r.status, cookie: r.headers.get('set-cookie')?.split(';')[0], ...(await r.json().catch(() => ({}))) } };
  const join = async (email, invite) => (await call('POST', 'register', { name: email[0], email, password: 'good-pass-1', invite })).cookie;
  return { db, call, join, admin: (await call('POST', 'login', { email: env.ADMIN_EMAIL, password: env.ADMIN_PASSWORD })).cookie };
}
const sse = (...list) => new Response(list.map(x => 'data: ' + JSON.stringify(x) + '\n\n').join('') + 'data: [DONE]\n\n', { headers: { 'content-type': 'text/event-stream' } });
const says = t => sse({ choices: [{ delta: { content: t }, finish_reason: 'stop' }] });
function net(t, answer) { const real = globalThis.fetch, seen = []; t.after(() => { globalThis.fetch = real }); globalThis.fetch = async (url, o) => { const x = { url: String(url), body: JSON.parse(o.body), headers: o.headers }; seen.push(x); return answer(x, seen.length) }; return seen }

test('the register: names keep their points, strangers see nothing', async () => {
  const { call, join } = await setup(), a = await join('a@x.kz'), b = await join('b@x.kz');
  assert.equal((await call('GET', 'classes')).status, 401); assert.equal((await call('POST', 'class', { name: '' }, a)).status, 400);
  const c = await call('POST', 'class', { name: '7 «Ә»', pupils: [{ name: ' Асан  Б. ' }, { name: 'Дана' }, { name: ' ' }] }, a), [x, y] = c.pupils;
  assert.deepEqual(c.pupils.map(p => p.name), ['Асан Б.', 'Дана']);
  const m = await call('POST', 'mark', { class: c.id, title: 'БЖБ 1', subject: 'Физика', max: 10, day: '2026-12-01', points: { [x.id]: 99, [y.id]: '', zz: 5 } }, a);
  let r = await call('GET', 'class?id=' + c.id, null, a); assert.deepEqual(r.marks[0].points, { [x.id]: 10 }, 'not more than the maximum; an empty place is not a zero');
  for (const [k, p, v] of [['GET', 'class?id=' + c.id], ['POST', 'class', { id: c.id, name: 'x' }], ['DELETE', 'class', { id: c.id }], ['POST', 'mark', { class: c.id, title: 'x', max: 5, day: '2026-12-01' }], ['DELETE', 'mark', { id: m.id }]]) assert.equal((await call(k, p, v, b)).status, 404, k + p);
  assert.equal((await call('GET', 'classes', null, b)).classes.length, 0);
  const again = await call('POST', 'class', { id: c.id, name: '7 Ә', pupils: [{ id: x.id, name: 'Асан Бек' }, { id: x.id, name: 'Екінші' }, { name: 'Саят' }] }, a);
  assert.equal(again.pupils[0].id, x.id); assert.equal(new Set(again.pupils.map(p => p.id)).size, 3);
  const one = await call('POST', 'mark', { class: c.id, title: 'Жарыс', max: 5, day: '2026-12-02', points: { [x.id]: 3 }, source: 'live1' }, a), two = await call('POST', 'mark', { class: c.id, title: 'Жарыс', max: 5, day: '2026-12-02', points: { [x.id]: 4 }, source: 'live1' }, a);
  assert.equal(one.id, two.id); r = await call('GET', 'class?id=' + c.id, null, a); assert.deepEqual(r.marks.map(k => k.points[x.id]), [10, 4]);
  assert.equal((await call('POST', 'mark', { class: c.id, title: 'x', max: 5, day: '2026-99-02' }, a)).status, 400);
  assert.equal((await call('DELETE', 'class', { id: c.id }, a)).status, 200); assert.equal((await call('GET', 'classes', null, a)).classes.length, 0);
});

test('an invited colleague pays once: one free month, one time', async t => {
  net(t, () => Response.json({ ok: true, result: {} }));
  const { call, join, admin, db } = await setup(), a = await join('a@x.kz'), { code } = await call('GET', 'invite', null, a), b = await join('b@x.kz', code.toLowerCase()), c = await join('c@x.kz', 'NOPE');
  assert.ok(b && c, 'a wrong code does not stop anybody'); assert.equal((await call('GET', 'invite', null, a)).code, code);
  const pay = async (who, promo) => { const { order } = await call('POST', 'plan', { grades: [5], period: 'month', promo }, who); await call('POST', 'paid', { id: order.id, payer: 'Б. Б.' }, who); return call('POST', 'orders', { id: order.id, approve: true }, admin) };
  await call('POST', 'promos', { code: 'ALMOST', percent: 99 }, admin); await pay(b, 'ALMOST');
  assert.equal((await call('GET', 'invite', null, a)).gifts, 0, 'a payment of a few tenge earns nothing');
  await pay(b); await pay(b); await pay(c);
  const now = await call('GET', 'invite', null, a); assert.deepEqual([now.came, now.paid, now.gifts], [1, 1, 1]);
  assert.equal((await call('POST', 'invite', { grade: 0 }, a)).status, 400);
  const use = await Promise.all([1, 2, 3].map(() => call('POST', 'invite', { grade: 7 }, a))); assert.equal(use.filter(x => x.status === 200).length, 1);
  const { access } = await call('GET', 'plan', null, a); assert.deepEqual(Object.keys(access), ['7']); assert.ok(access[7] < Date.now() + 32 * 86_400_000);
  assert.equal((await call('POST', 'invite', { grade: 7 }, b)).status, 409);
  const id = (await db.first("SELECT id FROM users WHERE email='a@x.kz'")).id; assert.equal((await call('DELETE', 'users', { id }, admin)).status, 200); assert.equal((await db.all('SELECT * FROM invites')).length, 0);
});

test('Telegram: only the administrator with the secret code is told, and a silent bot never stops a payment', async t => {
  let code = '', dead = false;
  const seen = net(t, ({ url }) => { if (dead) throw Error('down'); const n = url.split('/').pop(); return Response.json({ ok: true, result: n === 'getMe' ? { username: 'my_bot' } : n === 'getUpdates' ? [{ message: { text: '/start other', chat: { id: 1, type: 'private' } } }, { message: { text: '/start ' + code, chat: { id: 77, type: 'private' } } }] : {} }) });
  const { call, join, admin } = await setup(), a = await join('a@x.kz');
  assert.equal((await call('GET', 'telegram', null, a)).status, 403); assert.deepEqual((({ ready, on }) => ({ ready, on }))(await call('GET', 'telegram', null, admin)), { ready: true, on: false });
  const { link } = await call('POST', 'telegram', { step: 'start' }, admin); assert.match(link, /^https:\/\/t\.me\/my_bot\?start=\w{32}$/); assert.ok(!link.includes('secret'));
  assert.equal((await call('POST', 'telegram', { step: 'check' }, admin)).status, 404); code = link.split('=')[1]; assert.equal((await call('POST', 'telegram', { step: 'check' }, admin)).on, true);
  const send = async () => { const { order } = await call('POST', 'plan', { grades: [5, 6], period: 'year' }, a); return { order, r: await call('POST', 'paid', { id: order.id, payer: 'Айгүл С.' }, a) } };
  const { order } = await send(), last = seen.at(-1); assert.equal(last.body.chat_id, '77'); assert.ok(last.body.text.includes(order.code) && last.body.text.includes('Айгүл С.') && last.body.text.includes('5, 6'));
  dead = true; assert.equal((await send()).r.status, 200);
  await call('DELETE', 'telegram', null, admin); assert.equal((await call('GET', 'telegram', null, admin)).on, false);
});

test('Groq and OpenRouter answer when the one before them cannot', async t => {
  const ask = e => chat(e, [{ role: 'user', text: 'Сәлем' }], ''), host = x => new URL(x.url).host;
  assert.ok(aiReady({ OPENROUTE_API_KEY: 'k' }) && aiReady({ GROQ_API_KEY: 'k' }) && !aiReady({}));
  let seen = net(t, x => host(x) === 'openrouter.ai' ? says('жауап') : Response.json({ error: { message: 'x' } }, { status: 401 }));
  assert.equal((await ask({ GEMINI_API_KEY: 'g', GROQ_API_KEY: 'q', OPENROUTE_API_KEY: 'r' })).text, 'жауап');
  assert.deepEqual(seen.map(host), ['generativelanguage.googleapis.com', 'api.groq.com', 'openrouter.ai'], 'a wrong key is tried once'); assert.equal(seen[2].headers.Authorization, 'Bearer r');
  seen = net(t, () => says('бар')); const a = await complete({ GROQ_API_KEY: 'q' }, 'x'.repeat(4000), false, Date.now() + 9000, null, { quick: true });
  assert.deepEqual([a.text, a.provider], ['бар', 'Groq']); assert.equal(seen[0].body.max_completion_tokens, 5600, 'question and answer fit the free plan together');
  seen = net(t, () => says('бар')); assert.equal((await complete({ GROQ_API_KEY: 'q', OPENROUTER_API_KEY: 'r' }, 'x'.repeat(14_000), true, Date.now() + 9000)).provider, 'OpenRouter', 'a long question goes past Groq');
  await assert.rejects(complete({ GROQ_API_KEY: 'q' }, 'x'.repeat(20_000), true, Date.now() + 9000), e => e.status === 413);
  await assert.rejects(complete({ GROQ_API_KEY: 'q' }, 'x', false, Date.now() + 9000, [{}]), e => /Gemini/.test(e.message));
  net(t, () => sse({ choices: [{ delta: { content: 'жарты' } }] }, { error: { code: 502 }, choices: [{ delta: { content: '' }, finish_reason: 'error' }] })); await assert.rejects(ask({ OPENROUTE_API_KEY: 'r' }), e => e.status === 503, 'half an answer is not an answer');
  net(t, () => Response.json({ error: { code: 402 } }, { status: 402 })); await assert.rejects(ask({ OPENROUTE_API_KEY: 'r' }), e => e.status === 429 && !/OpenAI/.test(e.message));
});

test('Telegram: one press under the message opens the grades, once, and only for the administrator', async t => {
  let hook = '', word = '';
  const seen = net(t, ({ url, body }) => { const n = url.split('/').pop(); if (n === 'setWebhook') { hook = body.url; word = body.secret_token } return Response.json({ ok: true, result: n === 'getMe' ? { username: 'my_bot' } : n === 'getWebhookInfo' ? { url: hook } : {} }) });
  const { db, join, admin } = await setup(), a = await join('a@x.kz');
  const call = async (method, route, body, cookie, word = '') => { const r = await api(new Request('https://site.test/api/' + route, { method, headers: { ...(cookie && { cookie }), 'x-telegram-bot-api-secret-token': word }, body: body && JSON.stringify(body) }), env, db); return { status: r.status, ...(await r.json()) } };
  const press = (data, id = 77, w = word) => call('POST', 'telegram/hook', { callback_query: { id: '1', data, from: { id }, message: { message_id: 5, text: 'Төлем', chat: { id, type: 'private' } } } }, '', w), open = async () => Object.keys((await call('GET', 'plan', null, a)).access);
  const { link } = await call('POST', 'telegram', { step: 'start' }, admin); assert.equal(hook, 'https://site.test/api/telegram/hook'); assert.ok(word.length > 40 && !word.includes('secret'));
  assert.equal((await call('POST', 'telegram', { step: 'check' }, admin)).status, 404);
  const start = { message: { text: '/start ' + link.split('=')[1], chat: { id: 77, type: 'private' } } }; assert.equal((await call('POST', 'telegram/hook', start, '', 'wrong')).status, 403); assert.equal((await call('POST', 'telegram/hook', start, '')).status, 403);
  await call('POST', 'telegram/hook', start, '', word); assert.equal((await call('POST', 'telegram', { step: 'check' }, admin)).on, true);
  await call('POST', 'telegram', { step: 'test' }, admin); assert.equal(seen.at(-1).body.reply_markup.inline_keyboard[0][0].callback_data, 'test'); await press('test'); assert.match(seen.at(-1).url, /answerCallbackQuery$/);
  const { order } = await call('POST', 'plan', { grades: [5, 6], period: 'month' }, a); assert.equal((await press('open:' + order.id)).status, 200); assert.deepEqual(await open(), [], 'an order nobody has paid for stays shut');
  await call('POST', 'paid', { id: order.id, payer: 'Айгүл С.' }, a); const data = seen.at(-1).body.reply_markup.inline_keyboard[0][0].callback_data; assert.equal(data, 'open:' + order.id); assert.ok(data.length <= 64);
  assert.equal((await press(data, 77, 'x'.repeat(64))).status, 403); await press(data, 78); assert.deepEqual(await open(), []);
  await Promise.all([press(data), press(data)]); await press(data); const { access } = await call('GET', 'plan', null, a); assert.deepEqual(Object.keys(access), ['5', '6']); assert.ok(access[5] < Date.now() + 32 * 86_400_000);
  assert.ok(seen.some(x => /editMessageText$/.test(x.url) && x.body.text.includes('✅') && !x.body.reply_markup));
  // A bot that serves another place keeps it; the message still comes, only without a button.
  hook = 'https://other.test/x'; assert.equal((await call('POST', 'telegram', { step: 'test' }, admin)).status, 502); const next = await call('POST', 'plan', { grades: [7], period: 'month' }, a); await call('POST', 'paid', { id: next.order.id, payer: 'Б. Б.' }, a);
  assert.equal(hook, 'https://other.test/x'); assert.match(seen.at(-1).url, /sendMessage$/); assert.ok(!seen.at(-1).body.reply_markup);
});
