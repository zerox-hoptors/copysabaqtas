// The school year of every subject: grade → subject → sections → topics. The second field of a topic holds its official objectives, one a line.
export const SUBJECTS = ['Қазақ тілі', 'Қазақ әдебиеті', 'Орыс тілі', 'Ағылшын тілі', 'Математика', 'Алгебра', 'Геометрия', 'Информатика', 'Қазақстан тарихы', 'Дүниежүзі тарихы', 'География', 'Биология', 'Химия', 'Физика', 'Жаратылыстану', 'Көркем еңбек',
  'Дүниетану', 'Музыка', 'Құқық негіздері', 'Кәсіпкерлік және бизнес негіздері', 'Конституция негіздері', 'Заң мен тәртіп', 'Графика және жобалау', 'Дене шынықтыру', 'Бейнелеу өнері'];
/** Practical and short courses are marked without section and term tests. */
const NO_TESTS = new Set([15, 17, 19, 20, 21, 22, 23, 24]);
export const hasTests = s => !NO_TESTS.has(s);
const ID = /^(\d{1,2})-(\d{1,2})-([bt]?)(\d{1,3})$/;
/** Turns a course into lessons with steady ids: 7-13-5 is grade 7, subject 13, the sixth topic. */
export function lessonsOf(grade, course) {
  let n = 0;
  return course.sections.map(([term, name, topics], i) => ({ term, name, key: `${grade}-${course.s}-b${i}`, lessons: topics.map(([topic, goals]) => ({ id: `${grade}-${course.s}-${n++}`, topic, goals: goals || '' })) }));
}
/** What stands behind an id, or null. `kind`: '' a lesson, 'b' a section test, 't' a term test. */
export function find(book, id) {
  const m = ID.exec(String(id)); if (!m) return null;
  const grade = +m[1], course = book[grade]?.find(c => c.s === +m[2]); if (!course) return null;
  const sections = lessonsOf(grade, course), base = { id: m[0], grade, subject: SUBJECTS[course.s], course: course.name || SUBJECTS[course.s], kind: m[3] }, k = +m[4];
  // Whole items only: half an objective would mislead both the teacher and the AI.
  const fit = (list, sep, max) => { let s = ''; for (const x of new Set(list)) { if (!x) continue; const y = s ? s + sep + x : x; if (y.length > max) break; s = y } return s };
  const joined = list => ({ topic: fit(list.map(l => l.topic), '; ', 480), objective: fit(list.flatMap(l => l.goals.split('\n')), '\n', 3000) });
  if (m[3] === 'b') { const s = sections[k]; return s ? { ...base, term: s.term, section: s.name, ...joined(s.lessons) } : null }
  if (m[3] === 't') { const list = sections.filter(s => s.term === k); return list.length ? { ...base, term: k, section: list.map(s => s.name).join('; ').slice(0, 300), ...joined(list.flatMap(s => s.lessons)) } : null }
  for (const s of sections) { const l = s.lessons.find(l => l.id === m[0]); if (l) return { ...base, term: s.term, section: s.name, topic: l.topic, objective: l.goals } }
  return null;
}
