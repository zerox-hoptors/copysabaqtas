import { aiReady, chat, listen, writeQuest, AIError } from './ai.js';
import { readBookExam, writeBookExam } from './bookexam.js';
import { analyse, checkWork, readAnalysis, readBook, readCheck, writeBook } from './check.js';
import { quota } from './quota.js';
import { speech } from './speech.js';
import { livePupil, liveTeacher } from './live.js';
import { questPupil, questTeacher } from './quest.js';
import { homeworkPupil, homeworkTeacher, moreJob } from './homework.js';
import { cleanTable } from '../shared/table.js';
import { joinSubjects } from '../shared/subjects.js';
import { decide, openGrades, payAdmin, payTeacher } from './pay.js';
import { counted, desk, letters, settings, visited } from './desk.js';
import { rate } from './rate.js';
import { source, unasked } from './source.js';
import { journal } from './journal.js';
import { cameFrom, invites } from './invite.js';
import { backup } from './backup.js';
import { checkMail } from './join.js';
import { forgot } from './forgot.js';
import { mailReady, send } from './mail.js';
import { siteOf, telegramAdmin, telegramHook } from './telegram.js';
import { NO_MAIL, googleReady, social } from './social.js';
import { extraOpen, extraUser } from './extra.js';
import { russian } from './ru.js';
import { lessonsOpen, lessonsTeacher, remote } from './lessons.js';

const COOKIE = 'sabaqtime_session', WEEK = 604_800_000;
const enc = new TextEncoder();
const hex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');
const digest = async s => hex(await crypto.subtle.digest('SHA-256', enc.encode(s)));
export async function hashPassword(value, salt = crypto.randomUUID()) {
  const key = await crypto.subtle.importKey('raw', enc.encode(value), 'PBKDF2', false, ['deriveBits']);
  return salt + ':' + hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 100_000, hash: 'SHA-256' }, key, 256));
}
function equal(a, b) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const json = (v, status = 200, headers = {}) => new Response(JSON.stringify(v), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', ...headers } });
const err = (error, status = 400) => json({ error }, status);
const LINES = 'application/x-ndjson';
/** Sends the words while they are being written: one JSON object a line, the last one carries the finished answer. */
function flowing(answer) {
  let on = true;
  return new Response(new ReadableStream({
    async start(c) {
      const send = x => { if (on) c.enqueue(enc.encode(JSON.stringify(x) + '\n')) };
      send({ on: 1 });
      const r = await listen(send, answer).catch(e => { console.error('API error:', e?.stack || e); return err('Сервер қатесі. Қайталап көріңіз.', 500) });
      send({ status: r.status, data: await r.json() }); if (on) c.close();
    },
    cancel() { on = false },
  }), { headers: { 'Content-Type': LINES + '; charset=utf-8', 'Cache-Control': 'no-store, no-transform', 'X-Accel-Buffering': 'no', 'X-Content-Type-Options': 'nosniff' } });
}
const cut = (v, n) => String(v ?? '').trim().slice(0, n);
const isEmail = s => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);
const PHOTO = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/;

