// Tells the administrators about payments in Telegram. The bot's token lives only on the server and is never written to the log.
import { createHmac, timingSafeEqual } from 'node:crypto';
import { fail, ok } from './live.js';
import { telegramCode } from './social.js';

export async function bot(env, name, body = {}) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${String(env.TELEGRAM_BOT_TOKEN).trim()}/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) }), d = await r.json();
    if (!d.ok) console.warn('Telegram', name, r.status);
    return d.ok ? { result: d.result } : { status: r.status };
  } catch { console.warn('Telegram', name, 'no answer'); return { status: 0 } }
}
/** The address Telegram sends pressed buttons to. It must be a public https one, so a local copy of the site works without buttons. */
export const siteOf = (env, url) => env.VERCEL_PROJECT_PRODUCTION_URL ? 'https://' + env.VERCEL_PROJECT_PRODUCTION_URL : url.protocol === 'https:' ? url.origin : '';
/** Telegram repeats this word with every message, so nobody else can press a button for the administrator. It is made from the token and so needs no setting of its own. */
const secret = env => createHmac('sha256', String(env.TELEGRAM_BOT_TOKEN).trim()).update('sabaq-time hook').digest('hex');
/** Asks Telegram to send the presses here. A bot that already serves another place is left alone. */
export async function listen(env, site) {
  if (!site) return { status: 0 };
  const url = site + '/api/telegram/hook', now = await bot(env, 'getWebhookInfo'); if (!now.result) return now;
  if (now.result.url === url) return now; if (now.result.url) return { status: 409 };
  return bot(env, 'setWebhook', { url, secret_token: secret(env), allowed_updates: ['message', 'callback_query'] });
}
/** Never throws: a payment must be saved even when Telegram is silent. With `order` the message carries a button that opens the grades. */
export async function tellAdmins(env, db, text, { order = '', site = '' } = {}) {
  if (!env.TELEGRAM_BOT_TOKEN) return;
  try {
    const chats = await db.all("SELECT t.chat FROM telegram t JOIN users u ON u.id=t.user_id WHERE t.chat<>'' AND u.role='admin'"); if (!chats.length) return;
    const keys = order && (await listen(env, site)).result ? { reply_markup: { inline_keyboard: [[{ text: '✅ Ақша түсті, ашу', callback_data: 'open:' + order }], [{ text: 'Сайттан қарау', url: site + '/#/admin' }]] } } : {};
    await Promise.all(chats.map(t => bot(env, 'sendMessage', { chat_id: t.chat, text, ...keys })));
  } catch (e) { console.warn('Telegram list', e?.message) }
}
/** What Telegram itself sends: «Start» with the secret code, or a pressed button. `open` confirms an order and answers {ok} or {error}. */
export async function telegramHook({ env, db, req, body, open }) {
  const given = Buffer.from(req.headers.get('x-telegram-bot-api-secret-token') || ''), own = Buffer.from(env.TELEGRAM_BOT_TOKEN ? secret(env) : '');
  if (!own.length || given.length !== own.length || !timingSafeEqual(given, own)) return fail('Рұқсат жоқ.', 403);
  const m = body.message, code = /^\/start (\w{32})$/.exec(m?.text || '')?.[1];
  if (code && m.chat?.type === 'private') {
    const r = await db.run("UPDATE telegram SET chat=?,code='' WHERE code=? AND user_id IN (SELECT id FROM users WHERE role='admin')", String(m.chat.id), code);
    if (r.rowsAffected) await bot(env, 'sendMessage', { chat_id: m.chat.id, text: HELLO });
    return ok({ ok: true });
  }
  const start = /^\/start in_([0-9a-f]{32})$/.exec(m?.text || '')?.[1];
  if (start && m.chat?.type === 'private') { await telegramCode({ env, db, m, start }); return ok({ ok: true }) }
  const c = body.callback_query; if (!c) return ok({ ok: true });
  const say = (text, show_alert = false) => bot(env, 'answerCallbackQuery', { callback_query_id: c.id, text, show_alert }), chat = c.message?.chat?.id;
  // The button works only for a person who is an administrator at this very moment.
  if (!chat || chat !== c.from?.id || !await db.first("SELECT 1 yes FROM telegram t JOIN users u ON u.id=t.user_id WHERE t.chat=? AND u.role='admin'", String(chat))) { await say('Бұл батырма тек әкімшіге арналған.', true); return ok({ ok: true }) }
  if (c.data === 'test') { await say('Батырма істеп тұр!', true); return ok({ ok: true }) }
  const id = /^open:([\w-]{1,50})$/.exec(c.data || '')?.[1]; if (!id) { await say('Батырма ескірген.'); return ok({ ok: true }) }
  const r = await open(id).catch(e => { console.error('Telegram button:', e?.message); return null });
  if (!r) { await say('Сервер қатесі. Қайтадан басыңыз.', true); return ok({ ok: true }) }
  const end = r.ok ? '✅ Сынып ашылды' : 'ℹ️ ' + r.error.replace(' Бетті жаңартыңыз.', '');
  await say(end, !r.ok); await bot(env, 'editMessageText', { chat_id: chat, message_id: c.message.message_id, text: `${c.message.text || ''}\n\n${end}` });
  return ok({ ok: true });
}
const HELLO = 'Дайын! Төлем туралы хабарлар осында келеді. Ақша түскенін Каспиден көрген соң, хабардың астындағы батырманы бассаңыз, сынып бірден ашылады.';
const WORDS = { 401: 'Боттың токені қате. Vercel-дегі TELEGRAM_BOT_TOKEN мәнін тексеріңіз.', 404: 'Боттың токені қате. Vercel-дегі TELEGRAM_BOT_TOKEN мәнін тексеріңіз.', 409: 'Бұл бот басқа жерде қолданылып тұр. @BotFather-ден осы сайтқа бөлек бот ашыңыз.', 403: 'Бот сізге жаза алмайды. Telegram-да ботты ашып, Start басыңыз.' };
const NO_START = 'Бот сізден хабар алған жоқ. Telegram-да ботты ашып, Start басыңыз да, қайта тексеріңіз.';
export const telegramBad = r => bad(r);
const bad = r => fail(WORDS[r.status] || 'Telegram жауап бермеді. Біраздан кейін қайталаңыз.', 502);

