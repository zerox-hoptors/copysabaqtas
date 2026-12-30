// Subscription by grade. A Kaspi transfer cannot be checked by the site itself: the teacher sends word, the administrator confirms.
import { cut, fail, ok } from './live.js';
import { PERIODS, PRICES, less, pickGrades, total } from '../shared/price.js';
import { reward } from './invite.js';
import { pricesOf } from './desk.js';
import { tellAdmins } from './telegram.js';
import { findPromo, mayUse, misfit, promoAdmin } from './promo.js';

const RECEIPT = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, SHOWN = 'id,code,grades,period,amount,payer,status,note,created,sent,decided,promo,off,length(receipt)>0 receipt';
const isPeriod = p => Object.hasOwn(PRICES, p);
const tidy = o => o && { ...o, grades: JSON.parse(o.grades) };
/** Open grades with the day each one ends. */
export async function openGrades(db, user) {
  return Object.fromEntries((await db.all('SELECT grade,until FROM access WHERE user_id=? AND until>?', user, Date.now())).map(a => [a.grade, a.until]));
}
export async function mayOpen(db, user, grade) {
  return user.role === 'admin' || Boolean(await db.first("SELECT 1 yes WHERE EXISTS(SELECT 1 FROM access WHERE user_id=? AND grade=? AND until>?) OR EXISTS(SELECT 1 FROM settings WHERE key='free' AND json_extract(value,'$.until')>?)", user.id, grade, Date.now(), Date.now()));
}
// New time is added after the time already paid for. SQL counts it, so two confirmations can never lose a month.
export const extend = (from, args, grade, period) => {
  const now = Date.now(), step = period === 'year' ? '+1 year' : '+1 month', add = `CAST(strftime('%s', ? / 1000, 'unixepoch', '${step}') AS INTEGER) * 1000`;
  return [`INSERT INTO access(user_id,grade,until) SELECT ${from}, ?, ${add} FROM ${args.table} WHERE ${args.where}
    ON CONFLICT(user_id,grade) DO UPDATE SET until=CAST(strftime('%s', MAX(until, ?) / 1000, 'unixepoch', '${step}') AS INTEGER) * 1000`, grade, now, ...args.values, now];
};

/** What a signed-in teacher does: choose grades, pay, tell about it. */
export async function payTeacher({ env, db, method, path, body, q, user, allow, site }) {
  const at = (m, p) => method === m && path === '/api/' + p;
  if (at('GET', 'plan')) {
    const orders = (await db.all(`SELECT ${SHOWN} FROM orders WHERE user_id=? ORDER BY created DESC LIMIT 20`, user.id)).map(tidy);
    return ok({ access: await openGrades(db, user.id), orders });
  }
  if (at('POST', 'promo')) {
    if (!await allow('promo:' + user.id, 20, 3_600_000)) return fail('Код тым көп терілді. Бір сағаттан кейін қайталаңыз.', 429);
    const { promo, error } = await findPromo(db, user.id, body.code);
    return promo ? ok({ promo }) : fail(error, 404);
  }
  if (at('POST', 'plan')) {
    const grades = pickGrades(body.grades), period = String(body.period);
    if (!grades.length || !isPeriod(period)) return fail('Сынып пен мерзімді таңдаңыз.');
    if (!await allow('order:' + user.id, 30, 3_600_000)) return fail('Тым көп әрекет жасалды. Бір сағаттан кейін қайталаңыз.', 429);
    const found = body.promo ? await findPromo(db, user.id, body.promo) : {}, promo = found.promo, wrong = found.error || (promo && misfit(promo, grades, period));
    if (wrong) return fail(wrong);
    const off = promo?.percent || 0, amount = less(total(grades, period, await pricesOf(db)).sum, off), free = amount === 0, [may, ...args] = promo ? mayUse(promo.code, user.id) : ['1'];
    const id = crypto.randomUUID(), now = Date.now(), code = 'T' + String(crypto.getRandomValues(new Uint32Array(1))[0] % 900_000 + 100_000);
    // An order that was never paid gives way to the new choice. A free code needs no transfer, so its grades open in the same step.
    const r = await db.batch([
      [`INSERT INTO orders(id,user_id,code,grades,period,amount,payer,receipt,status,note,created,sent,decided,promo,off) SELECT ?,?,?,?,?,?,?,'',?,'',?,?,0,?,? WHERE ${may}`, id, user.id, code, JSON.stringify(grades), period, amount, free ? 'промокод' : '', free ? 'sent' : 'open', now, free ? now : 0, promo?.code || '', off, ...args],
      ["DELETE FROM orders WHERE user_id=? AND status='open' AND id<>? AND EXISTS(SELECT 1 FROM orders WHERE id=?)", user.id, id, id],
      ...(free ? [...grades.map(g => extend('user_id', { table: 'orders', where: "id=? AND status='sent'", values: [id] }, g, period)), ["UPDATE orders SET status='paid',decided=? WHERE id=?", now, id]] : []),
    ]);
    if (!r[0].rowsAffected) return fail('Бұл промокод енді жарамайды. Бетті жаңартыңыз.', 409);
    return ok({ order: tidy(await db.first(`SELECT ${SHOWN} FROM orders WHERE id=?`, id)) });
  }
  if (at('POST', 'paid')) {
    const payer = cut(body.payer, 100), receipt = String(body.receipt || '');
    if (payer.length < 2) return fail('Каспиде ақша кімнің атынан жіберілгенін жазыңыз.');
    if (receipt && (receipt.length > 700_000 || !RECEIPT.test(receipt))) return fail('Чек суреті JPG, PNG немесе WEBP болуы керек.');
    const r = await db.run("UPDATE orders SET status='sent',payer=?,receipt=?,sent=? WHERE id=? AND user_id=? AND status='open'", payer, receipt, Date.now(), cut(body.id, 60), user.id);
    if (!r.rowsAffected) return fail('Бұл тапсырыс жабылған. Бетті жаңартыңыз.', 409);
    const o = tidy(await db.first(`SELECT ${SHOWN} FROM orders WHERE id=?`, cut(body.id, 60)));
    await tellAdmins(env, db, `Sabaq-time: жаңа төлем\n${o.amount} ₸, код ${o.code}\nЖіберуші: ${o.payer}\nСынып: ${o.grades.join(', ')} (${PERIODS[o.period]})${o.promo ? `\nПромокод: ${o.promo}, −${o.off} %` : ''}\n${o.receipt ? 'Чегі сайтта тұр. ' : ''}Алдымен Каспиден ақшаның түскенін тексеріңіз.`, { order: o.id, site });
    return ok({ ok: true });
  }
  if (at('DELETE', 'plan')) {
    const r = await db.run("DELETE FROM orders WHERE id=? AND user_id=? AND status='open'", cut(body.id, 60), user.id);
    return r.rowsAffected ? ok({ ok: true }) : fail('Жіберілген тапсырысты өшіруге болмайды.', 409);
  }
  if (at('GET', 'receipt')) {
    const o = await db.first("SELECT receipt FROM orders WHERE id=? AND (user_id=? OR ?='admin') AND receipt<>''", q('id'), user.id, user.role);
    return o ? ok(o) : fail('Чек табылмады.', 404);
  }
  return null;
}

