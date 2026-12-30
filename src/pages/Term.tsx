import { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { lessonsOf } from '../../shared/plan.js';
import { GRADES } from '../../shared/price.js';
import { isoOf, termAt } from '../../shared/table.js';
import { ownSubjects, SUBJECTS, useApp } from '../api';
import { dayName } from '../board';
import { title, usePlan } from '../plans';
import { Spin } from '../ui';

/** The shortest way to the lesson plans of the term that goes on now or comes next: a grade, a subject, the file. */
export function TermStrip({ terms }: { terms?: [string, string][] }) {
  const { user } = useApp(), kept = Number(localStorage.getItem('grade')), [grade, setGrade] = useState(GRADES.includes(kept) ? kept : 0), t = termAt(isoOf(new Date()), terms);
  if (!t) return null;
  return <section className="term"><div className="band"><h2>{`${t.term}-тоқсанның дайын ҚМЖ-лары`}</h2>
    <p>{t.on ? `Қазір ${t.week}-апта.` : `Тоқсан ${dayName(t.from)} күні басталады.`} Сынып пен пәнді таңдаңыз, бүкіл тоқсанның ҚМЖ-сы бір Word файлы болып тегін жүктеледі.</p>
    <div className="gradebar" role="group" aria-label="Сынып">{GRADES.map(g => <button key={g} aria-pressed={g === grade} aria-label={`${g}-сынып`} onClick={() => { localStorage.setItem('grade', String(g)); setGrade(g) }}>{g}</button>)}<span>сынып</span></div>
    {grade > 0 && <Courses grade={grade} term={t.term} own={ownSubjects(user)} />}</div></section>;
}
function Courses({ grade, term, own }: { grade: number; term: number; own: string[] }) {
  const plan = usePlan(grade); if (!plan) return <Spin />;
  const list = plan.map(c => ({ c, mine: own.includes(SUBJECTS[c.s]), n: lessonsOf(grade, c).filter(x => x.term === term).reduce((n, x) => n + x.lessons.length, 0) })).filter(x => x.n).sort((a, b) => Number(b.mine) - Number(a.mine));
  return <ul>{list.map(({ c, n, mine }) => <li key={c.s}><a className={mine ? 'own' : ''} href={`#/lessons/${grade}/${c.s}/${term}`}><b>{title(c)}</b><span>{`${n} сабақ`}</span><ArrowRight size={18} /></a></li>)}</ul>;
}
