import { useEffect, useMemo, useRef, useState } from 'react';
import { call, go, SUBJECTS, useApp } from '../api';
import { art, subjectArt } from '../art';
import { Modes } from '../games/Modes';
import { ART3D, COUNT3D, MODES } from '../games/list';
import type { Bench } from '../three/lab';
import type { Core } from '../../shared/lesson.js';
import { slidesOf } from '../../shared/lesson.js';
import { find } from '../../shared/plan.js';
import { GRADES, PERIODS } from '../../shared/price.js';
import { usePlan } from '../plans';
import { Clock, dayName, DAYS, termLine, WeekBoard } from '../board';
import { isoOf, weekday } from '../../shared/table.js';
import { Deck, samplesOf } from './Lessons';
import { LabStrip } from './Lab';
import { LABS } from '../../shared/lab/list.js';
import { OPENS, Picker, tenge } from './Price';
import { Field, Logo, Note, Subjects, TopBar } from '../ui';

const DEMO = [['day', 'Күн мен түн'], ['heart', 'Жүрек'], ['ohm', 'Ом заңы'], ['dna', 'ДНҚ']] as const;
const KNOB: Record<string, [string, string, number, number, number, Record<string, number>]> = { day: ['h', 'Сағат', 0, 24, .5, { h: 9 }], heart: ['hr', 'Жүрек соғысы', 45, 180, 1, { hr: 72, sv: 70 }], ohm: ['U', 'Кернеу', 1, 12, .5, { U: 6, R: 6 }], dna: ['gc', 'G мен C үлесі', 0, 100, 5, { n: 16, gc: 50 }] };
/** A working experiment, not a picture of one. */
function Try() {
  const canvas = useRef<HTMLCanvasElement>(null), bench = useRef<Bench | null>(null), [id, setId] = useState<typeof DEMO[number][0]>('day'), [v, setV] = useState(KNOB.day[5]), now = useRef(v), k = KNOB[id];
  useEffect(() => { let on = true; import('../three/lab').then(m => { if (on && canvas.current) try { bench.current = m.createLab(canvas.current, id, now.current) } catch { /* the words stay */ } }); return () => { on = false; bench.current?.dispose(); bench.current = null } }, [id]);
  useEffect(() => { now.current = v; bench.current?.set(v) }, [v]);
  return <div className="show"><div className="lview night"><canvas key={id} ref={canvas} aria-label={`${DEMO.find(d => d[0] === id)![1]}: 3D көрініс`} /></div><div className="knob"><label><span>{k[1]}</span><input type="range" min={k[2]} max={k[3]} step={k[4]} value={v[k[0]]} onChange={e => setV({ ...v, [k[0]]: +e.target.value })} /></label><div role="group" aria-label="Тәжірибе">{DEMO.map(([d, n]) => <button key={d} aria-pressed={d === id} onClick={() => { now.current = KNOB[d][5]; setV(KNOB[d][5]); setId(d) }}>{n}</button>)}</div></div></div>;
}
export function Landing() {
  const { user } = useApp(), today = isoOf(new Date());
  return <div className="landing"><TopBar />
    <section className="hero"><div className="band"><div className="lead"><Clock /><h1>Сабағыңыз уақытында дайын</h1><p>1–11-сынып, {SUBJECTS.length} пән. ҚМЖ, ҚТЖ, БЖБ, ТЖБ, презентация мен ойын ресми оқу бағдарламасының тақырыбымен шығады.</p><div className="row"><a className="btn gold big" href="#/lessons">Тегін сабақты ашу</a><a className="btn dark big" href="#price" onClick={jump}>Бағасын көру</a></div></div>
      <div className="now"><p><b>{DAYS[weekday(today)]}, {dayName(today)}</b>{termLine(today)}</p><WeekBoard /></div></div></section>
    <Papers /><Peek /><Pro /><Steps />
    <section id="play" className="play"><div className="band"><h2>{MODES.length} ойын, {COUNT3D}-і 3D</h2><p>Әр дайын сабақтың сұрақтары бірден ойынға айналады. Әр пәннің жалпы сұрақтарымен аккаунтсыз да ойнайсыз, ойынды интернетсіз ашылатын HTML файл қылып жүктейсіз.</p>
      <div className="shots">{SHOW.map(m => <a key={m.id} href={`#/arena/${m.id}`}><img src={ART3D[m.id]} alt="" loading="lazy" width="800" height="500" /><b>{m.name}</b><span>{m.text}</span></a>)}</div>
      <Modes pick={id => go('arena/' + id)} /></div></section>
    <section className="band subjects"><h2>{SUBJECTS.length} пәннің бәрі</h2><ul>{SUBJECTS.map(s => <li key={s}><a href={`#/arena//${encodeURIComponent(s)}`}><img src={subjectArt(s)} alt="" loading="lazy" width="800" height="600" /><b>{s}</b></a></li>)}</ul></section>
    <section id="price" className="price"><div className="band"><div><h2>Бағасы</h2><p>Бір сынып айына {tenge(1500)}, жылына {tenge(3500)}. {OPENS} Керек сыныптарды белгілеңіз, сомасы өзі есептеледі.</p><p>Төлем Каспи арқылы. Ойындар мен тегін үлгілер ақысыз ашық.</p></div>
      <Picker action={(grades, period, sum) => <button className="btn gold" disabled={!grades.length} onClick={() => { if (user) return go('price' + (grades.length === 1 ? '/' + grades[0] : '')); sessionStorage.setItem('want', `Жазылым: ${grades.join(', ')}-сынып, ${PERIODS[period]}, ${tenge(sum)}`); dispatchEvent(new Event('want')); document.getElementById('apply')?.scrollIntoView({ behavior: 'smooth' }) }}>Жазылу</button>} /></div></section>
    <Faq />
    <section id="apply" className="apply"><div className="band"><div><h2>Аккаунт ашуға өтініш</h2><p>Тіркелуді тек әкімші жасайды. Өтінішіңізді қарап болған соң, логин мен құпиясөзді телефоныңызға не поштаңызға жібереді.</p><img src={art('books')} alt="" loading="lazy" width="800" height="600" /></div><Apply /></div></section>
    <footer><div className="band"><Logo /><p>ЖИ дайындаған мазмұнды сабаққа қолданар алдында тексеріп шығыңыз.</p><a href="#/login">Кіру</a></div></footer></div>;
}
const PAPERS = [['ҚМЖ', 'Әр тақырыпқа дайын, тегін. Барысы, саралауы, үй тапсырмасы мен қосымшалары толтырылған.', 'lessons', 'plan'], ['ҚТЖ', 'Бүкіл жылға, күндерімен. Аккаунтсыз да жасап, Word қылып аласыз.', 'year', 'globe'], ['БЖБ мен ТЖБ', 'Тапсырма, дескриптор, балл кестесі және жауап кілті.', 'lesson/8-13-b31', 'exam'], ['Оқулықтар', '2026 жылғы жаңа кітаптармен бірге министрлік бекіткен тізім.', 'books', 'books']] as const;
const Papers = () => <section className="band papers"><h2>Мұғалімнің қағаз жұмысы</h2><ul>{PAPERS.map(([n, text, to, pic]) => <li key={n}><a href={'#/' + to}><img src={art(pic)} alt="" loading="lazy" width="800" height="600" /><div><h3>{n}</h3><p>{text}</p></div></a></li>)}</ul></section>;
/** A real lesson to leaf through without an account, one for each grade. */
function Peek() {
  const [grade, setGrade] = useState(5), plan = usePlan(grade), [free, setFree] = useState<Record<string, Core>>({}), [n, setN] = useState(0);
  useEffect(() => { let on = true; samplesOf(grade).then(x => { if (on) { setFree(x); setN(0) } }); return () => { on = false } }, [grade]);
  const list = useMemo(() => plan ? Object.keys(free).map(id => find({ [grade]: plan }, id)).filter(x => x !== null) : [], [plan, free]), l = list[Math.min(n, list.length - 1)], slides = useMemo(() => l && free[l.id] ? slidesOf(free[l.id], l) : null, [l, free]);
  return <section className="peek"><div className="band"><h2>Нағыз сабақты парақтап көріңіз</h2><p>Әр сыныптан бір сабақ тегін: презентация, ҚМЖ, жұмыс парағы, тест пен ойын.</p>
    <div className="gradebar" role="group" aria-label="Сынып">{GRADES.map(g => <button key={g} aria-pressed={g === grade} aria-label={`${g}-сынып`} onClick={() => setGrade(g)}>{g}</button>)}<span>сынып</span></div>
    <div className="peekbox"><ul>{list.map((x, i) => <li key={x.id}><button aria-pressed={x === l} onClick={() => setN(i)}><b>{x.course}</b><span>{x.topic}</span></button></li>)}</ul>{slides && l ? <div><Deck slides={slides} subject={l.subject} /><div className="row"><a className="btn" href={'#/board/' + l.id}>Тақтада ашу</a><a className="btn plain" href={'#/lesson/' + l.id}>ҚМЖ мен файлдарын көру</a></div></div> : <div className="slide wait" />}</div></div></section>;
}
const STEPS = [['Сабаққа дейін', 'Сабақты таңдайсыз', 'Сынып пен пәнді ашып, тақырыпты басасыз. ҚМЖ-ға аты-жөніңіз бен мектебіңіз өзі жазылады.'], ['Сабақ үстінде', '«Сабақты бастау» дейсіз', 'Тақта кезең мен уақытты көрсетеді. Слайдты телефоннан ауыстырасыз, жауабы өз телефоныңызда тұрады.'], ['Сабақтан кейін', 'Кім түсінгенін көресіз', 'Оқушылар тестке телефоннан жауап береді, нәтижесі Excel-ге түседі.']];
const Steps = () => <section className="band how"><h2>Қалай жұмыс істейді</h2><ol>{STEPS.map(([when, what, about]) => <li key={when}><span>{when}</span><h3>{what}</h3><p>{about}</p></li>)}</ol></section>;
const FAQ = [['Төлем қалай жасалады?', 'Аккаунтыңызда сыныпты таңдайсыз, сайт соманы, Каспи нөмірін және төлем кодын көрсетеді. Аударған соң «Төледім» дейсіз, әкімші ақшаның түскенін тексеріп, сыныпты ашады.'], ['ҚМЖ-ны өзгертуге бола ма?', 'Иә. Word файлын жүктеп алып, өзіңізге керегінше түзетесіз.'], ['Сабақтарды кім жазған?', 'Тақырып пен оқу мақсаты ресми оқу бағдарламасынан алынған. ҚМЖ ЖИ-сіз, дайын үлгімен толтырылған, ал слайд, жұмыс парағы мен тест ЖИ көмегімен дайындалады. Сондықтан сабаққа дейін бір тексеріп шығыңыз. Қате тапсаңыз, бір түймемен хабарлайсыз.'], ['Интерактивті тақта болмаса ше?', 'Проектор, теледидар не ноутбук жетеді. Презентацияны PowerPoint қылып жүктеп, интернетсіз де көрсетесіз.'], ['Оқушылар тіркелуі керек пе?', 'Жоқ. Оқушы QR не кодпен кіріп, атын жазады.'], ['Жазылым біткенде не болады?', 'Сынып жабылады, бірақ жүктеп алған файлдарыңыз өзіңізде қалады. Ақша өздігінен алынбайды.']];
const Faq = () => <section className="band faq"><h2>Жиі қойылатын сұрақтар</h2><div>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>;
/** What the subscription opens, with a free try of each. */
const Pro = () => <section id="lab" className="pro"><div className="band"><div><h2>3D зертхана</h2><p>{LABS.length} тәжірибе: сырғытпаны жылжытсаңыз, құбылыс сол сәтте өзгереді. Өлшемі кестеге жазылады, есебі Word-қа шығады.</p></div><Try /><LabStrip /><div className="row"><a className="btn" href="#/labs">Барлық тәжірибе</a></div>
  <div className="duo"><div><h3>ҰБТ сынағы</h3><p>120 тапсырма, 240 минут, 140 балл. Соңында әр қатенің түсіндірмесі шығады. 25 тапсырмалық сынақ тегін.</p><a className="btn gold" href="#/ubt">Тегін сынақты бастау</a></div><div><h3>Олимпиадаға дайындық</h3><p>1–11-сынып, әр пәнге жеңілден қиынға қарай құрастырылған жинақтар мен шешу жолдары.</p><a className="btn" href="#/olymp">Пәндерді көру</a></div></div></div></section>;
