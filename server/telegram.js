// Tells the administrators about payments in Telegram. The bot's token lives only on the server and is never written to the log.
import { fail, ok } from './live.js';

async function bot(env, name, body = {}) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${String(env.TELEGRAM_BOT_TOKEN).trim()}/${name}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(5000) }), d = await r.json();
    if (!d.ok) console.warn('Telegram', name, r.status);
    return d.ok ? { result: d.result } : { status: r.status };
  } catch { console.warn('Telegram', name, 'no answer'); return { status: 0 } }
}
/** Never throws: a payment must be saved even when Telegram is silent. */
export async function tellAdmins(env, db, text) {
  if (!env.TELEGRAM_BOT_TOKEN) return;
  try { await Promise.all((await db.all("SELECT t.chat FROM telegram t JOIN users u ON u.id=t.user_id WHERE t.chat<>'' AND u.role='admin'")).map(t => bot(env, 'sendMessage', { chat_id: t.chat, text }))) } catch (e) { console.warn('Telegram list', e?.message) }
}
const WORDS = { 401: 'Боттың токені қате. Vercel-дегі TELEGRAM_BOT_TOKEN мәнін тексеріңіз.', 404: 'Боттың токені қате. Vercel-дегі TELEGRAM_BOT_TOKEN мәнін тексеріңіз.', 409: 'Бұл бот басқа жерде қолданылып тұр. @BotFather-ден осы сайтқа бөлек бот ашыңыз.', 403: 'Бот сізге жаза алмайды. Telegram-да ботты ашып, Start басыңыз.' };
const bad = r => fail(WORDS[r.status] || 'Telegram жауап бермеді. Біраздан кейін қайталаңыз.', 502);

export async function telegramAdmin({ env, db, method, body, user }) {
  const ready = Boolean(env.TELEGRAM_BOT_TOKEN), mine = await db.first('SELECT chat,code FROM telegram WHERE user_id=?', user.id);
  if (method === 'GET') return ok({ ready, on: Boolean(mine?.chat) });
  if (method === 'DELETE') { await db.run('DELETE FROM telegram WHERE user_id=?', user.id); return ok({ ok: true }) }
  if (method !== 'POST') return null;
  if (!ready) return fail('Алдымен Vercel-ге TELEGRAM_BOT_TOKEN қосыңыз.', 503);
  if (body.step === 'start') {
    const me = await bot(env, 'getMe'); if (!me.result) return bad(me);
    const code = crypto.randomUUID().replaceAll('-', '');
    await db.run("INSERT INTO telegram(user_id,chat,code) VALUES(?,'',?) ON CONFLICT(user_id) DO UPDATE SET chat='',code=excluded.code", user.id, code);
    return ok({ link: `https://t.me/${me.result.username}?start=${code}` });
  }
  if (body.step === 'check') {
    if (!mine?.code) return fail('Алдымен «Қосу» батырмасын басыңыз.');
    // The newest hundred messages; only the one with this administrator's own secret code counts.
    const r = await bot(env, 'getUpdates', { offset: -100, limit: 100 }); if (!r.result) return bad(r);
    const chat = r.result.find(u => u.message?.text === '/start ' + mine.code && u.message.chat?.type === 'private')?.message.chat.id;
    if (!chat) return fail('Бот сізден хабар алған жоқ. Telegram-да ботты ашып, Start басыңыз да, қайта тексеріңіз.', 404);
    await db.run("UPDATE telegram SET chat=?,code='' WHERE user_id=?", String(chat), user.id);
    await bot(env, 'sendMessage', { chat_id: chat, text: 'Дайын! Төлем туралы хабарлар осында келеді.' });
    return ok({ on: true });
  }
  if (body.step === 'test') {
    if (!mine?.chat) return fail('Telegram әлі қосылмаған.');
    const r = await bot(env, 'sendMessage', { chat_id: mine.chat, text: 'Сынақ хабар. Бәрі істеп тұр.' }); return r.result ? ok({ ok: true }) : bad(r);
  }
  return fail('Сұраныс қате.');
}
