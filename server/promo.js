// Promo codes: the administrator makes them, a teacher types one before paying.
import { cut, fail, ok } from './live.js';
import { PRICES, fits, promoScope } from '../shared/price.js';

const DAY = 86_400_000;
export const codeOf = v => cut(v, 40).toUpperCase().replace(/\s+/g, '');
// A code is spent by orders that were paid or sent. An unpaid one keeps its place for a day. Orders older than the code belong to a deleted one with the same name.
const TAKEN = "(SELECT COUNT(*) FROM orders o WHERE o.promo=p.code AND o.created>=p.created AND (o.status IN ('sent','paid') OR (o.status='open' AND o.created>? AND o.user_id<>?)))";
const MINE = "EXISTS(SELECT 1 FROM orders o WHERE o.promo=p.code AND o.created>=p.created AND o.status IN ('sent','paid') AND o.user_id=?)";
/** The condition for the statement that saves an order, so two presses at once cannot spend one place twice. */
export const mayUse = (code, user) => [`EXISTS(SELECT 1 FROM promos p WHERE p.code=? AND (p.until=0 OR p.until>?) AND (p.uses=0 OR p.uses>${TAKEN}) AND NOT ${MINE})`, code, Date.now(), Date.now() - DAY, user, user];
/** The code with its terms, or the reason why it does not work. */
export async function findPromo(db, user, value) {
  const now = Date.now(), p = await db.first(`SELECT code,percent,period,grades,until,uses,${TAKEN} taken,${MINE} mine FROM promos p WHERE p.code=?`, now - DAY, user, user, codeOf(value));
  if (!p) return { error: 'Мұндай промокод жоқ. Әріптерін тексеріңіз.' };
  if (p.until && p.until <= now) return { error: 'Бұл промокодтың мерзімі өтіп кеткен.' };
  if (p.mine) return { error: 'Бұл промокодты қолданып қойғансыз. Бір код бір адамға бір рет жарайды.' };
  if (p.uses && p.taken >= p.uses) return { error: 'Бұл промокод таусылған.' };
  return { promo: { code: p.code, percent: p.percent, period: p.period, grades: p.grades } };
}
export const misfit = (promo, grades, period) => fits(promo, grades, period) ? '' : `Бұл код тек мынаған жарайды: ${promoScope(promo)}.`;

export async function promoAdmin({ db, method, body }) {
  if (method === 'GET') return ok({ promos: await db.all(`SELECT code,percent,period,grades,until,uses,created,(SELECT COUNT(*) FROM orders o WHERE o.promo=p.code AND o.created>=p.created AND o.status='paid') used FROM promos p ORDER BY created DESC`) });
  if (method === 'POST') {
    const code = codeOf(body.code), n = v => Math.round(Number(v)) || 0, percent = n(body.percent), uses = n(body.uses), grades = n(body.grades), period = Object.hasOwn(PRICES, String(body.period)) ? body.period : '';
    if (!/^[\p{L}\d_-]{3,20}$/u.test(code)) return fail('Код 3–20 таңба: әріп, сан, сызықша.');
    if (percent < 1 || percent > 100) return fail('Жеңілдік 1–100 % аралығында болсын.');
    if (uses < 0 || uses > 100_000 || grades < 0 || grades > 11) return fail('Адам саны мен сынып санын тексеріңіз.');
    // The code works to the end of the chosen day in Kazakhstan.
    const until = body.until ? Date.parse(`${cut(body.until, 10)}T23:59:59+05:00`) : 0;
    if (Number.isNaN(until) || (until && until < Date.now())) return fail('Соңғы күні бүгіннен ерте болмасын.');
    const r = await db.run('INSERT INTO promos(code,percent,period,grades,uses,until,created) VALUES(?,?,?,?,?,?,?) ON CONFLICT(code) DO NOTHING', code, percent, period, grades, uses, until, Date.now());
    return r.rowsAffected ? ok({ ok: true, code }) : fail('Мұндай промокод бар. Басқа ат ойлаңыз.', 409);
  }
  if (method === 'DELETE') return (await db.run('DELETE FROM promos WHERE code=?', codeOf(body.code))).rowsAffected ? ok({ ok: true }) : fail('Промокод табылмады.', 404);
  return fail('Табылмады.', 404);
}
