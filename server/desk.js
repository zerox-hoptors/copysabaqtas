// The administrator's desk: the report, prices, a free period, a notice for everybody, letters and blocked accounts.
import { cut, fail, ok } from './live.js';
import { GRADES, PERIODS, PRICES, ROWS, tariffOf } from '../shared/price.js';
import { USUAL, choiceOf } from '../shared/season.js';
import { keysOf } from './ai.js';
import { ratings } from './rate.js';
import { known } from '../shared/seen.js';
import { tellAdmins } from './telegram.js';

const DAY = 86_400_000;
/** The date in Kazakhstan. */
export const dayOf = t => new Date(t + 5 * 3_600_000).toISOString().slice(0, 10);
const endOf = d => /^\d{4}-\d\d-\d\d$/.test(d) ? Date.parse(d + 'T23:59:59+05:00') : NaN;
export async function settings(db) {
  const all = Object.fromEntries((await db.all('SELECT key,value FROM settings')).map(r => [r.key, JSON.parse(r.value)])), now = Date.now();
  return { tariff: tariffOf(all.tariff, { ...PRICES, ...all.prices }), free: all.free?.until > now ? all.free.until : 0, notice: all.notice?.until > now ? all.notice : null, season: choiceOf(all.season) || USUAL };
}
export const pricesOf = async db => (await settings(db)).tariff;
/** One row for a teacher and a day; the report is counted from these. */
export const visited = (db, id) => db.run('INSERT INTO visits(user_id,day) VALUES(?,?) ON CONFLICT DO NOTHING', id, dayOf(Date.now()));
export const usedAi = (db, id) => db.run('INSERT INTO visits(user_id,day,ai) VALUES(?,?,1) ON CONFLICT(user_id,day) DO UPDATE SET ai=ai+1', id, dayOf(Date.now()));

/** Adds to the sums of the day. Programs that read the site are not people. */
export async function counted({ db, req, body, allow, ip }) {
  const what = [...new Set(Array.isArray(body.what) ? body.what.slice(0, 8) : [])].filter(known);
  if (!what.length) return fail('Сұраныс пішімі қате.');
  if (/bot|crawl|spider|headless|lighthouse|preview/i.test(req.headers.get('user-agent') || 'bot')) return ok({ ok: true });
  if (!await allow('seen:' + ip, 300, 3_600_000)) return fail('Тым көп сұраныс.', 429);
  await db.batch(what.map(w => ['INSERT INTO counts(day,what,n) VALUES(?,?,1) ON CONFLICT(day,what) DO UPDATE SET n=n+1', dayOf(Date.now()), w]));
  return ok({ ok: true });
}

/** Letters of one teacher to the administrator. */
export async function letters({ env, db, method, path, body, user, allow }) {
  if (path !== '/api/letters') return null;
  if (method === 'GET') {
    const list = (await db.all('SELECT id,mine,text,created FROM letters WHERE user_id=? ORDER BY created DESC LIMIT 200', user.id)).reverse();
    await db.run('UPDATE letters SET seen=1 WHERE user_id=? AND mine=0 AND seen=0', user.id);
    return ok({ letters: list });
  }
  if (method === 'POST') {
    const text = cut(body.text, 2000); if (!text) return fail('Хатыңызды жазыңыз.');
    if (!await allow('letter:' + user.id, 20, 3_600_000)) return fail('Хат тым көп жіберілді. Бір сағаттан кейін қайталаңыз.', 429);
    await db.run('INSERT INTO letters(id,user_id,mine,text,seen,created) VALUES(?,?,1,?,0,?)', crypto.randomUUID(), user.id, text, Date.now());
    await tellAdmins(env, db, `Жаңа хат: ${user.name}\n${text.slice(0, 500)}`);
    return ok({ ok: true });
  }
  return null;
}

