// Signing in with Google or Telegram. An account is recognised by the number the service gives to a person, never by a name.
// Administrators sign in with their password only, so a stolen phone or mailbox does not open the whole site.
import { createHash, randomBytes } from 'node:crypto';
import { LIFE, TRIES, same, sixDigits } from './forgot.js';
import { cameFrom } from './invite.js';
import { cut } from './live.js';
import { bot, listen, telegramBad } from './telegram.js';

const HOUR = 3_600_000, STATE = 'sabaqtime_google';
/** Telegram gives no address, so these accounts carry one that can never receive a letter. */
export const NO_MAIL = '@telegram.invalid';
export const googleReady = env => Boolean(env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET);
const sha = s => createHash('sha256').update(s).digest(), word = () => randomBytes(24).toString('base64url');
const ADMIN = 'Әкімші сайтқа тек құпиясөзбен кіреді.', BUSY = 'Тым көп әрекет жасалды. Бір сағаттан кейін қайталаңыз.';

/** The statements that open a new teacher's account. The password can never match, so only the service lets the person in. */
const opening = ({ id, provider, uid, name, email, now, invite }) => [
  ["INSERT INTO users(id,email,name,password,role,created) VALUES(?,?,?,?,'teacher',?)", id, email, name, crypto.randomUUID() + ':-', now],
  ["INSERT INTO profiles(user_id,school,subject,photo) VALUES(?,'','','')", id],
  ['INSERT INTO logins(provider,uid,user_id) VALUES(?,?,?)', provider, uid, id],
  ...(invite ? [cameFrom(invite, id, now)] : []),
];
const owner = (db, provider, uid) => db.first('SELECT u.id,u.role,(SELECT why FROM blocks b WHERE b.user_id=u.id) why FROM logins l JOIN users u ON u.id=l.user_id WHERE l.provider=? AND l.uid=?', provider, uid);
const blocked = why => `Аккаунтыңыз бұғатталған.${why ? ` Себебі: ${why}` : ''} Сұрақ болса, әкімшіге хабарласыңыз.`;
/** Lets the owner of an account in, unless they are an administrator or blocked. */
const byId = (db, id) => db.first('SELECT u.id,u.role,(SELECT why FROM blocks b WHERE b.user_id=u.id) why FROM users u WHERE u.id=?', id);
/** Joins a service to the account that is open now. Returns '' or what went wrong: 'taken' or 'admin'. */
async function join(db, provider, uid, user) {
  if (user.role === 'admin') return 'admin';
  const own = await owner(db, provider, uid); if (own) return own.id === user.id ? '' : 'taken';
  await db.run('INSERT INTO logins(provider,uid,user_id) SELECT ?,?,? WHERE NOT EXISTS(SELECT 1 FROM logins WHERE provider=? AND user_id=?) ON CONFLICT DO NOTHING', provider, uid, user.id, provider, user.id);
  return (await owner(db, provider, uid))?.id === user.id ? '' : 'taken';
}