/** Opens the grades of a waiting order or refuses it. The site and the button in Telegram both come here. */
export async function decide(db, id, approve, note = '') {
  const o = await db.first('SELECT * FROM orders WHERE id=?', id);
  if (!o || o.status !== 'sent') return { error: 'Бұл төлем бұрын қаралған. Бетті жаңартыңыз.' };
  const now = Date.now(), close = s => ["UPDATE orders SET status=?,note=?,decided=? WHERE id=? AND status='sent'", s, cut(note, 300), now, o.id];
  // Everything happens in one step and only while the order still waits, so a second press adds nothing.
  const r = await db.batch(approve ? [...JSON.parse(o.grades).map(g => extend('user_id', { table: 'orders', where: "id=? AND status='sent'", values: [o.id] }, g, o.period)), ...reward(o, await pricesOf(db)), close('paid')] : [close('rejected')]);
  return r.at(-1).rowsAffected ? { ok: true } : { error: 'Бұл төлем бұрын қаралған. Бетті жаңартыңыз.' };
}
/** What the administrator does: check the transfer in Kaspi, then open or refuse. */
export async function payAdmin({ db, method, path, body, q }) {
  const at = (m, p) => method === m && path === '/api/' + p;
  if (path === '/api/promos') return promoAdmin({ db, method, body });
  if (at('GET', 'orders')) {
    const list = await db.all(`SELECT ${SHOWN.split(',').map(c => c.startsWith('length') ? 'length(o.receipt)>0 receipt' : 'o.' + c).join(',')},u.name,u.email FROM orders o JOIN users u ON u.id=o.user_id WHERE o.status<>'open' ORDER BY CASE o.status WHEN 'sent' THEN 0 ELSE 1 END,o.sent DESC LIMIT 200`);
    return ok({ orders: list.map(tidy) });
  }
  if (at('POST', 'orders')) {
    const r = await decide(db, cut(body.id, 60), body.approve, body.note);
    return r.ok ? ok(r) : fail(r.error, 409);
  }
  if (at('GET', 'access')) return ok({ access: await openGrades(db, q('user')) });
  if (at('POST', 'access')) {
    const grades = pickGrades(body.grades), period = String(body.period), user = cut(body.user, 60);
    if (!grades.length || !isPeriod(period)) return fail('Сынып пен мерзімді таңдаңыз.');
    const r = await db.batch(grades.map(g => extend('id', { table: 'users', where: 'id=?', values: [user] }, g, period)));
    return r.every(x => x.rowsAffected) ? ok({ access: await openGrades(db, user) }) : fail('Аккаунт табылмады.', 404);
  }
  if (at('DELETE', 'access')) {
    const user = cut(body.user, 60);
    await db.run('DELETE FROM access WHERE user_id=? AND grade=?', user, Number(body.grade) || 0);
    return ok({ access: await openGrades(db, user) });
  }
  return null;
}