const save = (db, key, value) => db.run('INSERT INTO settings(key,value) VALUES(?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value', key, JSON.stringify(value));
export async function desk({ env, db, method, path, body, q, user, root }) {
  const at = (m, p) => method === m && path === '/api/desk/' + p, n = v => Math.round(Number(v)) || 0;
  if (at('GET', 'report')) {
    const days = [1, 7, 30].includes(n(q('days'))) ? n(q('days')) : 0, since = days ? Date.parse(dayOf(Date.now() - (days - 1) * DAY) + 'T00:00:00+05:00') : 0, day = dayOf(since), people = "user_id IN (SELECT id FROM users WHERE role<>'admin')";
    const [[a], [b], [c], [w], sums, [start], from, [link]] = await db.read([
      ["SELECT COUNT(*) joined FROM users WHERE role<>'admin' AND created>=?", since],
      [`SELECT COUNT(*) came,COALESCE(SUM(d>1),0) back,COALESCE(SUM(ai),0) ai,COALESCE(SUM(ai>0),0) aiUsers FROM (SELECT COUNT(*) d,SUM(ai) ai FROM visits WHERE day>=? AND ${people} GROUP BY user_id)`, day],
      ["SELECT COUNT(DISTINCT CASE WHEN amount>0 THEN user_id END) paid,COALESCE(SUM(amount),0) money,COUNT(CASE WHEN promo<>'' THEN 1 END) promo FROM orders WHERE status='paid' AND decided>=?", since],
      ["SELECT (SELECT COUNT(*) FROM live WHERE created>=?) games,(SELECT COUNT(*) FROM orders WHERE status='sent') payments,(SELECT COUNT(*) FROM letters WHERE mine=1 AND seen=0) letters,(SELECT COUNT(*) FROM users WHERE role<>'admin') teachers,(SELECT COUNT(DISTINCT user_id) FROM access WHERE until>?) open,(SELECT MIN(day) FROM visits) first", since, Date.now()],
      ['SELECT what,SUM(n) n FROM counts WHERE day>=? GROUP BY what', day], ['SELECT MIN(day) day FROM counts'],
      ["SELECT src,COUNT(*) n FROM sources WHERE src<>'skip' AND created>=? GROUP BY src ORDER BY n DESC", since], ['SELECT COUNT(*) n FROM invites WHERE created>=?', since],
    ]);
    return ok({ root, ...a, ...b, ...c, ...w, counts: Object.fromEntries(sums.map(x => [x.what, x.n])), counted: start.day, from, link: link.n, ai_keys: Object.fromEntries(Object.entries(keysOf(env)).map(([k, v]) => [k, Boolean(v)])) });
  }
  if (at('GET', 'ratings')) return ratings(db, q('show'));
  if (at('GET', 'settings')) return ok(await settings(db));
  if (at('POST', 'prices')) {
    const list = {}, whole = v => v === '' || v == null ? 0 : Number(v);
    for (const p of Object.keys(PERIODS)) for (const k of ROWS) {
      const r = body.tariff?.[p]?.[k], name = `${k === 'all' ? 'Барлық сынып бірге' : k + '-сынып'}, ${PERIODS[p]}`; if (!r || typeof r !== 'object') return fail('Баға кестесі толық емес. Бетті жаңартыңыз.');
      const base = whole(r.base), sale = whole(r.sale), until = r.until ? endOf(cut(r.until, 10)) : 0;
      if (!Number.isInteger(base) || base > 10_000_000 || (base < 100 && !(k === 'all' && !base))) return fail(`${name}: негізгі баға 100 ₸-ден кем болмасын.`);
      if (!Number.isInteger(sale) || sale < 0 || (sale && (sale < 10 || sale >= base))) return fail(`${name}: жеңілдік бағасы 10 ₸-ден кем болмасын және негізгі бағадан төмен болсын.`);
      if (Number.isNaN(until)) return fail(`${name}: жеңілдік күнін дұрыс таңдаңыз.`);
      (list[p] ||= {})[k] = { base, sale, until: sale ? until : 0 };
    }
    for (const g of GRADES) if (list.year[g].base < list.month[g].base) return fail(`${g}-сынып: жылдық баға айлықтан төмен болмасын.`);
    await save(db, 'tariff', list); return ok(await settings(db));
  }
  if (at('POST', 'free')) {
    const until = body.until ? endOf(cut(body.until, 10)) : 0;
    if (Number.isNaN(until) || (until && (until < Date.now() || until > Date.now() + 366 * DAY))) return fail('Күнін дұрыс таңдаңыз: бүгіннен бастап бір жылға дейін.');
    await save(db, 'free', { until }); return ok(await settings(db));
  }
  if (at('POST', 'season')) {
    const one = choiceOf(body); if (!one) return fail('Маусымды тізімнен таңдаңыз.');
    await save(db, 'season', one); return ok(await settings(db));
  }
  if (at('POST', 'notice')) {
    const title = cut(body.title, 80), text = cut(body.text, 500), until = title ? endOf(cut(body.until, 10)) : 0;
    if (title && !(until > Date.now())) return fail('Хабарландыру қай күнге дейін тұратынын таңдаңыз.');
    await save(db, 'notice', { id: crypto.randomUUID().slice(0, 8), title, text, until }); return ok(await settings(db));
  }
  if (at('GET', 'letters')) {
    const who = q('user');
    if (!who) return ok({ people: await db.all('SELECT u.id,u.name,u.email,MAX(l.created) last,SUM(l.mine=1 AND l.seen=0) fresh,(SELECT text FROM letters x WHERE x.user_id=u.id ORDER BY created DESC LIMIT 1) text FROM letters l JOIN users u ON u.id=l.user_id GROUP BY u.id ORDER BY fresh>0 DESC,last DESC LIMIT 200') });
    const list = (await db.all('SELECT id,mine,text,created FROM letters WHERE user_id=? ORDER BY created DESC LIMIT 200', who)).reverse();
    await db.run('UPDATE letters SET seen=1 WHERE user_id=? AND mine=1 AND seen=0', who);
    return ok({ letters: list });
  }
  if (at('POST', 'letters')) {
    const text = cut(body.text, 2000), who = cut(body.user, 60); if (!text) return fail('Жауабыңызды жазыңыз.');
    const r = await db.run('INSERT INTO letters(id,user_id,mine,text,seen,created) SELECT ?,id,0,?,0,? FROM users WHERE id=?', crypto.randomUUID(), text, Date.now(), who);
    return r.rowsAffected ? ok({ ok: true }) : fail('Аккаунт табылмады.', 404);
  }
  if (at('POST', 'block')) {
    const id = cut(body.id, 60), one = await db.first('SELECT role FROM users WHERE id=?', id);
    if (!one) return fail('Аккаунт табылмады.', 404);
    if (id === user.id || id === root || one.role === 'admin') return fail('Әкімшіні бұғаттауға болмайды. Алдымен әкімші құқығын алыңыз.');
    if (body.block !== true) { await db.run('DELETE FROM blocks WHERE user_id=?', id); return ok({ ok: true }) }
    await db.batch([['INSERT INTO blocks(user_id,why,created) VALUES(?,?,?) ON CONFLICT(user_id) DO UPDATE SET why=excluded.why', id, cut(body.why, 200), Date.now()], ['DELETE FROM sessions WHERE user_id=?', id]]);
    return ok({ ok: true });
  }
  return null;
}
