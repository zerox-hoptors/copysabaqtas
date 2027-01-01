// БЖБ and ТЖБ that follow the class's own textbook: its unit, its topics, a task for each of them.
import { Rate } from './Rate';
import { useMemo, useState, type FormEvent } from 'react';
import { Loader2, Sparkles, Trash2 } from 'lucide-react';
import { defPoints, LIMITS, renderAssessment } from '../../shared/docs.js';
import { call, ownSubjects, SUBJECTS, useApp } from '../api';
import { store } from '../games/list';
import { lang, t } from '../lang';
import { Field, Grades, Note, Subjects, Writing } from '../ui';
import { Files, Left } from './After';
import { BookPages } from './BookPages';
import { Paper } from './Lessons';
import '../bookexam.css';

type Step = { text: string; points: number };
type Task = { topic: string; basis?: string; text: string; type: string; objective: string; criterion: string; level: string; answer: string; points: number; descriptors: Step[] };
type Form = { kind: string; subject: string; grade: number; quarter: number; points: number; section: string; topics: string; goals: string; lang: string; hard?: string };
type Made = { f: Form; section: string; topics: string[]; tasks: Task[]; photos?: boolean; rid?: string };
const limits = LIMITS as Record<string, { min: number; max: number; def: number }>, OWN: Record<string, string> = { 'Орыс тілі': 'ru', 'Ағылшын тілі': 'en', 'Қазақ тілі': 'kk', 'Қазақ әдебиеті': 'kk' }, langOf = (s: string) => OWN[s] || (lang === 'ru' ? 'ru' : 'kk');
const kindsOf = (g: number) => g < 5 ? ['Аралық бағалау'] : ['БЖБ', 'ТЖБ'], sum = (l: Step[]) => l.reduce((a, d) => a + (Number(d.points) || 0), 0);
const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();

