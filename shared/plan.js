// The school year of every subject: grade → subject → sections → topics. Official learning objectives can be added to a topic as its second field.
export const SUBJECTS = ['Қазақ тілі', 'Қазақ әдебиеті', 'Орыс тілі', 'Ағылшын тілі', 'Математика', 'Алгебра', 'Геометрия', 'Информатика', 'Қазақстан тарихы', 'Дүниежүзі тарихы', 'География', 'Биология', 'Химия', 'Физика', 'Жаратылыстану', 'Көркем еңбек'];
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
  const joined = list => ({ topic: list.map(l => l.topic).join('; ').slice(0, 480), objective: [...new Set(list.flatMap(l => l.goals.split('\n')))].filter(Boolean).join('\n').slice(0, 1500) });
  if (m[3] === 'b') { const s = sections[k]; return s ? { ...base, term: s.term, section: s.name, ...joined(s.lessons) } : null }
  if (m[3] === 't') { const list = sections.filter(s => s.term === k); return list.length ? { ...base, term: k, section: list.map(s => s.name).join('; ').slice(0, 300), ...joined(list.flatMap(s => s.lessons)) } : null }
  for (const s of sections) { const l = s.lessons.find(l => l.id === m[0]); if (l) return { ...base, term: s.term, section: s.name, topic: l.topic, objective: l.goals } }
  return null;
}
