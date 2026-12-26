import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Printer } from 'lucide-react';
import { GRADES } from '../../shared/price.js';
import { goodTerms, keyOf, weekFor, type Terms } from '../../shared/table.js';
import { TERMS, WEEK, weekOf, yearDoc, yearOf } from '../../shared/year.js';
import { go, SUBJECTS, ownSubjects, useApp } from '../api';
import { printDoc, saveDocx } from '../export';
import { CourseSelect } from '../board';
import { title, usePlan, useTable } from '../plans';
import { Field, Note, Spin } from '../ui';
import { Paper } from './Lessons';

/** ҚТЖ: the official topics laid out over the real school days. Works without AI and without an account. */
export function YearPage({ g, s }: { g?: string; s?: string }) {
  const { user, toast } = useApp(), { table, save } = useTable(), kept = Number(localStorage.getItem('grade')), grade = GRADES.includes(Number(g)) ? Number(g) : GRADES.includes(kept) ? kept : 5, plan = usePlan(grade), course = plan?.find(c => String(c.s) === s) || plan?.find(c => ownSubjects(user).includes(SUBJECTS[c.s])) || plan?.[0];
  const own = useMemo(() => course && table ? [...new Set(table.slots.filter(x => x.g === grade && x.s === course.s).map(keyOf))] : [], [table, course, grade]), [key, setKey] = useState(''), cls = own.includes(key) ? key : own[0] || '';
  const [week, setWeek] = useState<number[]>([]), [terms, setTerms] = useState<Terms>(TERMS), [teacher, setTeacher] = useState(user && user.role !== 'admin' ? user.name : ''), [school, setSchool] = useState(user?.school || ''), [q, setQ] = useState(0), [busy, setBusy] = useState(false);
  useEffect(() => { if (course) setWeek(cls && table ? weekFor(table.slots, cls) : weekOf(course.h)) }, [course, cls, table]);
  useEffect(() => { if (table?.terms) setTerms(table.terms) }, [table]);
  useEffect(() => { localStorage.setItem('grade', String(grade)) }, [grade]);
  const total = week.reduce((a, b) => a + b, 0), good = goodTerms(terms), all = useMemo(() => course && good && total ? yearOf(grade, course, week, terms) : null, [grade, course, week, terms, good, total]);
  const label = cls.split('|')[1] ? `${grade} ${cls.split('|')[1]}` : String(grade), doc = (only?: number) => yearDoc({ subject: title(course!), grade: label, teacher, school, week: total }, only === undefined ? all! : all!.map((t, i) => i === only ? t : { hours: t.hours, rows: [] })), shown = useMemo(() => all && course ? doc(all[q]?.rows.length ? q : all.findIndex(t => t.rows.length)) : '', [all, q, teacher, school, label]), name = course ? `ҚТЖ. ${title(course)}, ${label}-сынып` : '';
  if (!plan || !course) return <Spin />;
  const same = JSON.stringify(terms) === JSON.stringify(table?.terms || TERMS);
  return <><h1>Күнтізбелік-тақырыптық жоспар</h1><p className="sub">Тақырып, бөлім мен оқу мақсаты ресми оқу бағдарламасынан. Күндер мен сағатты сайт сіздің кестеңізге қарай өзі бөледі.</p>
    <div className="form yform"><Field label="Сынып"><select value={grade} onChange={e => go(`year/${e.target.value}/${course.s}`)}>{GRADES.map(x => <option key={x} value={x}>{x}-сынып</option>)}</select></Field><Field label="Пән"><CourseSelect grade={grade} plan={plan} value={course.s} pick={(x, y) => go(`year/${x}/${y}`)} /></Field>
      {own.length > 1 && <Field label="Сынып әрпі"><select value={cls} onChange={e => setKey(e.target.value)}>{own.map(k => <option key={k} value={k}>{k.split('|').slice(0, 2).join(' ')}</option>)}</select></Field>}
      <Field label="Педагог"><input maxLength={100} value={teacher} onChange={e => setTeacher(e.target.value)} /></Field><Field label="Мектеп"><input maxLength={150} value={school} onChange={e => setSchool(e.target.value)} /></Field>
      <div className="full field"><span>Аптаның қай күні неше сабақ? Барлығы {total}, бағдарламада {String(course.h).replace('.', ',')}</span><div className="daypick">{WEEK.map((n, d) => <button type="button" key={d} className={week[d] ? 'has' : ''} aria-label={`${n}: ${week[d] || 0} сабақ`} onClick={() => setWeek(w => w.map((x, i) => i === d ? (x + 1) % 4 : x))}>{n}<b>{week[d] || 0}</b></button>)}</div></div>
      <details className="full"><summary>Тоқсан күндерін өзгерту</summary><div className="termset">{terms.map((t, i) => <fieldset key={i}><legend>{i + 1}-тоқсан</legend>{[0, 1].map(k => <input key={k} type="date" aria-label={`${i + 1}-тоқсан, ${k ? 'соңы' : 'басы'}`} value={t[k]} onChange={e => setTerms(x => x.map((y, j) => j === i ? (k ? [y[0], e.target.value] : [e.target.value, y[1]]) as [string, string] : y))} />)}</fieldset>)}</div>{!good && <Note bad>Күндерді тексеріңіз: әр тоқсан алдыңғысынан кейін басталып, өзінің соңынан бұрын тұруы керек.</Note>}{user && table && !same && good && <button type="button" className="btn plain" onClick={() => save({ ...table, terms }).then(() => toast('Тоқсан күндері сақталды'), e => toast(e.message, true))}>Осы күндерді сақтау</button>}</details></div>
    {!total ? <p className="empty">Кемінде бір күнге сабақ қойыңыз.</p> : all && <><div className="row tools"><button className="btn gold" disabled={busy} onClick={async () => { setBusy(true); try { await saveDocx(doc(), name) } catch (e) { toast((e as Error).message, true) } setBusy(false) }}>{busy ? <Loader2 className="turn" size={18} /> : <Download size={18} />}Word жүктеу</button><button className="btn plain" onClick={() => { if (!printDoc(doc(), name)) toast('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.', true) }}><Printer size={18} />Басып шығару</button><a className="btn plain" href={`#/lessons/${grade}/${course.s}`}>Осы пәннің сабақтары</a></div>
      <div className="more" role="group" aria-label="Тоқсан">{all.map((t, i) => t.rows.length > 0 && <button key={i} aria-pressed={i === q} onClick={() => setQ(i)}>{i + 1}-тоқсан, {t.hours} сағат</button>)}</div><Paper md={shown} />
      <p className="sub">Мереке күндері өздігінен алынып тасталады. Ауыстырылған жұмыс күні болса, немесе БЖБ саны мектебіңізде басқаша бекітілсе, Word файлында түзетіңіз.</p></>}</>;
}