/** Answers with a Response or null. */
/** The language of the person who asked for a code, kept as a number in the column `ru`. */
const TONGUE = { ru: 1, en: 2 };
export async function social({ env, db, req, url, method, path, body, user, ip, site, lang, allow, enter, json, err, adminEmail }) {
  if (path === '/api/logins' && user) {
    const has = async () => { const [mine, u] = [await db.all('SELECT provider FROM logins WHERE user_id=?', user.id), await db.first('SELECT password FROM users WHERE id=?', user.id)]; return { list: mine.map(x => x.provider), password: !u.password.endsWith(':-') } };
    if (method === 'GET') return json(await has());
    if (method === 'DELETE') {
      const now = await has(); if (!now.password && now.list.length < 2) return err('Бұл – аккаунтқа кіретін жалғыз жолыңыз, сондықтан өшірілмейді.');
      await db.run('DELETE FROM logins WHERE user_id=? AND provider=?', user.id, cut(body.provider, 20)); return json(await has());
    }
  }
  // The app is a browser of its own. A word that lives two minutes carries an open account from the site into it.
  if (method === 'POST' && path === '/api/pass') {
    if (!user) return err('Алдымен аккаунтқа кіріңіз.', 401); if (user.role === 'admin') return err(ADMIN, 403);
    if (!await allow('pass:' + user.id, 60, HOUR)) return err(BUSY, 429);
    const pass = word(), now = Date.now();
    await db.batch([['DELETE FROM tg_codes WHERE until<?', now], ["INSERT INTO tg_codes(id,start,uid,name,code,tries,ru,until) VALUES(?,?,?,'','',0,0,?)", sha(pass).toString('hex'), 'pass_' + word(), '=' + user.id, now + 120_000]]);
    return json({ pass });
  }
  if (method === 'POST' && path === '/api/pass/use') {
    if (!await allow('pass-use:' + ip, 300, HOUR)) return err(BUSY, 429);
    const now = Date.now(), r = await db.first("DELETE FROM tg_codes WHERE id=? AND until>? AND substr(start,1,5)='pass_' RETURNING uid", sha(cut(body.pass, 60)).toString('hex'), now), who = r && await byId(db, r.uid.slice(1));
    return !who ? err('Уақыт өтіп кетті. Батырманы қайта басыңыз.', 410) : who.role === 'admin' ? err(ADMIN, 403) : who.why !== null ? err(blocked(who.why), 403) : enter(who.id, now);
  }
  // Google does not work inside the app, so the app opens the phone's browser and then asks for the six digits shown there.
  if (method === 'POST' && path === '/api/google/ask') {
    if (!googleReady(env)) return err('Google арқылы кіру әлі қосылмаған.', 503);
    if (user?.role === 'admin') return err(ADMIN, 403); if (body.link && !user) return err('Алдымен аккаунтқа кіріңіз.', 401);
    if (!await allow('google:' + ip, 200, HOUR)) return err(BUSY, 429);
    const id = word(), state = 'app_' + word(), verifier = word() + word(), nonce = word(), now = Date.now(), invite = /^[\w-]{1,40}$/.test(body.invite || '') ? body.invite : '';
    await db.batch([['DELETE FROM tg_codes WHERE until<?', now], ["INSERT INTO tg_codes(id,start,uid,name,code,tries,ru,until) VALUES(?,?,'',?,'',0,?,?)", sha(id).toString('hex'), state, [verifier, nonce, body.link ? 1 : '', invite].join('.'), TONGUE[lang] || 0, now + LIFE]]);
    return json({ id, link: ask(env, site || url.origin, state, verifier, nonce) });
  }
  if (path.startsWith('/api/google/') && method === 'GET') return google({ env, db, req, url, path, user, ip, site, allow, enter, adminEmail });
  if (method === 'POST' && path === '/api/telegram/start') {
    if (!env.TELEGRAM_BOT_TOKEN || !site) return err('Telegram арқылы кіру әлі қосылмаған.', 503);
    if (user?.role === 'admin') return err(ADMIN, 403);
    if (!await allow('tg-start:' + ip, 120, HOUR)) return err(BUSY, 429);
    const [me, hook] = await Promise.all([bot(env, 'getMe'), listen(env, site)]); if (!me.result || !hook.result) return json(telegramBad(me.result ? hook : me).body, 502);
    // The browser keeps one word and the link carries another: whoever sees the link cannot finish the sign-in.
    const id = word(), start = randomBytes(16).toString('hex'), now = Date.now();
    await db.batch([['DELETE FROM tg_codes WHERE until<?', now], ["INSERT INTO tg_codes(id,start,uid,name,code,tries,ru,until) VALUES(?,?,'','','',0,?,?)", sha(id).toString('hex'), start, TONGUE[lang] || 0, now + LIFE]]);
    return json({ id, link: `https://t.me/${me.result.username}?start=in_${start}` });
  }
  if (method === 'POST' && path === '/api/telegram/code') {
    const code = String(body.code || '').replace(/\D/g, ''), id = sha(cut(body.id, 60)).toString('hex'), now = Date.now();
    if (code.length !== 6) return err('6 санды толық жазыңыз.');
    if (!await allow('tg-try:' + ip, 300, HOUR)) return err(BUSY, 429);
    const r = await db.first("UPDATE tg_codes SET tries=tries+1 WHERE id=? AND until>? AND tries<? AND code<>'' RETURNING uid,name,code,tries", id, now, TRIES);
    if (!r) return err('Код жарамсыз. Батырманы басып, жаңа код алыңыз.', 410);
    if (!same(r.code, sha(id + code).toString('hex'))) return err(r.tries < TRIES ? `Код қате. Тағы ${TRIES - r.tries} рет теріп көруге болады.` : 'Код қате. Жаңа код сұраңыз.');
    const done = ['DELETE FROM tg_codes WHERE id=?', id], fromGoogle = r.uid.startsWith('g:');
    // Google has already found or opened this account; the digits only bring the person back into the app.
    if (r.uid.startsWith('=')) { const who = await byId(db, r.uid.slice(1)); return !who || body.link ? err('Код жарамсыз. Батырманы басып, жаңа код алыңыз.', 410) : who.role === 'admin' ? err(ADMIN, 403) : who.why !== null ? err(blocked(who.why), 403) : enter(who.id, now, done) }
    if (fromGoogle && !body.link) return err('Код жарамсыз. Батырманы басып, жаңа код алыңыз.', 410);
    if (body.link) {
      if (!user) return err('Алдымен аккаунтқа кіріңіз.', 401);
      const wrong = await join(db, fromGoogle ? 'google' : 'telegram', fromGoogle ? r.uid.slice(2) : r.uid, user); await db.run(...done);
      return wrong ? err(wrong === 'admin' ? ADMIN : 'Бұл Telegram не Google басқа аккаунтқа қосылған.', 409) : json({ ok: true });
    }
    const known = await owner(db, 'telegram', r.uid);
    if (known) return known.role === 'admin' ? err(ADMIN, 403) : known.why !== null ? err(blocked(known.why), 403) : enter(known.id, now, done);
    // A teacher who already has an account must not get a second, empty one by accident.
    if (body.create !== true) return json({ fresh: true, name: r.name });
    if (!await allow('register:' + ip, 40, HOUR)) return err('Бұл желіден тым көп аккаунт ашылды. Бір сағаттан кейін қайталаңыз.', 429);
    const uid = r.uid, fresh = crypto.randomUUID();
    try { return await enter(fresh, now, done, ...opening({ id: fresh, provider: 'telegram', uid, name: r.name || 'Мұғалім', email: `tg${uid}${NO_MAIL}`, now, invite: body.invite })) }
    // Two presses at once: the account is already there.
    catch (e) { if (!/UNIQUE|constraint/i.test(e?.message || '')) throw e; const o = await owner(db, 'telegram', uid); return o && o.role !== 'admin' && o.why === null ? enter(o.id, now) : err('Аккаунт ашылмады. Қайталап көріңіз.', 409) }
  }
  return null;
}
/** «Start» with a sign-in word: the person gets the six digits to type on the site. Knowing the link alone opens nothing. */
export async function telegramCode({ env, db, m, start }) {
  const from = m.from, code = sixDigits(); if (!from?.id || from.is_bot || from.id !== m.chat.id) return;
  const row = await db.first('SELECT id,ru FROM tg_codes WHERE start=? AND until>?', start, Date.now());
  const r = row && await db.run("UPDATE tg_codes SET uid=?,name=?,code=? WHERE id=? AND (uid='' OR uid=?)", String(from.id), cut([from.first_name, from.last_name].filter(Boolean).join(' '), 100), sha(row.id + code).toString('hex'), row.id, String(from.id));
  const text = !r?.rowsAffected ? 'Сілтеме ескірген. Сайтта «Telegram арқылы кіру» батырмасын қайта басыңыз.\n\nСсылка устарела. Нажмите на сайте «Войти через Telegram» ещё раз.'
    : row.ru === 2 ? `Your Sabaq-time sign-in code: <code>${code}</code>\n\nType it on the site. The code works for 15 minutes.\n⚠️ Do not tell the code to anyone. If someone else sent you the link, ignore this message.`
    : row.ru ? `Код для входа на Sabaq-time: <code>${code}</code>\n\nВведите его на сайте. Код действует 15 минут.\n⚠️ Никому не сообщайте код. Если ссылку вам прислал другой человек, не обращайте внимания на это сообщение.`
    : `Sabaq-time сайтына кіру коды: <code>${code}</code>\n\nОны сайтқа теріңіз. Код 15 минут жарамды.\n⚠️ Кодты ешкімге айтпаңыз. Сілтемені сізге басқа адам жіберсе, бұл хабарды елемеңіз.`;
  await bot(env, 'sendMessage', { chat_id: m.chat.id, text, parse_mode: 'HTML' });
}

