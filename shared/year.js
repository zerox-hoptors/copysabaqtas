// ҚТЖ, the calendar-thematic plan: the official topics of a course laid out over the real days of the school year. No AI here.
import { hasTests, lessonsOf } from './plan.js';
/** Terms of 2026–2027 (order №213-НҚ of 29.07.2026); a teacher can change them. */
export const TERMS = [['2026-09-01', '2026-10-25'], ['2026-11-02', '2026-12-27'], ['2027-01-11', '2027-03-21'], ['2027-03-29', '2027-05-25']];
/** Days off inside the terms, by the law on holidays; the Mondays after 1 and 9 May 2027 are off because those fall on a weekend. */
const OFF = new Set(['2026-12-16', '2027-03-08', '2027-03-15', '2027-05-01', '2027-05-03', '2027-05-07', '2027-05-09', '2027-05-10']);
const FIRST = ['2027-02-08', '2027-02-14'];
export const WEEK = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб'];
/** A usual timetable for so many hours a week. */
export const weekOf = h => ({ 1: [0, 1, 0, 0, 0, 0], 2: [0, 1, 0, 1, 0, 0], 3: [1, 0, 1, 0, 1, 0], 4: [1, 1, 0, 1, 1, 0], 5: [1, 1, 1, 1, 1, 0], 6: [2, 1, 1, 1, 1, 0] })[Math.max(1, Math.min(6, Math.ceil(h)))];
/** Every lesson day of a term, a day with two lessons stands twice. */
export function days([from, to], week, grade) {
  const out = [], end = new Date(to + 'T12:00:00Z');
  for (const d = new Date(from + 'T12:00:00Z'); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10); if (OFF.has(iso) || (grade === 1 && iso >= FIRST[0] && iso <= FIRST[1])) continue;
    for (let i = 0; i < (week[(d.getUTCDay() + 6) % 7] || 0); i++) out.push(iso);
  }
  return out;
}
const weight = g => new Set(g.lessons.flatMap(l => l.goals.split('\n')).filter(Boolean)).size + g.lessons.length;
/** Puts the lessons of a term into exactly `hours` hours: neighbours share an hour when there are too many, the richest get more when there are too few. */
export function fit(lessons, hours) {
  const rows = lessons.map(l => ({ section: l.section, lessons: [l], hours: 1 }));
  while (rows.length > Math.max(1, hours)) {
    let at = -1, best = Infinity;
    for (let i = 1; i < rows.length; i++) { const w = weight(rows[i - 1]) + weight(rows[i]) + (rows[i].section === rows[i - 1].section ? 0 : 1000); if (w < best) { best = w; at = i } }
    rows[at - 1] = { ...rows[at - 1], lessons: [...rows[at - 1].lessons, ...rows[at].lessons] }; rows.splice(at, 1);
  }
  for (let left = hours - rows.length; left > 0; left--) rows.reduce((a, b) => weight(b) / b.hours > weight(a) / a.hours ? b : a).hours++;
  return rows;
}
/** The whole year: four lists of rows with their dates. */
export function yearOf(grade, course, week, terms = TERMS) {
  const all = lessonsOf(grade, course).map((s, i) => ({ ...s, i })), used = new Set(all.map(s => s.term)), tests = hasTests(course.s);
  // Half an hour a week means a lesson every second week; a course of one term is simply taught every week of it.
  const step = course.h < 1 && used.size > 1 ? Math.round(1 / course.h) : 1;
  return terms.map((t, k) => {
    const sections = all.filter(s => s.term === k + 1), dates = sections.length ? days(t, week, grade).filter((_, i) => i % step === 0) : [], hours = dates.length;
    if (!hours) return { hours: 0, rows: [] };
    const exam = tests && grade >= 2 && hours > 1, rows = fit(sections.flatMap(s => s.lessons.map(l => ({ ...l, section: s.name }))), hours - (exam ? 1 : 0));
    const notes = new Map(), last = name => { for (let i = rows.length - 1; i >= 0; i--) if (rows[i].lessons.some(l => l.section === name)) return i; return 0 };
    if (tests && grade >= 5) {
      // One section test for each weekly hour, three at most; small sections are tested together with the next one.
      const names = [...new Set(sections.map(s => s.name))], n = Math.min(names.length, course.h >= 3 ? 3 : course.h >= 2 ? 2 : 1), ends = [...new Set(names.map(last))].sort((a, b) => a - b);
      const picked = new Set([ends.at(-1)]); for (let i = 1; i < n; i++) { const want = rows.length * i / n; const free = ends.filter(e => !picked.has(e)); if (free.length) picked.add(free.reduce((a, b) => Math.abs(b - want) < Math.abs(a - want) ? b : a)) }
      [...picked].sort((a, b) => a - b).forEach((r, i) => notes.set(r, `БЖБ №${i + 1}`));
    }
    let at = 0; const take = n => dates.slice(at, at += n);
    const out = rows.map((r, i) => ({ section: [...new Set(r.lessons.map(l => l.section))].join('; '), topic: r.lessons.map(l => l.topic).join('; '), goals: [...new Set(r.lessons.flatMap(l => l.goals.split('\n')).filter(Boolean))].join('\n'), hours: r.hours, dates: take(r.hours), note: notes.get(i) || '', ids: r.lessons.map(l => l.id) }));
    if (exam) {
      const row = { section: out.at(-1).section, topic: grade >= 5 ? 'Тоқсандық жиынтық бағалау' : 'Аралық бағалау', goals: '', hours: 1, dates: [], note: grade >= 5 ? 'ТЖБ' : 'Аралық бағалау', ids: [`${grade}-${course.s}-t${k + 1}`] };
      // The term test is written one lesson before the last, so that the work can still be discussed.
      const end = out.at(-1), cut = out.length > 1 && end.hours === 1 && !end.note ? out.length - 1 : out.length; out.splice(cut, 0, row);
      at = 0; for (const r of out) r.dates = take(r.hours);
    }
    return { hours, rows: out };
  });
}
const short = iso => iso.slice(8) + '.' + iso.slice(5, 7), cell = s => String(s).replace(/\|/g, '／').replace(/\s*\n+\s*/g, '<br>') || ' ';
export function yearDoc(o, terms) {
  const row = r => '| ' + r.map(cell).join(' | ') + ' |', total = terms.reduce((n, t) => n + t.hours, 0); let n = 0;
  return [o.school || '______________________________', '', '# Күнтізбелік-тақырыптық жоспар', '', `Пән: ${o.subject}`, '', `Сынып: ${o.grade}`, '', `Педагог: ${o.teacher || '______________________'}`, '', `Аптасына: ${o.week} сағат. Жылына: ${total} сағат`, '',
    ...terms.flatMap((t, q) => { let old = ''; return !t.rows.length ? [] : [`## ${q + 1}-тоқсан (${t.hours} сағат)`, '', row(['№', 'Бөлім / Ауыспалы тақырып', 'Сабақтың тақырыбы', 'Оқу мақсаттары', 'Сағат саны', 'Мерзімі', 'Ескертпе']), row(Array(7).fill('---')),
      ...t.rows.map(r => { const s = r.section === old ? '〃' : r.section; old = r.section; return row([++n, s, r.topic, r.goals || '–', r.hours, [...new Set(r.dates)].map(short).join(', '), r.note]) }), ''] })].join('\n');
}
