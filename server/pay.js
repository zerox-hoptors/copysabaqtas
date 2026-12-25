// Subscription by grade. A Kaspi transfer cannot be checked by the site itself: the teacher sends word, the administrator confirms.
import { cut, fail, ok } from './live.js';
import { PRICES, pickGrades, total } from '../shared/price.js';

const RECEIPT = /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, SHOWN = 'id,code,grades,period,amount,payer,status,note,created,sent,decided,length(receipt)>0 receipt';
const isPeriod = p => Object.hasOwn(PRICES, p);
const tidy = o => o && { ...o, grades: JSON.parse(o.grades) };
/** Open grades with the day each one ends. */
export async function openGrades(db, user) {
  return Object.fromEntries((await db.all('SELECT grade,until FROM access WHERE user_id=? AND until>?', user, Date.now())).map(a => [a.grade, a.until]));
}
export async function mayOpen(db, user, grade) {
  return user.role === 'admin' || Boolean(await db.first('SELECT 1 yes FROM access WHERE user_id=? AND grade=? AND until>?', user.id, grade, Date.now()));
}
// New time is added after the time already paid for. SQL counts it, so two confirmations can never lose a month.
const extend = (from, args, grade, period) => {
  const now = Date.now(), step = period === 'year' ? '+1 year' : '+1 month', add = `CAST(strftime('%s', ? / 1000, 'unixepoch', '${step}') AS INTEGER) * 1000`;
  return [`INSERT INTO access(user_id,grade,until) SELECT ${from}, ?, ${add} FROM ${args.table} WHERE ${args.where}
    ON CONFLICT(user_id,grade) DO UPDATE SET until=CAST(strftime('%s', MAX(until, ?) / 1000, 'unixepoch', '${step}') AS INTEGER) * 1000`, grade, now, ...args.values, now];
};

/** What a signed-in teacher does: choose grades, pay, tell about it. */
export async function payTeacher({ db, method, path, body, q, user, allow }) {
  const at = (m, p) => method === m && path === '/api/' + p;
  if (at('GET', 'plan')) {
    const orders = (await db.all(`SELECT ${SHOWN} FROM orders WHERE user_id=? ORDER BY created DESC LIMIT 20`, user.id)).map(tidy);
    return ok({ access: await openGrades(db, user.id), orders });
  }
  if (at('POST', 'plan')) {
    const grades = pickGrades(body.grades), period = String(body.period);
    if (!grades.length || !isPeriod(period)) return fail('Сынып пен мерзімді таңдаңыз.');
    if (!await allow('order:' + user.id, 30, 3_600_000)) return fail('Тым көп әрекет жасалды. Бір сағаттан кейін қайталаңыз.', 429);
    const id = crypto.randomUUID(), now = Date.now(), code = 'T' + String(crypto.getRandomValues(new Uint32Array(1))[0] % 900_000 + 100_000);
    // An order that was never paid gives way to the new choice.
    await db.batch([
      ["DELETE FROM orders WHERE user_id=? AND status='open'", user.id],
      ["INSERT INTO orders(id,user_id,code,grades,period,amount,payer,receipt,status,note,created,sent,decided) VALUES(?,?,?,?,?,?,'','','open','',?,0,0)", id, user.id, code, JSON.stringify(grades), period, total(grades, period), now],
    ]);
    return ok({ order: tidy(await db.first(`SELECT ${SHOWN} FROM orders WHERE id=?`, id)) });
  }
  if (at('POST', 'paid')) {
    const payer = cut(body.payer, 100), receipt = String(body.receipt || '');
    if (payer.length < 2) return fail('Каспиде ақша кімнің атынан жіберілгенін жазыңыз.');
    if (receipt && (receipt.length > 700_000 || !RECEIPT.test(receipt))) return fail('Чек суреті JPG, PNG немесе WEBP болуы керек.');
    const r = await db.run("UPDATE orders SET status='sent',payer=?,receipt=?,sent=? WHERE id=? AND user_id=? AND status='open'", payer, receipt, Date.now(), cut(body.id, 60), user.id);
    return r.rowsAffected ? ok({ ok: true }) : fail('Бұл тапсырыс жабылған. Бетті жаңартыңыз.', 409);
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

/** What the administrator does: check the transfer in Kaspi, then open or refuse. */
export async function payAdmin({ db, method, path, body, q }) {
  const at = (m, p) => method === m && path === '/api/' + p;
  if (at('GET', 'orders')) {
    const list = await db.all(`SELECT ${SHOWN.split(',').map(c => c.startsWith('length') ? 'length(o.receipt)>0 receipt' : 'o.' + c).join(',')},u.name,u.email FROM orders o JOIN users u ON u.id=o.user_id WHERE o.status<>'open' ORDER BY CASE o.status WHEN 'sent' THEN 0 ELSE 1 END,o.sent DESC LIMIT 200`);
    return ok({ orders: list.map(tidy) });
  }
  if (at('POST', 'orders')) {
    const o = await db.first('SELECT * FROM orders WHERE id=?', cut(body.id, 60));
    if (!o || o.status !== 'sent') return fail('Бұл төлем бұрын қаралған. Бетті жаңартыңыз.', 409);
    const now = Date.now(), close = s => ["UPDATE orders SET status=?,note=?,decided=? WHERE id=? AND status='sent'", s, cut(body.note, 300), now, o.id];
    // Everything happens in one step and only while the order still waits, so a second press adds nothing.
    const r = await db.batch(body.approve ? [...JSON.parse(o.grades).map(g => extend('user_id', { table: 'orders', where: "id=? AND status='sent'", values: [o.id] }, g, o.period)), close('paid')] : [close('rejected')]);
    return r.at(-1).rowsAffected ? ok({ ok: true }) : fail('Бұл төлем бұрын қаралған. Бетті жаңартыңыз.', 409);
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