const SHOW = ['world', 'race', 'map', 'eagle', 'penalty', 'space'].map(id => MODES.find(m => m.id === id)!);
function jump(e: React.MouseEvent<HTMLAnchorElement>) { e.preventDefault(); document.getElementById(e.currentTarget.getAttribute('href')!.slice(1))?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }

function Apply() {
  const empty = { name: '', email: '', phone: '', school: '', subject: SUBJECTS[0], message: '' }, [f, setF] = useState(empty), [state, setState] = useState<'' | 'busy' | 'sent'>(''), [error, setError] = useState('');
  // The price list above fills in what the visitor has chosen.
  useEffect(() => { const f = () => { const w = sessionStorage.getItem('want'); if (w) setF(x => ({ ...x, message: w })) }; f(); addEventListener('want', f); return () => removeEventListener('want', f) }, []);
  const on = (k: keyof typeof empty) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  if (state === 'sent') return <div className="sent" role="status"><h3>Өтінішіңіз қабылданды</h3><p>Әкімші қарап болған соң, {f.phone} нөміріне не {f.email} поштасына жауап береді.</p><button className="btn plain" onClick={() => { setF(empty); setState('') }}>Тағы бір өтініш</button></div>;
  return <form onSubmit={async e => { e.preventDefault(); setState('busy'); setError(''); try { await call('POST', 'requests', f); setState('sent') } catch (x) { setError((x as Error).message); setState('') } }}>
    <Field label="Аты-жөніңіз"><input required maxLength={100} autoComplete="name" value={f.name} onChange={on('name')} /></Field><Field label="Телефон"><input required type="tel" autoComplete="tel" placeholder="+7 700 000 00 00" value={f.phone} onChange={on('phone')} /></Field>
    <Field label="Email"><input required type="email" autoComplete="email" value={f.email} onChange={on('email')} /></Field><Field label="Пән"><Subjects value={f.subject} set={s => setF({ ...f, subject: s })} /></Field>
    <Field label="Мектеп"><input maxLength={150} value={f.school} onChange={on('school')} /></Field><Field label="Қосымша хабарлама (міндетті емес)"><textarea rows={2} maxLength={1000} value={f.message} onChange={on('message')} /></Field>
    {error && <Note bad>{error}</Note>}<button className="btn" disabled={state === 'busy'}>{state === 'busy' ? 'Жіберілуде…' : 'Өтініш жіберу'}</button></form>;
}
export function Login() {
  const { reload, status } = useApp(), [email, setEmail] = useState(''), [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  return <div className="login"><div className="wall"><a href="#/"><Logo /></a><Clock /><p>{DAYS[weekday(isoOf(new Date()))]}, {dayName(isoOf(new Date()))}</p></div><form onSubmit={async e => { e.preventDefault(); setBusy(true); setError(''); try { await call('POST', 'login', { email, password }); await reload() } catch (x) { setError((x as Error).message) } setBusy(false) }}>
    <h1>Кіру</h1><Field label="Логин (email)"><input required type="email" autoComplete="username" autoFocus value={email} onChange={e => setEmail(e.target.value)} /></Field><Field label="Құпиясөз"><input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
    {error && <Note bad>{error}</Note>}{!status.admin && <Note>Әкімші аккаунты әлі бапталмаған: серверге ADMIN_EMAIL мен ADMIN_PASSWORD енгізу керек.</Note>}<button className="btn" disabled={busy}>{busy ? 'Тексерілуде…' : 'Кіру'}</button><p>Аккаунт жоқ па? <a href="#/" onClick={() => setTimeout(() => document.getElementById('apply')?.scrollIntoView(), 150)}>Өтініш беріңіз</a></p></form></div>;
}