const cookie = (value, age) => `${STATE}=${value}; Path=/api/google; HttpOnly; Secure; SameSite=Lax; Max-Age=${age}`;
function to(place, ...cookies) { const h = new Headers({ Location: place, 'Cache-Control': 'no-store' }); for (const c of cookies) h.append('Set-Cookie', c); return new Response(null, { status: 302, headers: h }) }
const ask = (env, origin, state, verifier, nonce) => 'https://accounts.google.com/o/oauth2/v2/auth?' + new URLSearchParams({ client_id: env.GOOGLE_CLIENT_ID.trim(), redirect_uri: origin + '/api/google/back', response_type: 'code', scope: 'openid email profile', state, nonce, code_challenge: sha(verifier).toString('base64url'), code_challenge_method: 'S256', prompt: 'select_account' });
// The installed app takes the plain address of the site, so a trip to Google ends at this one and stays in the browser that began it.
const HOME = '/index.html#/';
async function google({ env, db, req, url, path, user, ip, site, allow, enter, adminEmail }) {
  const link = url.searchParams.get('link') === '1', q = k => url.searchParams.get(k) || '';
  if (path === '/api/google/start') {
    const no = code => to(`${HOME}${link ? 'profile' : 'login'}/google-${code}`);
    if (!googleReady(env)) return no('off');
    // Google knows one address of the site, and the cookie must belong to the same one.
    if (site && url.origin !== site) return to(site + path + url.search);
    if (link && !user) return to(HOME + 'login'); if (link && user.role === 'admin') return no('admin');
    if (!await allow('google:' + ip, 200, HOUR)) return no('busy');
    const state = word(), verifier = word() + word(), nonce = word(), invite = /^[\w-]{1,40}$/.test(q('invite')) ? q('invite') : '';
    return to(ask(env, url.origin, state, verifier, nonce), cookie([state, verifier, nonce, link ? user.id : '', invite].join('.'), 600));
  }
  if (path !== '/api/google/back') return null;
  if (q('state').startsWith('app_')) return fromApp({ env, db, url, q, ip, allow, adminEmail });
  const kept = (req.headers.get('cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(STATE + '='))?.slice(STATE.length + 1) || '', [state, verifier, nonce, linking, invite] = kept.split('.'), gone = cookie('', 0);
  const no = code => to(`${HOME}${linking ? 'profile' : 'login'}/google-${code}`, gone);
  if (!googleReady(env)) return no('off');
  if (!state || !nonce || !same(state, q('state'))) return no('old');
  if (q('error') || !q('code')) return no('no');
  const who = await person({ env, code: q('code'), verifier, nonce, back: url.origin + '/api/google/back' });
  if (!who) return no('fail');
  if (linking) { if (user?.id !== linking) return no('old'); return no(await join(db, 'google', who.sub, user) || 'ok') }
  const now = Date.now(), done = async (id, ...more) => to(HOME + 'login', gone, ...(await enter(id, now, ...more)).headers.getSetCookie());
  const r = await account({ db, who, invite, ip, allow, adminEmail, now }); if (r.no) return no(r.no);
  try { return await done(r.id, ...r.list) } catch (e) { if (!/UNIQUE|constraint/i.test(e?.message || '')) throw e; return no('fail') }
}
/** The account of a person from Google: the one they have, or the statements that open a new one. */
async function account({ db, who, invite, ip, allow, adminEmail, now }) {
  const known = await owner(db, 'google', who.sub);
  if (known) return known.role === 'admin' ? { no: 'admin' } : known.why !== null ? { no: 'block' } : { id: known.id, list: [] };
  if (!who.email) return { no: 'mail' };
  if (who.email === adminEmail) return { no: 'admin' };
  const old = await db.first('SELECT u.id,u.role,(SELECT why FROM blocks b WHERE b.user_id=u.id) why FROM users u WHERE u.email=?', who.email);
  if (old) {
    if (old.role === 'admin') return { no: 'admin' }; if (old.why !== null) return { no: 'block' };
    // Only for its own mailboxes does Google know who owns the address today.
    if (!who.sure || await db.first("SELECT 1 y FROM logins WHERE provider='google' AND user_id=?", old.id)) return { no: 'exists' };
    return { id: old.id, list: [["INSERT INTO logins(provider,uid,user_id) VALUES('google',?,?) ON CONFLICT DO NOTHING", who.sub, old.id]] };
  }
  if (!await allow('register:' + ip, 40, HOUR)) return { no: 'busy' };
  const id = crypto.randomUUID();
  return { id, list: opening({ id, provider: 'google', uid: who.sub, name: who.name || who.email.split('@')[0], email: who.email, now, invite }) };
}
/** The way back of a trip that began in the app: the browser is not signed in, it only shows the digits to type there. */
async function fromApp({ env, db, url, q, ip, allow, adminEmail }) {
  const now = Date.now(), row = googleReady(env) && await db.first("UPDATE tg_codes SET uid='-' WHERE start=? AND until>? AND uid='' RETURNING id,name,ru", q('state'), now);
  const end = x => to(`/index.html${row?.ru ? '?lang=' + (row.ru === 2 ? 'en' : 'ru') : ''}#/code/${x}`); if (!row) return end('google-old');
  if (q('error') || !q('code')) return end('google-no');
  const [verifier, nonce, linking, invite] = row.name.split('.'), who = await person({ env, code: q('code'), verifier, nonce, back: url.origin + '/api/google/back' }); if (!who) return end('google-fail');
  const code = sixDigits(), show = uid => ['UPDATE tg_codes SET uid=?,code=? WHERE id=?', uid, sha(row.id + code).toString('hex'), row.id];
  if (linking) { await db.batch([show('g:' + who.sub)]); return end(code) }
  const r = await account({ db, who, invite, ip, allow, adminEmail, now }); if (r.no) return end('google-' + r.no);
  try { await db.batch([...r.list, show('=' + r.id)]); return end(code) } catch (e) { if (!/UNIQUE|constraint/i.test(e?.message || '')) throw e; return end('google-fail') }
}
/** Changes the one-time code for the person's card. The card comes straight from Google over TLS, so its signature need not be checked again. */
async function person({ env, code, verifier, nonce, back }) {
  try {
    const r = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: env.GOOGLE_CLIENT_ID.trim(), client_secret: env.GOOGLE_CLIENT_SECRET.trim(), redirect_uri: back, grant_type: 'authorization_code', code_verifier: verifier }), signal: AbortSignal.timeout(8000) }), d = await r.json();
    if (!r.ok) { console.warn('Google', r.status, String(d.error || '').slice(0, 60)); return null }
    const c = JSON.parse(Buffer.from(String(d.id_token).split('.')[1], 'base64url').toString());
    if (c.aud !== env.GOOGLE_CLIENT_ID.trim() || !['https://accounts.google.com', 'accounts.google.com'].includes(c.iss) || !(c.exp * 1000 > Date.now()) || c.nonce !== nonce || !c.sub) { console.warn('Google card refused'); return null }
    const email = c.email_verified === true ? cut(c.email, 150).toLowerCase() : '';
    return { sub: String(c.sub), name: cut(c.name, 100), email, sure: email.endsWith('@gmail.com') || Boolean(email && c.hd) };
  } catch (e) { console.warn('Google', e?.name); return null }
}
