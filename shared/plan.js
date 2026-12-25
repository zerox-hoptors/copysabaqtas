// The school year of every subject: grade → subject → sections → topics. The second field of a topic holds its official objectives, one a line.
export const SUBJECTS = ['Қазақ тілі', 'Қазақ әдебиеті', 'Орыс тілі', 'Ағылшын тілі', 'Математика', 'Алгебра', 'Геометрия', 'Информатика', 'Қазақстан тарихы', 'Дүниежүзі тарихы', 'География', 'Биология', 'Химия', 'Физика', 'Жаратылыстану', 'Көркем еңбек',
  'Дүниетану', 'Музыка', 'Құқық негіздері', 'Кәсіпкерлік және бизнес негіздері', 'Конституция негіздері', 'Заң мен тәртіп', 'Графика және жобалау', 'Дене шынықтыру', 'Бейнелеу өнері', 'Бастапқы әскери даярлық', 'Жеке қауіпсіздік'];
/** First and last grade of every subject, so that a list can say where a missing one is taught. */
export const SPAN = [[1, 11], [2, 11], [2, 11], [3, 11], [1, 6], [7, 11], [7, 11], [1, 11], [5, 11], [5, 11], [7, 11], [7, 11], [7, 11], [7, 11], [1, 6], [1, 9], [1, 4], [1, 6], [9, 11], [10, 11], [5, 7], [8, 11], [10, 11], [1, 11], [1, 4], [10, 11], [5, 11]];
/** Practical and short courses are marked without section and term tests. */
const NO_TESTS = new Set([15, 17, 19, 20, 21, 22, 23, 24, 25, 26]);
export const hasTests = s => !NO_TESTS.has(s);
/** Informatics is marked by section tests alone. */
export const hasTerm = s => hasTests(s) && s !== 7;
const ID = /^(\d{1,2})-(\d{1,2})-([bt]?)(\d{1,3})$/;
/** Turns a course into lessons with steady ids: 7-13-5 is grade 7, subject 13, the sixth topic. */
export function lessonsOf(grade, course) {
  let n = 0;
  return course.sections.map(([term, name, topics]) => ({ term, name, lessons: topics.map(([topic, goals]) => ({ id: `${grade}-${course.s}-${n++}`, topic, goals: goals || '' })) }));
}
/** The БЖБ of a course, one to three a term by the number of its sections. A section of one lesson is tested with its neighbour;
 * informatics has two or three in every term, so there a long section is split. Ids: 8-13-b32 is term 3, test 2. */
export function testsOf(grade, course) {
  if (grade < 5 || !hasTests(course.s)) return [];
  const all = lessonsOf(grade, course), out = [];
  for (const term of new Set(all.map(s => s.term))) {
    const sections = all.filter(s => s.term === term), total = sections.reduce((n, s) => n + s.lessons.length, 0), split = course.s === 7;
    const parts = split ? sections.flatMap(s => s.lessons.map(l => ({ name: s.name, lessons: [l] }))) : sections, least = split ? 1 : Math.min(2, total);
    let best = null;
    const cut = (from, left, done) => {
      if (left === 1) { const g = [...done, parts.slice(from)], sizes = g.map(x => x.reduce((n, p) => n + p.lessons.length, 0)); if (sizes.some(n => n < least)) return; const cost = sizes.reduce((n, x) => n + x * x, 0); if (!best || cost < best.cost) best = { cost, g }; return }
      for (let i = from + 1; i <= parts.length - left + 1; i++) cut(i, left - 1, [...done, parts.slice(from, i)]);
    };
    for (let n = Math.min(parts.length, split && total < 6 ? 2 : 3); n && !best; n--) cut(0, n, []);
    best.g.forEach((g, i) => { const lessons = g.flatMap(p => p.lessons); out.push({ id: `${grade}-${course.s}-b${term}${i + 1}`, term, no: i + 1, name: [...new Set(g.map(p => p.name))].join('; '), lessons, last: lessons.at(-1).id }) });
  }
  return out;
}
/** What stands behind an id, or null. `kind`: '' a lesson, 'b' a section test, 't' a term test. */
export function find(book, id) {
  const m = ID.exec(String(id)); if (!m) return null;
  const grade = +m[1], course = book[grade]?.find(c => c.s === +m[2]); if (!course) return null;
  const sections = lessonsOf(grade, course), base = { id: m[0], grade, subject: SUBJECTS[course.s], course: course.name || SUBJECTS[course.s], kind: m[3] }, k = +m[4];
  // Whole items only: half an objective would mislead both the teacher and the AI.
  const fit = (list, sep, max) => { let s = ''; for (const x of new Set(list)) { if (!x) continue; const y = s ? s + sep + x : x; if (y.length > max) break; s = y } return s };
  const joined = list => ({ topic: fit(list.map(l => l.topic), '; ', 480), objective: fit(list.flatMap(l => l.goals.split('\n')), '\n', 3000) });
  if (m[3] === 'b') { const t = testsOf(grade, course).find(t => t.id === m[0]); return t ? { ...base, term: t.term, no: t.no, section: t.name, ...joined(t.lessons) } : null }
  if (m[3] === 't') { const list = sections.filter(s => s.term === k); return list.length ? { ...base, term: k, section: list.map(s => s.name).join('; ').slice(0, 300), ...joined(list.flatMap(s => s.lessons)) } : null }
  for (const s of sections) { const l = s.lessons.find(l => l.id === m[0]); if (l) return { ...base, term: s.term, section: s.name, topic: l.topic, objective: l.goals } }
  return null;
}