export async function api(req, env, db) {
  const url = new URL(req.url), path = url.pathname, method = req.method, q = k => url.searchParams.get(k) || '';
  const tongue = req.headers.get('x-lang') === 'ru' ? 'ru' : 'kk', at = (m, p) => method === m && path === '/api/' + p;
  // Agents read the ready lessons without an account or the database.
  if (path === '/api/mcp') return (await import('./mcp.js')).mcp(req);
  const origin = req.headers.get('origin');
  if (method !== 'GET' && origin && (!URL.canParse(origin) || new URL(origin).host !== url.host)) return err('Сұраныс басқа сайттан келді.', 403);

  const adminEmail = cut(env.ADMIN_EMAIL, 150).toLowerCase(), adminPassword = env.ADMIN_PASSWORD || '';
  if (at('GET', 'status')) return json({ db: Boolean(db), ai: aiReady(env), mail: mailReady(env), google: googleReady(env), telegram: Boolean(env.TELEGRAM_BOT_TOKEN && siteOf(env, url)), admin: Boolean(adminEmail && adminPassword), ...(db ? await settings(db) : {}) });
  if (!db) return err('Дерекқор қосылмаған: TURSO_DATABASE_URL мен TURSO_AUTH_TOKEN мәндерін тексеріңіз.', 503);

  let body = {};
  if (method !== 'GET') {
    const raw = await req.text();
    if (raw.length > 4_000_000) return err('Файл тым үлкен.', 413);
    try { body = JSON.parse(raw || '{}') } catch { return err('Сұраныс пішімі қате.') }
    if (!body || typeof body !== 'object') return err('Сұраныс пішімі қате.');
  }
  if (at('POST', 'telegram/hook')) { const r = await telegramHook({ env, db, req, body, open: id => decide(db, id, true) }); return json(r.body, r.status) }
  const ip = req.headers.get('x-real-ip') || (req.headers.get('x-forwarded-for') || 'local').split(',')[0].trim();
  // Counts and checks in one statement, so parallel requests cannot slip past the limit.
  const allow = async (key, max, ms) => {
    const now = Date.now();
    const row = await db.first('INSERT INTO attempts(key,count,until) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN until<=? THEN 1 ELSE count+1 END, until=CASE WHEN until<=? THEN excluded.until ELSE until END RETURNING count', await digest(key), now + ms, now, now);
    return row.count <= max;
  };
  if (at('POST', 'seen')) { const r = await counted({ db, req, body, allow, ip }); return json(r.body, r.status) }
  const token = (req.headers.get('cookie') || '').split(';').map(x => x.trim()).find(x => x.startsWith(COOKIE + '='))?.slice(COOKIE.length + 1);
  const user = token ? await db.first("SELECT u.id,u.email,u.name,u.role,COALESCE(p.school,'') school,COALESCE(p.subject,'') subject,COALESCE(p.photo,'') photo FROM sessions s JOIN users u ON u.id=s.user_id LEFT JOIN profiles p ON p.user_id=u.id WHERE s.token=? AND s.expires>? AND NOT EXISTS(SELECT 1 FROM blocks b WHERE b.user_id=u.id)", await digest(token), Date.now()) : null;

  // ---- open to everyone ----
  if (at('GET', 'me')) { if (!user) return json({ user }); const [ask] = await Promise.all([unasked(db, user), visited(db, user.id)]); return json({ user: ask ? { ...user, ask } : user }) }
  if (at('POST', 'logout')) {
    // The site and the app are one account: leaving it in one place leaves it everywhere.
    if (user) await db.run('DELETE FROM sessions WHERE user_id=?', user.id); else if (token) await db.run('DELETE FROM sessions WHERE token=?', await digest(token));
    return json({ ok: true }, 200, { 'Set-Cookie': `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=0` });
  }
  const enter = async (id, now, ...more) => {
    const session = crypto.randomUUID() + crypto.randomUUID();
    await db.batch([...more, ['DELETE FROM sessions WHERE expires<?', now], ['INSERT INTO sessions(token,user_id,expires) VALUES(?,?,?)', await digest(session), id, now + WEEK]]);
    return json({ ok: true }, 200, { 'Set-Cookie': `${COOKIE}=${session}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${WEEK / 1000}` });
  };
  // Anybody may open an account; it is always a plain teacher's one.
  if (at('POST', 'register')) {
    const name = cut(body.name, 100), email = cut(body.email, 150).toLowerCase(), password = String(body.password || ''), id = crypto.randomUUID(), now = Date.now();
    if (!name || !isEmail(email) || email.endsWith(NO_MAIL)) return err('Аты-жөніңіз бен email-ді дұрыс жазыңыз.');
    if (password.length < 8 || password.length > 200) return err('Құпиясөз кемінде 8 таңба болуы керек.');
    // The administrator's address is never given away, even before their first login.
    const taken = () => err('Бұл email тіркелген. «Кіру» бетінен кіріңіз.', 409);
    if (email === adminEmail || await db.first('SELECT id FROM users WHERE email=?', email)) return taken();
    const mail = await checkMail({ lang: tongue, env, db, name, email, given: body.code, ip, allow, hash: hashPassword, digest });
    if (mail) return mail.wait ? json({ wait: true }) : err(mail.error, mail.status);
    // A whole school may sit behind one address.
    if (!await allow('register:' + ip, 40, 3_600_000)) return err('Бұл желіден тым көп аккаунт ашылды. Бір сағаттан кейін қайталаңыз.', 429);
    const r = await db.run("INSERT INTO users(id,email,name,password,role,created) VALUES(?,?,?,?,'teacher',?) ON CONFLICT DO NOTHING", id, email, name, await hashPassword(password), now);
    if (!r.rowsAffected) return taken();
    return enter(id, now, ['DELETE FROM joins WHERE email=?', email], ["INSERT INTO profiles(user_id,school,subject,photo) VALUES(?,?,?,'')", id, cut(body.school, 150), joinSubjects(body.subject)], ...(body.invite ? [cameFrom(body.invite, id, now)] : []));
  }
  if (at('POST', 'login')) {
    const email = cut(body.email, 150).toLowerCase(), password = String(body.password || '').slice(0, 200), now = Date.now(), key = `login:${ip}:${email}`;
    if (!await allow(key, 10, 900_000)) return err('Тым көп әрекет жасалды. 15 минуттан кейін қайталаңыз.', 429);
    // The administrator comes from server secrets on first login; it is never stored in the code.
    if (adminEmail && adminPassword && email === adminEmail && equal(await digest(password), await digest(adminPassword))) {
      const old = await db.first('SELECT id FROM users WHERE email=?', email);
      if (!old) await db.run("INSERT INTO users(id,email,name,password,role,created) VALUES(?,?,'Әкімші',?,'admin',?) ON CONFLICT DO NOTHING", crypto.randomUUID(), email, await hashPassword(password), now);
      else if (env.ADMIN_RESET === '1') await db.run("UPDATE users SET password=?,role='admin' WHERE id=?", await hashPassword(password), old.id);
    }
    const found = await db.first('SELECT * FROM users WHERE email=?', email);
    const expected = found?.password || await hashPassword('-', 'dummy');
    const ok = equal(expected, await hashPassword(password, expected.split(':')[0]));
    if (!found || !ok) return err('Логин немесе құпиясөз қате.', 401);
    const block = await db.first('SELECT why FROM blocks WHERE user_id=?', found.id);
    if (block) return err(`Аккаунтыңыз бұғатталған.${block.why ? ` Себебі: ${block.why}` : ''} Сұрақ болса, әкімшіге хабарласыңыз.`, 403);
    return enter(found.id, now, ['DELETE FROM attempts WHERE key=? OR until<?', await digest(key), now]);
  }
  const other = await social({ env, db, req, url, method, path, body, user, ip, site: siteOf(env, url), lang: tongue, allow, enter, json, err, adminEmail });
  if (other) return other;
  const again = await forgot({ lang: tongue, env, db, method, path, body, ip, allow, adminEmail, hash: hashPassword, digest });
  if (again) return json(again.body, again.status);
  if (at('POST', 'requests')) {
    const name = cut(body.name, 100), email = cut(body.email, 150).toLowerCase(), phone = cut(body.phone, 30);
    if (!name || !isEmail(email) || phone.replace(/\D/g, '').length < 10) return err('Аты-жөніңізді, email мен телефон нөмірін толық жазыңыз.');
    if (!await allow('request:' + ip, 5, 3_600_000)) return err('Өтініш тым көп жіберілді. Бір сағаттан кейін қайталаңыз.', 429);
    // A repeat replaces the pending request. The reply never reveals whether an account exists.
    await db.batch([
      ["DELETE FROM requests WHERE email=? AND status='new'", email],
      ["INSERT INTO requests(id,name,email,phone,school,subject,message,status,created) VALUES(?,?,?,?,?,?,?,'new',?)", crypto.randomUUID(), name, email, phone, cut(body.school, 150), joinSubjects(body.subject), cut(body.message, 1000), Date.now()],
    ]);
    return json({ ok: true });
  }
  const visit = { db, method, path, body, q, token: cut(req.headers.get('x-player'), 60), ip, allow }, pupil = await livePupil(visit) || await questPupil(visit) || await homeworkPupil(visit);
  if (pupil) return json(pupil.body, pupil.status);

  const ru = await russian({ env, db, method, path, body, user, allow, ip }); if (ru) return json(ru.body, ru.status);
  const free = await remote({ db, method, path, body, q }) || await lessonsOpen({ db, method, path, q, user }) || await extraOpen({ db, method, path, q, user });
  if (free) return json(free.body, free.status);

  if (!user) return err('Алдымен аккаунтқа кіріңіз.', 401);
  const admin = user.role === 'admin', ai = quota(db, user);
  if (at('GET', 'ai-left')) return json(await ai.left());
  const live = user.role === 'student' ? null : await liveTeacher({ db, method, path, body, q, user }) || await questTeacher({ db, method, path, body, q, user }) || await homeworkTeacher({ db, method, path, body, q, user });
  if (live) return json(live.body, live.status);

  if (at('POST', 'lesson') && (req.headers.get('accept') || '').includes(LINES)) return flowing(async () => { const r = await lessonsTeacher({ env, db, method, path, body, q, user, allow, ai }); return json(r.body, r.status) });
  const more = () => extraUser({ env, db, method, path, body, q, user, allow });
  if (at('POST', 'ubt') && (req.headers.get('accept') || '').includes(LINES)) return flowing(async () => { const r = await more(); return json(r.body, r.status) });
  const extra = await more();
  if (extra) return json(extra.body, extra.status);
  const lesson = await lessonsTeacher({ env, db, method, path, body, q, user, allow, ai });
  if (lesson) return json(lesson.body, lesson.status);
  const paid = await payTeacher({ env, db, method, path, body, q, user, allow, site: siteOf(env, url) }) || await journal({ db, method, path, body, q, user }) || await invites({ db, method, path, body, user }) || await letters({ env, db, method, path, body, user, allow }) || await rate({ db, method, path, body, q, user, allow }) || await source({ db, method, path, body, user });
  if (paid) return json(paid.body, paid.status);

  // ---- account ----
  if (at('POST', 'profile')) {
    const name = cut(body.name, 100), photo = String(body.photo || '');
    if (!name) return err('Аты-жөніңізді жазыңыз.');
    if (photo && (photo.length > 300_000 || !PHOTO.test(photo))) return err('Фото JPG, PNG немесе WEBP болуы керек.');
    await db.batch([
      ['UPDATE users SET name=? WHERE id=?', name, user.id],
      ['INSERT INTO profiles(user_id,school,subject,photo) VALUES(?,?,?,?) ON CONFLICT(user_id) DO UPDATE SET school=excluded.school,subject=excluded.subject,photo=excluded.photo', user.id, cut(body.school, 150), joinSubjects(body.subject), photo],
    ]);
    return json({ ok: true });
  }
  if (at('GET', 'table')) { const r = await db.first('SELECT content FROM timetables WHERE user_id=?', user.id); return json({ table: r ? JSON.parse(r.content) : { slots: [], terms: null } }) }
  if (at('POST', 'table')) {
    const table = cleanTable(body);
    if (!table) return err('Кестеде қате бар. Сынып, пән, күн мен уақытты тексеріңіз.');
    await db.run('INSERT INTO timetables(user_id,content) VALUES(?,?) ON CONFLICT(user_id) DO UPDATE SET content=excluded.content', user.id, JSON.stringify(table));
    return json({ table });
  }
  if (at('POST', 'password')) {
    if (!await allow('password:' + user.id, 10, 900_000)) return err('Тым көп әрекет жасалды. 15 минуттан кейін қайталаңыз.', 429);
    const { password: old } = await db.first('SELECT password FROM users WHERE id=?', user.id), next = String(body.password || '');
    if (!equal(old, await hashPassword(String(body.current || ''), old.split(':')[0]))) return err('Қазіргі құпиясөз қате.');
    if (next.length < 8 || next.length > 200) return err('Жаңа құпиясөз кемінде 8 таңба болуы керек.');
    await db.batch([['UPDATE users SET password=? WHERE id=?', await hashPassword(next), user.id], ['DELETE FROM sessions WHERE user_id=? AND token<>?', user.id, await digest(token)]]);
    return json({ ok: true });
  }

  // ---- administrator only ----
  if (['/api/users', '/api/requests', '/api/stats', '/api/orders', '/api/promos', '/api/telegram', '/api/mail', '/api/access', '/api/role'].includes(path) || path.startsWith('/api/desk/')) {
    if (!admin) return err('Бұл бөлім тек әкімшіге ашық.', 403);
    const done = path === '/api/telegram' ? await telegramAdmin({ env, db, method, body, user, site: siteOf(env, url) }) : await payAdmin({ db, method, path, body, q });
    if (done) return json(done.body, done.status);
    if (at('POST', 'mail')) {
      if (!mailReady(env)) return err('Алдымен Vercel-ге GMAIL_USER мен GMAIL_APP_PASSWORD қосыңыз.', 503);
      if (!await allow('mail-test', 10, 3_600_000)) return err('Сынақ хат тым көп жіберілді. Бір сағаттан кейін қайталаңыз.', 429);
      const wrong = await send(env, cut(env.GMAIL_USER, 150), 'Сынақ хат', 'Хат жіберу істеп тұр. Енді мұғалім құпиясөзін ұмытса, код поштасына келеді.');
      return wrong ? err(wrong, 502) : json({ ok: true });
    }
    if (at('GET', 'stats')) return json(await db.first("SELECT (SELECT COUNT(*) FROM users WHERE role<>'admin') teachers,(SELECT COUNT(*) FROM lessons) lessons,(SELECT COUNT(*) FROM requests WHERE status='new') requests,(SELECT COUNT(*) FROM orders WHERE status='sent') payments,(SELECT COUNT(*) FROM letters WHERE mine=1 AND seen=0) letters"));
    if (at('GET', 'requests')) return json({ requests: await db.all("SELECT * FROM requests ORDER BY CASE status WHEN 'new' THEN 0 ELSE 1 END,created DESC LIMIT 200") });
    if (at('PATCH', 'requests')) { await db.run('UPDATE requests SET status=? WHERE id=?', body.status === 'rejected' ? 'rejected' : 'new', cut(body.id, 60)); return json({ ok: true }) }
    if (at('DELETE', 'requests')) { await db.run('DELETE FROM requests WHERE id=?', cut(body.id, 60)); return json({ ok: true }) }
    // The main administrator is the one from the server secrets, else the oldest one. Only they appoint others and touch their accounts.
    const root = (await db.first("SELECT id FROM users WHERE role='admin' ORDER BY email=? DESC,created LIMIT 1", adminEmail))?.id, main = user.id === root;
    if (at('GET', 'desk/backup')) { if (!main) return err('Көшірмені тек бас әкімші алады.', 403); const r = await backup(db, q); return json(r.body, r.status) }
    const done2 = await desk({ env, db, method, path, body, q, user, root });
    if (done2) return json(done2.body, done2.status);
    if (at('POST', 'role')) {
      const id = cut(body.id, 60);
      if (!main) return err('Әкімші құқығын тек бас әкімші береді және алады.', 403);
      if (id === root) return err('Бас әкімшінің құқығын алуға болмайды.');
      if (!await db.first('SELECT id FROM users WHERE id=?', id)) return err('Аккаунт табылмады.', 404);
      await db.run('UPDATE users SET role=? WHERE id=?', body.admin === true ? 'admin' : 'teacher', id);
      return json({ ok: true });
    }
    if ((at('PATCH', 'users') || at('DELETE', 'users')) && !main && cut(body.id, 60) !== user.id && (await db.first('SELECT role FROM users WHERE id=?', cut(body.id, 60)))?.role === 'admin') return err('Басқа әкімшінің аккаунтын тек бас әкімші өзгертеді.', 403);
    if (at('GET', 'users')) return json({ root, users: await db.all("SELECT u.id,u.email,u.name,u.role,u.created,(SELECT MAX(day) FROM visits v WHERE v.user_id=u.id) seen,(SELECT why FROM blocks b WHERE b.user_id=u.id) block,(SELECT GROUP_CONCAT(grade) FROM (SELECT grade FROM access a WHERE a.user_id=u.id AND a.until>CAST(strftime('%s','now') AS INTEGER)*1000 ORDER BY grade)) open,COALESCE(p.school,'') school,COALESCE(p.subject,'') subject FROM users u LEFT JOIN profiles p ON p.user_id=u.id ORDER BY u.created DESC") });
    if (at('DELETE', 'users')) {
      const id = cut(body.id, 60);
      if (id === user.id) return err('Өз аккаунтыңызды өшіруге болмайды.');
      await db.batch([['DELETE FROM marks WHERE class IN (SELECT id FROM classes WHERE owner=?)', id], ['DELETE FROM invites WHERE by_user=?', id], ...['live_answers', 'live_players'].map(t => [`DELETE FROM ${t} WHERE game IN (SELECT id FROM live WHERE owner=?)`, id]), ['DELETE FROM homework_done WHERE work IN (SELECT id FROM homework WHERE owner=?)', id], ...[['homework', 'owner'], ['boards', 'owner'], ['lesson_notes', 'user_id'], ['ratings', 'user_id'], ['sources', 'user_id'], ['ubt_results', 'user_id'], ['classes', 'owner'], ['visits', 'user_id'], ['letters', 'user_id'], ['blocks', 'user_id'], ['invites', 'user_id'], ['invite_codes', 'user_id'], ['telegram', 'user_id'], ['logins', 'user_id'], ['orders', 'user_id'], ['resets', 'user_id'], ['access', 'user_id'], ['live', 'owner'], ['sessions', 'user_id'], ['timetables', 'user_id'], ['profiles', 'user_id'], ['users', 'id']].map(([t, c]) => [`DELETE FROM ${t} WHERE ${c}=?`, id])]);
      return json({ ok: true });
    }
    if (at('POST', 'users') || at('PATCH', 'users')) {
      const email = cut(body.email, 150).toLowerCase(), name = cut(body.name, 100), password = String(body.password || ''), id = method === 'POST' ? crypto.randomUUID() : cut(body.id, 60);
      if (!name || !isEmail(email)) return err('Аты-жөні мен email-ді дұрыс толтырыңыз.');
      if ((method === 'POST' || password) && (password.length < 8 || password.length > 200)) return err('Құпиясөз кемінде 8 таңба болуы керек.');
      if (method === 'POST') {
        const list = [
          ["INSERT INTO users(id,email,name,password,role,created) VALUES(?,?,?,?,'teacher',?)", id, email, name, await hashPassword(password), Date.now()],
          ["INSERT INTO profiles(user_id,school,subject,photo) VALUES(?,?,?,'')", id, cut(body.school, 150), joinSubjects(body.subject)],
        ];
        if (body.requestId) list.push(["UPDATE requests SET status='approved' WHERE id=?", cut(body.requestId, 60)]);
        await db.batch(list);
      } else {
        if (!await db.first('SELECT id FROM users WHERE id=?', id)) return err('Аккаунт табылмады.', 404);
        await db.run('UPDATE users SET email=?,name=? WHERE id=?', email, name, id);
        // A new password signs the teacher out everywhere.
        if (password) await db.batch([['UPDATE users SET password=? WHERE id=?', await hashPassword(password), id], ['DELETE FROM sessions WHERE user_id=?', id]]);
      }
      return json({ ok: true, id });
    }
    return err('Табылмады.', 404);
  }

  // ---- AI ----
  const job = at('POST', 'homework-more') ? await moreJob({ env, db, body, user }) : method === 'POST' ? aiJob({ env, path, body, user, lang: tongue }) : null;
  if (job) {
    if (job.error) return err(job.error, job.status);
    if (job.done) return json(job.done);
    // A voice is one of about ten in a video, so voices have their own count.
    const voice = path === '/api/speech';
    const no = !aiReady(env) ? null : voice ? (await allow('voice:' + user.id, admin || Object.keys(await openGrades(db, user.id)).length ? 200 : 24, 18_000_000) ? null : 'Дауыс қосу шегіне жеттіңіз. Бірнеше сағаттан кейін қайталаңыз.') : await ai.take();
    if (no) return err(no, 429);
    const answer = async () => { try { return json(await job.run()) } catch (e) { if (!voice && aiReady(env)) await ai.back(); if (e instanceof AIError) return err(e.message, e.status); throw e } };
    return (req.headers.get('accept') || '').includes(LINES) ? flowing(answer) : answer();
  }
  return err('Табылмады.', 404);
}

