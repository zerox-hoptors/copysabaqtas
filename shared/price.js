// The price list, in tenge for one grade. The server counts every sum from here, never from the page.
export const PRICES = { month: 1500, year: 3500 };
export const PERIODS = { month: '1 ай', year: '1 жыл' };
export const KASPI = '+77074548249';
export const GRADES = Array.from({ length: 11 }, (_, i) => i + 1);
/** Sorted grades without repeats or strangers. */
export const pickGrades = v => GRADES.filter(g => Array.isArray(v) && v.some(x => Number(x) === g));
export const total = (grades, period) => grades.length * PRICES[period];
