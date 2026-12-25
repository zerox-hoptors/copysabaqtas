// Olympiad training: every grade has its own subjects, each with a few sets of ten questions.
const JUNIOR = { math: 'Математика', logic: 'Логика', kaz: 'Қазақ тілі', world: 'Дүниетану', eng: 'Ағылшын тілі' };
const MIDDLE = { math: 'Математика', logic: 'Логика', kaz: 'Қазақ тілі', rus: 'Орыс тілі', eng: 'Ағылшын тілі', hist: 'Қазақстан тарихы', sci: 'Жаратылыстану', info: 'Информатика' };
const SENIOR = { math: 'Математика', phys: 'Физика', chem: 'Химия', bio: 'Биология', geo: 'География', info: 'Информатика', hist: 'Қазақстан тарихы', kaz: 'Қазақ тілі', rus: 'Орыс тілі', eng: 'Ағылшын тілі' };
export const SETS = 4;
export const olympOf = grade => grade < 5 ? JUNIOR : grade < 7 ? MIDDLE : SENIOR;
export const olympId = (grade, s, v) => `o${grade}-${s}-${v}`;
export function olympSet(id) {
  const m = /^o(\d{1,2})-([a-z]+)-(\d)$/.exec(String(id)); if (!m) return null;
  const grade = +m[1], v = +m[3], list = olympOf(grade);
  return grade >= 1 && grade <= 11 && v >= 1 && v <= SETS && Object.hasOwn(list, m[2]) ? { id: olympId(grade, m[2], v), grade, v, name: list[m[2]], part: 'one' } : null;
}