/** The request is looked through before it counts as a use of the AI. */
function aiJob({ env, path, body, user, lang }) {
  if (path === '/api/chat') {
    const messages = (Array.isArray(body.messages) ? body.messages : []).slice(-12).map(m => ({ role: m?.role === 'assistant' ? 'assistant' : 'user', text: cut(m?.text, 4000) })).filter(m => m.text);
    return messages.at(-1)?.role === 'user' ? { run: () => chat(env, messages, user.subject) } : { error: 'Сұрағыңызды жазыңыз.' };
  }
  if (path === '/api/speech') { const text = cut(body.text, 900); return text ? { run: () => speech(env, { text, voice: body.voice }) } : { error: 'Мәтін бос.' } }
  if (path === '/api/quest-story') {
    const topic = cut(body.topic, 500);
    return topic ? { run: () => writeQuest(env, { topic, subject: cut(body.subject, 100), grade: 5, count: body.count, source: cut(body.source, 8000), language: lang }) } : { error: 'Тақырыпты жазыңыз.' };
  }
  if (path === '/api/check') { const x = readCheck(body); return x.error ? x : { run: () => checkWork(env, { ...x, lang }) } }
  if (path === '/api/book-exam') { const x = readBookExam(body); return x.error ? x : { run: () => writeBookExam(env, x) } }
  if (path === '/api/book-quiz') { const x = readBook(body); return x.error ? x : { run: () => writeBook(env, { ...x, lang }) } }
  if (path === '/api/analysis') { const x = readAnalysis(body); return x.error ? x : { run: () => analyse(env, { ...x, lang }) } }
  return null;
}
