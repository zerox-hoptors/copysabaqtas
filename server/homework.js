// Homework by a link: the teacher sends it to the class chat, pupils answer at home without an account, the points come back by themselves.
import { cut, fail, ok, shuffle } from './live.js';

export const PUPILS = 150, WORKS = 300;
const MIN = 60_000, DAY = 86_400_000, GRACE = 2 * MIN, LETTERS = 'abcdefghjkmnpqrstuvwxyz23456789';
const secret = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => LETTERS[b % LETTERS.length]).join('');
const until = (v, now) => { const t = Math.round(Number(v)); return t >= now + 5 * MIN && t <= now + 60 * DAY ? t : 0 };
const HEAD = 'h.id,h.code,h.title,h.subject,h.total,h.ends,h.tries,h.reveal,h.created';
const over = 'Бұл жұмыстың мерзімі бітті. Мұғаліміңізге айтыңыз.';

/** What a pupil sees after sending. The right answers come only when nothing can be sent any more, or a classmate would get them in advance. */
function result(h, d, now) {
  const closed = now > h.ends, left = closed ? 0 : Math.max(0, h.tries - d.used), out = { right: d.best, left, sent: d.used > 0 };
  if (d.used && (closed || (h.reveal && !left))) { const given = JSON.parse(d.answers); out.review = JSON.parse(h.content).map((x, i) => ({ q: x.q, options: x.options, answer: x.answer, why: x.why, choice: given[i] ?? null })) }
  return out;
}
/** Pupils, no account. Returns null when the path belongs to something else. */
export async function homeworkPupil({ db, method, path, body, q, token, ip, allow }) {
  if (!path.startsWith('/api/hw-')) return null;
  const now = Date.now(), at = (m, p) => method === m && path === '/api/' + p, code = String((method === 'GET' ? q('code') : body.code) ?? '').slice(0, 20);
  const find = () => /^[a-z2-9]{10}$/.test(code) ? db.first(`SELECT ${HEAD},h.content FROM homework h WHERE h.code=?`, code) : null;
  if (at('GET', 'hw-open')) {
    const h = await find(); if (!h) return fail('Мұндай жұмыс жоқ. Сілтемені мұғалімнен қайта сұраңыз.', 404);
    const d = token ? await db.first('SELECT * FROM homework_done WHERE id=? AND work=?', token, h.id) : null, head = { title: h.title, subject: h.subject, total: h.total, ends: h.ends, tries: h.tries, closed: now > h.ends };
    if (!d) return ok(head);
    return ok({ ...head, name: d.name, ...result(h, d, now), ...(now <= h.ends && d.used < h.tries && { questions: JSON.parse(h.content).map(x => ({ q: x.q, options: x.options })) }) });
  }
  if (at('POST', 'hw-start')) {
    if (!await allow('hw:' + ip, 200, 600_000)) return fail('Тым көп әрекет жасалды. Біраздан кейін қайталаңыз.', 429);
    const h = await find(), name = cut(body.name, 40);
    if (!h) return fail('Мұндай жұмыс жоқ. Сілтемені мұғалімнен қайта сұраңыз.', 404);
    if (now > h.ends) return fail(over, 409);
    if (name.length < 2) return fail('Атыңызды жазыңыз (кемінде 2 әріп).');
    // SQLite does not fold Kazakh letters, so the names are compared through a key made here.
    const id = crypto.randomUUID(), r = await db.run('INSERT OR IGNORE INTO homework_done(id,work,name,key,answers,best,used,started,sent) SELECT ?,?,?,?,\'[]\',0,0,?,0 WHERE (SELECT COUNT(*) FROM homework_done WHERE work=?)<?', id, h.id, name, name.toLowerCase(), now, h.id, PUPILS);
    if (r.rowsAffected) return ok({ token: id });
    return await db.first('SELECT 1 y FROM homework_done WHERE work=? AND key=?', h.id, name.toLowerCase()) ? fail('Бұл атпен біреу бастап қойған. Тегіңізді қосып жазыңыз.', 409) : fail(`Орын толды: бір жұмысқа ${PUPILS} оқушы кіре алады.`, 409);
  }
  if (at('POST', 'hw-send')) {
    const h = token && await db.first(`SELECT ${HEAD},h.content FROM homework_done d JOIN homework h ON h.id=d.work WHERE d.id=?`, token);
    if (!h) return fail('Жұмысыңыз табылмады. Сілтемені қайта ашыңыз.', 404);
    if (now > h.ends + GRACE) return fail(over, 409);
    const list = JSON.parse(h.content), given = list.map((x, i) => { const v = body.answers?.[i]; return Number.isInteger(v) && v >= 0 && v < x.options.length ? v : null }), right = list.filter((x, i) => given[i] === x.answer).length;
    // `turn` says which attempt this is: a second tap or a repeated request on weak internet does not spend another one.
    const turn = Number(body.turn), r = await db.run('UPDATE homework_done SET answers=CASE WHEN used=0 OR ?>=best THEN ? ELSE answers END,best=MAX(best,?),used=used+1,sent=? WHERE id=? AND used=? AND used<?', right, JSON.stringify(given), right, now, token, turn, h.tries);
    const d = await db.first('SELECT * FROM homework_done WHERE id=?', token);
    if (!r.rowsAffected && !(d.used > turn)) return fail('Барлық мүмкіндік қолданылды.', 409);
    return ok({ ...result(h, d, now), ...(r.rowsAffected && { now: right }) });
  }
  return null;
}

