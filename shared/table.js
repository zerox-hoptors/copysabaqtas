// The teacher's weekly timetable: which class has which lesson and when. Topics come from the year plan (ҚТЖ) by date.
import { TERMS, yearOf } from './year.js';
import { SUBJECTS } from './plan.js';
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/, DAY = /^\d{4}-\d\d-\d\d$/;
const order = (a, b) => a.d - b.d || a.t.localeCompare(b.t) || a.g - b.g;
export const keyOf = x => `${x.g}|${x.l}|${x.s}`;
/** Checks what the browser sent; null when something is wrong. */
export function cleanTable(b) {
  if (!Array.isArray(b?.slots) || b.slots.length > 60) return null;
  const slots = [];
  for (const x of b.slots) {
    const d = Number(x?.d), g = Number(x?.g), s = Number(x?.s), t = String(x?.t || ''), l = String(x?.l || '').trim().toUpperCase().slice(0, 3);
    if (!Number.isInteger(d) || d < 0 || d > 5 || !Number.isInteger(g) || g < 1 || g > 11 || !Number.isInteger(s) || !SUBJECTS[s] || !TIME.test(t) || !/^[\p{L}\d]*$/u.test(l)) return null;
    if (!slots.some(y => y.d === d && y.t === t && keyOf(y) === keyOf({ g, l, s }))) slots.push({ d, t, g, l, s });
  }
  let terms = null;
  if (b.terms) { if (!goodTerms(b.terms)) return null; terms = b.terms.map(t => [t[0], t[1]]) }
  return { slots: slots.sort(order), terms };
}
export const goodTerms = t => Array.isArray(t) && t.length === 4 && t.every((x, i) => Array.isArray(x) && x.length === 2 && x.every(y => DAY.test(y) && !Number.isNaN(Date.parse(y))) && x[0] < x[1] && (Date.parse(x[1]) - Date.parse(x[0])) / 864e5 < 120 && (!i || t[i - 1][1] < x[0]));
/** Lessons on each weekday for one class. */
export const weekFor = (slots, key) => WEEKDAYS.map(d => slots.filter(x => x.d === d && keyOf(x) === key).length);
const WEEKDAYS = [0, 1, 2, 3, 4, 5];
export const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const at = iso => new Date(iso + 'T12:00:00Z');
export const weekday = iso => (at(iso).getUTCDay() + 6) % 7;
export const shift = (iso, n) => { const d = at(iso); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10) };
/** Which term and which week of it a day belongs to; in the holidays, the term that comes next. */
export function termAt(iso, terms = TERMS) {
  const i = terms.findIndex(t => iso <= t[1]); if (i < 0) return null;
  const on = iso >= terms[i][0], from = terms[i][0], monday = shift(from, -weekday(from));
  return { term: i + 1, on, from, to: terms[i][1], week: on ? Math.floor((at(iso) - at(monday)) / 6048e5) + 1 : 0, weeks: Math.floor((at(terms[i][1]) - at(monday)) / 6048e5) + 1 };
}
/** Every lesson of a course as a list by date, with the year plan row it belongs to. */
export function byDate(grade, course, week, terms = TERMS) {
  return yearOf(grade, course, week, terms).flatMap((t, k) => t.rows.flatMap(r => r.dates.map(date => ({ date, term: k + 1, row: r }))));
}
/** The lessons of one day, in order; `plans` holds the courses of each grade. */
export function lessonsOn(iso, slots, plans, terms = TERMS) {
  const seen = new Map(), memo = new Map(), d = weekday(iso);
  return slots.filter(x => x.d === d).sort(order).map(slot => {
    const key = keyOf(slot), course = plans[slot.g]?.find(c => c.s === slot.s), n = seen.get(key) || 0; seen.set(key, n + 1);
    if (!course) return { slot, row: null };
    if (!memo.has(key)) memo.set(key, byDate(slot.g, course, weekFor(slots, key), terms).filter(x => x.date === iso));
    return { slot, row: memo.get(key)[n]?.row || null };
  });
}
