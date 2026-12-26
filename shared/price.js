// The first price list, in tenge for one grade; the administrator may set another one on the site. The server counts every sum from here, never from the page.
export const PRICES = { month: 700, year: 1200 };
export const PERIODS = { month: '1 ай', year: '1 жыл' };
export const KASPI = '+77074548249';
export const GRADES = Array.from({ length: 11 }, (_, i) => i + 1);
/** Sorted grades without repeats or strangers. */
export const pickGrades = v => GRADES.filter(g => Array.isArray(v) && v.some(x => Number(x) === g));
export const total = (grades, period, prices = PRICES) => grades.length * prices[period];
/** The sum after a promo code, in whole tenge. */
export const less = (sum, percent) => Math.round(sum * (100 - percent) / 100);
/** Whether a promo code suits the chosen grades and term. */
export const fits = (promo, grades, period) => (!promo.period || promo.period === period) && (!promo.grades || grades.length <= promo.grades);
export const promoScope = p => `${p.period ? PERIODS[p.period] : '1 ай не 1 жыл'}, ${p.grades ? p.grades + ' сыныпқа дейін' : 'кез келген сынып'}`;
export const promoText = p => `${p.percent === 100 ? 'тегін' : p.percent + ' % жеңілдік'}, ${promoScope(p)}`;