/** The teacher who gave the work. */
export async function homeworkTeacher({ db, method, path, body, q, user }) {
  const now = Date.now(), at = (m, p) => method === m && path === '/api/' + p;
  if (at('GET', 'homeworks')) return ok({ works: await db.all(`SELECT ${HEAD},(SELECT COUNT(*) FROM homework_done d WHERE d.work=h.id AND d.used>0) done FROM homework h WHERE h.owner=? ORDER BY h.created DESC`, user.id) });
  if (at('POST', 'homework')) {
    const list = (Array.isArray(body.questions) ? body.questions : []).slice(0, 40).map(x => ({ q: cut(x?.q, 300), options: (Array.isArray(x?.options) ? x.options : []).map(o => cut(o, 120)), answer: Number(x?.answer), why: cut(x?.why, 400) })).filter(x => x.q && x.options.length === 4 && x.options.every(Boolean) && new Set(x.options).size === 4 && [0, 1, 2, 3].includes(x.answer));
    if (list.length < 2) return fail('Үй жұмысына кемінде 2 толық сұрақ керек.');
    const ends = until(body.ends, now); if (!ends) return fail('Мерзімін дұрыс таңдаңыз: қазірден кейін, 60 күннен аспайтын уақыт.');
    const questions = list.map(x => { const order = shuffle([0, 1, 2, 3]); return { ...x, options: order.map(i => x.options[i]), answer: order.indexOf(x.answer) } }), id = crypto.randomUUID(), code = secret(10);
    const r = await db.run('INSERT INTO homework(id,code,owner,title,subject,content,total,ends,tries,reveal,created) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE (SELECT COUNT(*) FROM homework WHERE owner=?)<?', id, code, user.id, cut(body.title, 200) || 'Үй жұмысы', cut(body.subject, 100), JSON.stringify(questions), questions.length, ends, [1, 2, 3].includes(Number(body.tries)) ? Number(body.tries) : 1, body.reveal === true ? 1 : 0, now, user.id, WORKS);
    return r.rowsAffected ? ok({ id, code }) : fail(`${WORKS} жұмысқа дейін сақталады. Ескілерін өшіріңіз.`);
  }
  if (!['/api/homework', '/api/homework-ends', '/api/homework-done'].includes(path)) return null;
  const h = await db.first(`SELECT ${HEAD},h.content FROM homework h WHERE h.id=? AND h.owner=?`, cut(method === 'GET' ? q('id') : body.id, 60), user.id);
  if (!h) return fail('Үй жұмысы табылмады.', 404);
  if (at('GET', 'homework')) {
    const { content, ...head } = h, list = JSON.parse(content), done = await db.all('SELECT id,name,best,used,sent,answers FROM homework_done WHERE work=? ORDER BY used>0 DESC,best DESC,sent', h.id), sent = done.filter(d => d.used), given = sent.map(d => JSON.parse(d.answers));
    return ok({ work: { ...head, closed: now > h.ends }, done: done.map(({ answers, ...d }) => d), stats: list.map((x, i) => ({ q: x.q, answer: x.options[x.answer], why: x.why, right: given.filter(g => g[i] === x.answer).length })) });
  }
  if (at('DELETE', 'homework')) { await db.batch([['DELETE FROM homework_done WHERE work=?', h.id], ['DELETE FROM homework WHERE id=?', h.id]]); return ok({ ok: true }) }
  if (at('DELETE', 'homework-done')) { await db.run('DELETE FROM homework_done WHERE id=? AND work=?', cut(body.pupil, 60), h.id); return ok({ ok: true }) }
  if (at('POST', 'homework-ends')) {
    const ends = body.stop === true ? now : until(body.ends, now); if (!ends) return fail('Мерзімін дұрыс таңдаңыз: қазірден кейін, 60 күннен аспайтын уақыт.');
    await db.run('UPDATE homework SET ends=? WHERE id=?', ends, h.id); return ok({ ok: true });
  }
  return null;
}