export function BookExam() {
  const { user, status } = useApp(), key = 'bookexam-' + (user?.id || ''), kept = Number(store.get('grade')), first = ownSubjects(user)[0] || SUBJECTS[0];
  const [made, setMade] = useState<Made | null>(() => { try { return JSON.parse(store.get(key) || 'null') } catch { return null } });
  const [f, setF] = useState<Form>(() => { const grade = kept >= 2 && kept <= 11 ? kept : 5, kind = kindsOf(grade)[0]; return made?.f || { kind, subject: first, grade, quarter: 3, points: defPoints(kind, grade), section: '', topics: '', goals: '', lang: langOf(first) } });
  const [photos, setPhotos] = useState<string[]>([]), [busy, setBusy] = useState(false), [error, setError] = useState(''), [n, setN] = useState(0), l = limits[f.kind], typed = f.section.trim() !== '' && f.topics.trim() !== '';
  // It costs one use of the AI, so it waits on this device until the teacher starts another one.
  const keep = (m: Made | null) => { setMade(m); store.set(key, JSON.stringify(m)) };
  const kind = (k: string, grade = f.grade) => setF({ ...f, grade, kind: k, points: k === f.kind && (grade > 5) === (f.grade > 5) ? f.points : defPoints(k, grade) });
  const make = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setError(''); try { keep({ f, rid: crypto.randomUUID(), ...await call<Omit<Made, 'f'>>('POST', 'book-exam', { ...f, photos }) }); setPhotos([]); scrollTo(0, 0) } catch (x) { setError((x as Error).message) } setBusy(false); setN(x => x + 1) };
  if (made) return <Draft m={made} keep={keep} again={() => { setF({ ...made.f, section: '', topics: '', goals: '' }); keep(null) }} />;
  return <form className="form bookexam" onSubmit={make}>
    <div className="full"><h2>Кітап бойынша БЖБ, ТЖБ</h2><p className="sub">Бөлімнің атауы мен тақырыптары кітаптағыдай болады, әр тақырыпқа тапсырма жазылады.</p></div>
    <Field label="Сынып"><Grades from={2} value={f.grade} set={g => { const k = kindsOf(g); kind(k.includes(f.kind) ? f.kind : k[0], g) }} /></Field>
    <Field label="Пән"><Subjects value={f.subject} set={subject => setF({ ...f, subject, lang: OWN[subject] || OWN[f.subject] ? langOf(subject) : f.lang })} /></Field>
    <Field label="Жұмыс түрі"><select value={f.kind} onChange={e => kind(e.target.value)}>{kindsOf(f.grade).map(k => <option key={k}>{k}</option>)}</select></Field>
    <Field label="Тоқсан"><select value={f.quarter} onChange={e => setF({ ...f, quarter: +e.target.value })}>{[1, 2, 3, 4].map(q => <option key={q}>{q}</option>)}</select></Field>
    <Field label="Ең жоғары балл"><select value={f.points} onChange={e => setF({ ...f, points: +e.target.value })}>{Array.from({ length: l.max - l.min + 1 }, (_, i) => l.min + i).map(p => <option key={p}>{p}</option>)}</select></Field>
    <Field label="Күрделілігі"><select value={f.hard || 'Орташадан жоғары'} onChange={e => setF({ ...f, hard: e.target.value })}><option>Орташадан жоғары</option><option>Күрделі</option></select></Field>
    <Field label="Құжат тілі"><select value={f.lang} onChange={e => setF({ ...f, lang: e.target.value })}><option value="kk">Қазақша</option><option value="ru">Орысша</option><option value="en">Ағылшынша</option></select></Field>
    <div className="full bookstep"><h3>1. Кітап беттері</h3><p>Бөлім атауы көрінетін бетті және әр тақырыптың ережесі мен жаттығуы бар бетін түсіріңіз.</p><BookPages photos={photos} set={setPhotos} max={5} side={1400} /></div>
    <div className="full bookstep"><h3>{photos.length ? '2. Атауларын жазбасаңыз да болады' : '2. Немесе атауларын кітаптағыдай жазыңыз'}</h3>
      <Field label={f.kind === 'ТЖБ' ? 'Тоқсандағы бөлімдердің атауы' : 'Бөлімнің атауы'}><input maxLength={300} placeholder="Мысалы: Электр құбылыстары" value={f.section} onChange={e => setF({ ...f, section: e.target.value })} /></Field>
      <Field label="Тақырыптары, әрқайсысы жаңа жолдан"><textarea rows={4} maxLength={1600} value={f.topics} onChange={e => setF({ ...f, topics: e.target.value })} /></Field>{f.kind === 'ТЖБ' && <p>Тоқсандағы ең негізгі 8 тақырыпқа дейін таңдаңыз.</p>}
      <details><summary>Оқу мақсаттарын қосу</summary><Field label="Оқу мақсаттары кодымен, әрқайсысы жаңа жолдан"><textarea rows={3} maxLength={3200} value={f.goals} onChange={e => setF({ ...f, goals: e.target.value })} /></Field></details></div>
    {!photos.length && typed && <p className="full sub">Суретсіз ЖИ кітаптың өзін көрмейді: тапсырмалар тақырып атауы бойынша жазылады. Кітапқа дәл сәйкес болуы үшін беттерін түсіріңіз.</p>}
    {!status.ai && <Note>ЖИ кілті қосылмаған, сондықтан бұл бөлім әзірге істемейді.</Note>}{error && <Note bad>{error}</Note>}
    <div className="full row"><button className="btn gold" disabled={busy || !status.ai || (!photos.length && !typed)}>{busy ? <Loader2 className="turn" size={19} /> : <Sparkles size={19} />}{busy ? 'Жазылуда…' : 'Құрастыру'}</button><Left n={n} /></div><Writing busy={busy} /></form>;
}