export async function telegramAdmin({ env, db, method, body, user, site }) {
  const ready = Boolean(env.TELEGRAM_BOT_TOKEN), mine = await db.first('SELECT chat,code FROM telegram WHERE user_id=?', user.id);
  if (method === 'GET') return ok({ ready, on: Boolean(mine?.chat) });
  if (method === 'DELETE') { await db.run('DELETE FROM telegram WHERE user_id=?', user.id); return ok({ ok: true }) }
  if (method !== 'POST') return null;
  if (!ready) return fail('Алдымен Vercel-ге TELEGRAM_BOT_TOKEN қосыңыз.', 503);
  if (body.step === 'start') {
    const me = await bot(env, 'getMe'); if (!me.result) return bad(me);
    if (site) { const h = await listen(env, site); if (!h.result) return bad(h) }
    const code = crypto.randomUUID().replaceAll('-', '');
    await db.run("INSERT INTO telegram(user_id,chat,code) VALUES(?,'',?) ON CONFLICT(user_id) DO UPDATE SET chat='',code=excluded.code", user.id, code);
    return ok({ link: `https://t.me/${me.result.username}?start=${code}` });
  }
  if (body.step === 'check') {
    if (mine?.chat) return ok({ on: true });
    if (!mine?.code) return fail('Алдымен «Қосу» батырмасын басыңыз.');
    if (site) return fail(NO_START, 404);
    // A local copy has no public address and reads the newest hundred messages itself; only the one with this administrator's own secret code counts.
    const r = await bot(env, 'getUpdates', { offset: -100, limit: 100 }); if (!r.result) return bad(r);
    const chat = r.result.find(u => u.message?.text === '/start ' + mine.code && u.message.chat?.type === 'private')?.message.chat.id;
    if (!chat) return fail(NO_START, 404);
    await db.run("UPDATE telegram SET chat=?,code='' WHERE user_id=?", String(chat), user.id);
    await bot(env, 'sendMessage', { chat_id: chat, text: HELLO });
    return ok({ on: true });
  }
  if (body.step === 'test') {
    if (!mine?.chat) return fail('Telegram әлі қосылмаған.');
    if (site) { const h = await listen(env, site); if (!h.result) return bad(h) }
    const r = await bot(env, 'sendMessage', { chat_id: mine.chat, text: site ? 'Сынақ хабар. Астындағы батырманы басып көріңіз.' : 'Сынақ хабар. Бәрі істеп тұр.', ...(site && { reply_markup: { inline_keyboard: [[{ text: 'Батырманы сынау', callback_data: 'test' }]] } }) }); return r.result ? ok({ ok: true }) : bad(r);
  }
  return fail('Сұраныс қате.');
}
