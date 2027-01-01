// A ready БЖБ, ТЖБ or interim test on paper: the form with its tables, then the tasks, the marks and the answers. Both variants go into one file.
import { examPaper } from '../shared/docs.js';
import type { Exam } from '../shared/exam.js';
import { turned } from '../shared/words.js';
import { lang, say } from './lang';

/** The test in the language of the site. Papers of Russian and English keep their own language. */
export const examIn = (e: Exam): Exam => {
  if (lang === 'kk') return e;
  const x = turned(e, say);
  // A criterion that has no translated form yet is shown by its goal, which always has one.
  return { ...x, lang: e.lang === 'kk' ? lang : e.lang, tasks: x.tasks.map((t, i) => t.criterion === e.tasks[i].criterion && t.objective !== e.tasks[i].objective ? { ...t, criterion: t.objective.replace(/^[\d.]+\s*/, '').replace(/^./, c => c.toUpperCase()) } : t) };
};
export const nameOf = (e: Exam) => `${say(e.kind)}${e.l.no ? ' №' + e.l.no : ''}. ${e.l.course}, ${say(e.l.grade + '-сынып')}, ${e.l.kind === 't' ? say(e.l.term + '-тоқсан') : e.l.section}`;
/** `pupil` leaves only what is handed out. */
export const examMd = (list: Exam[], pupil: boolean) => list.map((e, i) => examPaper(e, { variant: i + 1, pupil })).join('\n\n[[бет]]\n\n');