function Draft({ m, keep, again }: { m: Made; keep: (m: Made) => void; again: () => void }) {
  const [pupil, setPupil] = useState(false), max = m.tasks.reduce((a, x) => a + sum(x.descriptors), 0), l = limits[m.f.kind], empty = m.topics.filter(x => !m.tasks.some(y => y.topic === x));
  const put = (i: number, x: Partial<Task>) => keep({ ...m, tasks: m.tasks.map((y, k) => k === i ? { ...y, ...x } : y) }), rename = (i: number, name: string) => { if (!m.topics.some((x, k) => k !== i && x === name)) keep({ ...m, topics: m.topics.map((x, k) => k === i ? name : x), tasks: m.tasks.map(x => x.topic === m.topics[i] ? { ...x, topic: name } : x) }) };
  const bad = !m.section.trim() ? 'Бөлімнің атауы кітап бетінен табылмады. Кітаптағыдай жазыңыз.' : m.topics.some(x => !x.trim()) ? 'Тақырып атауын бос қалдырмаңыз.' : empty.length ? `Тапсырмасы жоқ тақырып: ${empty.join('; ')}` : max < l.min || max > l.max ? `Балл қосындысы ${max}. ${l.min} мен ${l.max} аралығында болуы керек.` : m.tasks.some(x => !x.text.trim() || !x.answer.trim()) ? 'Тапсырма мен жауабын бос қалдырмаңыз.' : '';
  const md = useMemo(() => renderAssessment({ section: m.section, objectives: [...new Set(m.tasks.map(x => x.objective).filter(Boolean))], tasks: m.tasks.map(x => ({ ...x, points: sum(x.descriptors) })) }, { kind: m.f.kind, subject: m.f.lang === 'ru' && t ? t(m.f.subject) : m.f.subject, grade: m.f.grade, quarter: String(m.f.quarter), section: m.section, topic: m.topics, lang: m.f.lang, points: max, pupil }), [m, pupil]);
  return <section className="bookdraft"><div className="head"><h2>{m.f.kind}</h2><button className="btn plain" onClick={() => { if (confirm('Бұл жұмыс өшіп, жаңадан басталады. Жалғастырасыз ба?')) again() }}>Жаңа жұмыс</button></div>
    <p className="sub">Кітаппен салыстырып шығыңыз: ЖИ қателесуі мүмкін. Бәрін осы жерде түзетуге болады.</p>
    <div className="bookhead"><Field label="Кітаптағы бөлім"><input maxLength={300} value={m.section} onChange={e => keep({ ...m, section: e.target.value })} /></Field><div className="booktopics"><b>Кітаптағы тақырыптар</b>{m.topics.map((x, i) => <label key={i}><span>{i + 1}</span><input maxLength={200} aria-label={`${i + 1}-тақырып`} value={x} onChange={e => rename(i, e.target.value)} />{!m.tasks.some(y => y.topic === x) && m.topics.length > 1 && <button type="button" className="icon" aria-label={`${i + 1}-тақырыпты алып тастау`} onClick={() => keep({ ...m, topics: m.topics.filter((_, k) => k !== i) })}><Trash2 size={18} /></button>}</label>)}</div></div>
    <ol>{m.tasks.map((x, i) => <li key={i}><div className="booktask"><h3>{`${i + 1}-тапсырма`}</h3><b>{`${sum(x.descriptors)} балл`}</b><button className="icon" aria-label={`${i + 1}-тапсырманы өшіру`} disabled={m.tasks.length < 3} onClick={() => keep({ ...m, tasks: m.tasks.filter((_, k) => k !== i) })}><Trash2 size={18} /></button></div>
      <Field label="Тақырыбы"><select value={x.topic} onChange={e => put(i, { topic: e.target.value })}>{m.topics.map((y, k) => <option key={k} value={y} data-own>{y}</option>)}</select></Field>{x.basis && <p className="bookbasis"><b>Кітаптағы негізі:</b> <span data-own>{x.basis}</span></p>}{m.photos && !x.basis && <Note bad>Бұл тақырып суреттегі беттерден табылмады. Сол бетті қосып, қайта құрастырыңыз немесе тапсырманы кітаппен салыстырыңыз.</Note>}
      <Field label="Тапсырма"><textarea rows={4} maxLength={6000} value={x.text} onChange={e => put(i, { text: e.target.value })} /></Field><Field label="Дұрыс жауабы"><textarea rows={2} maxLength={6000} value={x.answer} onChange={e => put(i, { answer: e.target.value })} /></Field>
      <div className="booksteps"><b>Дескрипторлар</b>{x.descriptors.map((d, k) => <div key={k}><input aria-label={`${k + 1}-дескриптор`} maxLength={500} value={d.text} onChange={e => put(i, { descriptors: x.descriptors.map((y, z) => z === k ? { ...y, text: e.target.value } : y) })} /><input type="number" min={1} max={20} aria-label="Балл" value={d.points || ''} onChange={e => put(i, { descriptors: x.descriptors.map((y, z) => z === k ? { ...y, points: Math.max(0, Math.min(20, Math.round(+e.target.value) || 0)) } : y) })} /></div>)}</div></li>)}</ol>
    {bad ? <Note bad>{bad}</Note> : <><div className="examtools"><div className="seg" role="group" aria-label="Құжат түрі"><button type="button" aria-pressed={!pupil} onClick={() => setPupil(false)}>Толық құжат</button><button type="button" aria-pressed={pupil} onClick={() => setPupil(true)}>Оқушы парағы</button></div><Files md={md} name={tidy(`${m.f.kind}. ${m.section}`).slice(0, 120)} own /></div><Paper md={md} own /></>}{m.rid && <Rate kind="exam" id={m.rid} title="ЖИ жасаған жұмысты бағалаңыз" />}</section>;
}
