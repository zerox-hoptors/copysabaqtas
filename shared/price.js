// The first price list, in tenge for one grade; the administrator may set another one on the site. The server counts every sum from here, never from the page.
export const PRICES = { month: 700, year: 1200 };
export const PERIODS = { month: '1 ай', year: '1 жыл' };
export const KASPI = '+77074548249';
export const GRADES = Array.from({ length: 11 }, (_, i) => i + 1);
/** Sorted grades without repeats or strangers. */
export const pickGrades = v => GRADES.filter(g => Array.isArray(v) && v.some(x => Number(x) === g));
/** Rows of the price table: every grade, and all of them together. */
export const ROWS = [...GRADES.map(String), 'all'];
/** The whole table. `base` is the usual price, `sale` the lower one (0: none) and `until` its last moment (0: no end). A bundle without a base price is counted grade by grade. */
export const tariffOf = (saved, prices = PRICES) => Object.fromEntries(Object.keys(PERIODS).map(p => [p, Object.fromEntries(ROWS.map(k => [k, { base: k === 'all' ? 0 : prices[p], sale: 0, until: 0, ...saved?.[p]?.[k] }]))]));
/** What a row costs at this moment. */
export const costOf = (row, now = Date.now()) => { const on = row.sale > 0 && row.sale < row.base && (!row.until || row.until > now); return { full: row.base, sum: on ? row.sale : row.base, percent: on ? Math.max(1, Math.round((1 - row.sale / row.base) * 100)) : 0, until: on ? row.until : 0 } };
/** The price of the chosen grades: the usual sum and the one to pay. All grades together never cost more than one by one. */
export function total(grades, period, tariff, now = Date.now()) {
  const one = grades.map(g => costOf(tariff[period][g], now)), full = one.reduce((n, x) => n + x.full, 0), sum = one.reduce((n, x) => n + x.sum, 0), all = costOf(tariff[period].all, now);
  return grades.length === GRADES.length && all.full && all.sum < sum ? { full, sum: all.sum } : { full, sum };
}
/** The sum after a promo code, in whole tenge. */
export const less = (sum, percent) => Math.round(sum * (100 - percent) / 100);
/** Whether a promo code suits the chosen grades and term. */
export const fits = (promo, grades, period) => (!promo.period || promo.period === period) && (!promo.grades || grades.length <= promo.grades);
export const promoScope = p => `${p.period ? PERIODS[p.period] : '1 ай не 1 жыл'}, ${p.grades ? p.grades + ' сыныпқа дейін' : 'кез келген сынып'}`;
export const promoText = p => `${p.percent === 100 ? 'тегін' : p.percent + ' % жеңілдік'}, ${promoScope(p)}`;
