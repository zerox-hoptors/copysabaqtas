import { ownSubjects, useApp } from './api';
import { useEffect, useMemo, useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { GRADES } from '../shared/price.js';
import { weekOf, type YearRow } from '../shared/year.js';
import { byDate, isoOf, termAt, weekday } from '../shared/table.js';
import type { Course } from '../shared/plan.js';
import { SPAN, SUBJECTS } from '../shared/plan.js';
import { title, usePlan } from './plans';

export const DAYS = ['Дүйсенбі', 'Сейсенбі', 'Сәрсенбі', 'Бейсенбі', 'Жұма', 'Сенбі', 'Жексенбі'];
export const SHORT = ['Дс', 'Сс', 'Ср', 'Бс', 'Жм', 'Сб', 'Жс'];
const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
export const dayName = (iso: string) => `${+iso.slice(8)} ${MONTHS[+iso.slice(5, 7) - 1]}`;
export const termLine = (iso: string, terms?: [string, string][]) => { const t = termAt(iso, terms); return !t ? 'Жазғы демалыс' : t.on ? `${t.term}-тоқсан, ${t.week}-апта` : `Демалыс. ${t.term}-тоқсан ${dayName(t.from)} күні басталады` };
/** The time now; a new value every `step` milliseconds. */
export function useNow(step = 1000) { const [d, set] = useState(() => new Date()); useEffect(() => { const t = setInterval(() => set(new Date()), step); return () => clearInterval(t) }, [step]); return d }

/** The school clock on the wall, showing the real time. */
export function Clock({ className = '' }: { className?: string }) {
  const d = useNow(), s = d.getSeconds(), m = d.getMinutes() + s / 60, h = d.getHours() % 12 + m / 60;
  return <svg className={'clock ' + className} viewBox="-110 -110 220 220" role="img" aria-label={`Қазір сағат ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`}>
    <circle r="106" className="rim" /><circle r="98" className="face" />
    {Array.from({ length: 60 }, (_, i) => <path key={i} transform={`rotate(${i * 6})`} className={i % 5 ? 'min' : 'hour'} d={i % 5 ? 'M0-92v7' : 'M0-92v20'} />)}
    <path className="hand h" transform={`rotate(${h * 30})`} d="M-5 14L-4-52H4L5 14Z" /><path className="hand m" transform={`rotate(${m * 6})`} d="M-4 16L-3-80H3L4 16Z" /><path className="hand s" transform={`rotate(${(d.getMinutes() * 60 + s) * 6})`} d="M-1.6 24L-1-86H1L1.6 24Z" /><circle r="6.5" className="pin" /></svg>;
}
export const rowLink = (r: YearRow) => '#/lesson/' + r.ids[0];

/** The subjects of a grade; those taught in other grades stay in the list, and choosing one goes to the nearest grade that has it. */
export const elsewhere = (grade: number) => SUBJECTS.map((name, s) => ({ name, s, from: SPAN[s][0], to: SPAN[s][1] })).filter(x => grade < x.from || grade > x.to).map(x => ({ ...x, near: grade < x.from ? x.from : x.to }));
export function CourseSelect({ grade, plan, value, pick }: { grade: number; plan: Course[] | null; value?: number; pick: (grade: number, s: string) => void }) {
  const rest = elsewhere(grade), own = ownSubjects(useApp().user), mine = plan?.filter(c => own.includes(SUBJECTS[c.s])) || [], item = (c: Course) => <option key={c.s} value={c.s}>{title(c)}</option>;
  return <select value={value === undefined ? '' : String(value)} onChange={e => { const far = rest.find(x => String(x.s) === e.target.value); pick(far ? far.near : grade, e.target.value) }}>
    {mine.length > 0 && <optgroup label="Менің пәндерім">{mine.map(item)}</optgroup>}
    <optgroup label={`${grade}-сыныптың пәндері`}>{plan?.filter(c => !mine.includes(c)).map(item)}</optgroup>
    <optgroup label="Басқа сыныптарда">{rest.map(x => <option key={x.s} value={x.s}>{x.name} ({x.from === x.to ? x.from : `${x.from}–${x.to}`}-сынып)</option>)}</optgroup></select>;
}

/** What the official programme has for any class around today. Open to everyone. */
export function WeekBoard({ first = 5 }: { first?: number }) {
  const own = ownSubjects(useApp().user);
  const [grade, setGrade] = useState(first), [s, setS] = useState(''), plan = usePlan(grade), course = plan?.find(c => String(c.s) === s) || plan?.find(c => own.includes(SUBJECTS[c.s])) || plan?.[0], today = isoOf(new Date());
  const list = useMemo(() => { if (!course) return []; const all = byDate(grade, course, weekOf(course.h)), i = all.findIndex(x => x.date >= today); return i < 0 ? all.slice(-4) : all.slice(i, i + 4) }, [grade, course, today]);
  return <section className="flap" aria-label="Жақын сабақтар">
    <header><label><span className="vh">Сынып</span><select value={grade} onChange={e => setGrade(+e.target.value)}>{GRADES.map(g => <option key={g} value={g}>{g}-сынып</option>)}</select></label><label className="grow"><span className="vh">Пән</span><CourseSelect grade={grade} plan={plan} value={course?.s} pick={(g, x) => { setGrade(g); setS(x) }} /></label></header>
    <ol>{list.map((x, i) => <li key={x.date + i}><a href={rowLink(x.row)}><time dateTime={x.date}><b>{x.date.slice(8)}.{x.date.slice(5, 7)}</b>{x.date === today ? 'бүгін' : SHORT[weekday(x.date)]}</time><span>{x.row.topic}<small>{x.row.note || x.row.section}</small></span><ArrowRight size={20} /></a></li>)}{!list.length && Array.from({ length: 4 }, (_, i) => <li key={i} className="blank" />)}</ol>
    <footer>{course && <a href={`#/year/${grade}/${course.s}`}>Жылдық жоспарын (ҚТЖ) ашу</a>}</footer></section>;
}
