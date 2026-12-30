import { useEffect, useMemo, useRef, useState } from 'react';
import { call, go, next, SUBJECTS, useApp } from '../api';
import { art, subjectArt } from '../art';
import { Modes } from '../games/Modes';
import { ART3D, COUNT3D, MODES } from '../games/list';
import type { Bench } from '../three/lab';
import type { Core } from '../../shared/lesson.js';
import { GRADES } from '../../shared/price.js';
import { deckOf } from '../slides';
import { find } from '../../shared/plan.js';
import { usePlan } from '../plans';
import { useRu } from '../lang/lesson';
import { lang, legal } from '../lang';
import { Clock, dayName, DAYS, termLine, WeekBoard } from '../board';
import { isoOf, weekday } from '../../shared/table.js';
import { Deck, samplesOf } from './Lessons';
import { LabStrip } from './Lab';
import { LABS } from '../../shared/lab/list.js';
import { Cost, OPENS, Picker } from './Price';
import { nearby, settled } from '../motion';
import { Field, LangSwitch, Logo, Note, SubjectsPick, TopBar } from '../ui';

const DEMO = [['day', 'Күн мен түн'], ['heart', 'Жүрек'], ['ohm', 'Ом заңы'], ['dna', 'ДНҚ']] as const;
const KNOB: Record<string, [string, string, number, number, number, Record<string, number>]> = { day: ['h', 'Сағат', 0, 24, .5, { h: 9 }], heart: ['hr', 'Жүрек соғысы', 45, 180, 1, { hr: 72, sv: 70 }], ohm: ['U', 'Кернеу', 1, 12, .5, { U: 6, R: 6 }], dna: ['gc', 'G мен C үлесі', 0, 100, 5, { n: 16, gc: 50 }] };
/** A working experiment, not a picture of one. */
function Try() {
  const canvas = useRef<HTMLCanvasElement>(null), bench = useRef<Bench | null>(null), [id, setId] = useState<typeof DEMO[number][0]>('day'), [v, setV] = useState(KNOB.day[5]), now = useRef(v), k = KNOB[id];
  useEffect(() => { let on = true; nearby(canvas.current!).then(settled).then(() => on ? import('../three/lab') : null).then(m => { if (m && on && canvas.current) try { bench.current = m.createLab(canvas.current, id, now.current) } catch { /* the words stay */ } }); return () => { on = false; bench.current?.dispose(); bench.current = null } }, [id]);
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
    <section id="price" className="price"><div className="band"><div><h2>Бағасы</h2><p>Бір сынып айына <Cost p="month" />, жылына <Cost p="year" />. {OPENS} Керек сыныптарды белгілеңіз, сомасы өзі есептеледі.</p><p><b>Тегін:</b> барлық сыныптың ҚМЖ, презентация, жұмыс парағы, тест, БЖБ, ТЖБ, ҚТЖ, ойындар. Төлем Каспи арқылы.</p></div>
      <Picker action={grades => <button className="btn gold" disabled={!grades.length} onClick={() => { const to = 'price' + (grades.length === 1 ? '/' + grades[0] : ''); if (user) return go(to); sessionStorage.setItem('want', to); go('register') }}>Жазылу</button>} /></div></section>
    <Faq />
    {!user && <section id="apply" className="apply"><div className="band"><div><h2>Аккаунт ашыңыз, тегін</h2><p>Бір минут кетеді. ҚМЖ-ға аты-жөніңіз бен мектебіңіз өзі жазылады, кестеңіз сақталады, ЖИ көмекшісі ашылады.</p><img src={art('books')} alt="" loading="lazy" width="800" height="600" /></div><SignUp /></div></section>}
    <footer><div className="band"><Logo /><p>ЖИ дайындаған мазмұнды сабаққа қолданар алдында тексеріп шығыңыз.</p><span className="legal"><a href={lang === 'ru' ? '/ru/sabaq/' : '/sabaq/'}>Барлық сынып пен пән</a> <a href={legal('privacy')}>Құпиялылық</a> <a href={legal('terms')}>Пайдалану шарты</a> <a href={legal('refund')}>Ақша қайтару</a></span><a href="#/login">Кіру</a><small className="copy">© {new Date().getFullYear()} Sabaq-time</small></div></footer></div>;
}
const PAPERS = [['ҚМЖ', 'Әр тақырыпқа дайын, тегін. Барысы, саралауы, үй тапсырмасы мен қосымшалары толтырылған.', 'lessons', 'plan'], ['ҚТЖ', 'Бүкіл жылға, күндерімен. Аккаунтсыз да жасап, Word қылып аласыз.', 'year', 'globe'], ['БЖБ мен ТЖБ', 'Тапсырма, дескриптор, балл кестесі және жауап кілті.', 'lesson/8-13-b31', 'exam'], ['Оқулықтар', '2026 жылғы жаңа кітаптармен бірге министрлік бекіткен тізім.', 'books', 'books']] as const;
const Papers = () => <section className="band papers"><h2>Мұғалімнің қағаз жұмысы</h2><ul>{PAPERS.map(([n, text, to, pic]) => <li key={n}><a href={'#/' + to}><img src={art(pic)} alt="" loading="lazy" width="800" height="600" /><div><h3>{n}</h3><p>{text}</p></div></a></li>)}</ul></section>;
/** A real lesson to leaf through without an account, one for each grade. */
function Peek() {
  const [grade, setGrade] = useState(5), plan = usePlan(grade), [free, setFree] = useState<Record<string, Core>>({}), [n, setN] = useState(0);
  useEffect(() => { let on = true; samplesOf(grade).then(x => { if (on) { setFree(x); setN(0) } }); return () => { on = false } }, [grade]);
  const list = useMemo(() => plan ? Object.keys(free).map(id => find({ [grade]: plan }, id)).filter(x => x !== null) : [], [plan, free]), l = list[Math.min(n, list.length - 1)], r = useRu(l?.id || '', 'deck'), slides = useMemo(() => l && free[l.id] && !r.wait ? deckOf(free[l.id], l) : null, [l, free, r.v, r.wait]);
  return <section className="peek"><div className="band"><h2>Нағыз сабақты парақтап көріңіз</h2><p>Әр сыныптың үлгісі: презентация, ҚМЖ, жұмыс парағы, тест пен ойын.</p>
    <div className="gradebar" role="group" aria-label="Сынып">{GRADES.map(g => <button key={g} aria-pressed={g === grade} aria-label={`${g}-сынып`} onClick={() => setGrade(g)}>{g}</button>)}<span>сынып</span></div>
    <div className="peekbox"><ul>{list.map((x, i) => <li key={x.id}><button aria-pressed={x === l} onClick={() => setN(i)}><b>{x.course}</b><span>{x.topic}</span></button></li>)}</ul>{slides && l ? <div><Deck slides={slides} subject={l.subject} /><div className="row"><a className="btn" href={'#/board/' + l.id}>Тақтада ашу</a><a className="btn plain" href={'#/lesson/' + l.id}>ҚМЖ мен файлдарын көру</a></div></div> : <div className="slide wait" />}</div></div></section>;
}
const STEPS = [['Сабаққа дейін', 'Сабақты таңдайсыз', 'Сынып пен пәнді ашып, тақырыпты басасыз. ҚМЖ-ға аты-жөніңіз бен мектебіңіз өзі жазылады.'], ['Сабақ үстінде', '«Сабақты бастау» дейсіз', 'Тақта кезең мен уақытты көрсетеді. Слайдты телефоннан ауыстырасыз, жауабы өз телефоныңызда тұрады.'], ['Сабақтан кейін', 'Кім түсінгенін көресіз', 'Оқушылар тестке телефоннан жауап береді, нәтижесі Excel-ге түседі.']];
const Steps = () => <section className="band how"><h2>Қалай жұмыс істейді</h2><ol>{STEPS.map(([when, what, about]) => <li key={when}><span>{when}</span><h3>{what}</h3><p>{about}</p></li>)}</ol></section>;
const FAQ = [['Төлем қалай жасалады?', 'Аккаунтыңызда сыныпты таңдайсыз, сайт соманы, Каспи нөмірін және төлем кодын көрсетеді. Аударған соң «Төледім» дейсіз, әкімші ақшаның түскенін тексеріп, сыныпты ашады.'], ['ҚМЖ-ны өзгертуге бола ма?', 'Иә. Word файлын жүктеп алып, өзіңізге керегінше түзетесіз.'], ['Сабақтарды кім жазған?', 'Тақырып пен оқу мақсаты ресми оқу бағдарламасынан алынған. ҚМЖ ЖИ-сіз, дайын үлгімен толтырылған, ал слайд, жұмыс парағы мен тест ЖИ көмегімен дайындалады. Сондықтан сабаққа дейін бір тексеріп шығыңыз. Қате тапсаңыз, бір түймемен хабарлайсыз.'], ['Интерактивті тақта болмаса ше?', 'Проектор, теледидар не ноутбук жетеді. Презентацияны PowerPoint қылып жүктеп, интернетсіз де көрсетесіз.'], ['Оқушылар тіркелуі керек пе?', 'Жоқ. Оқушы QR не кодпен кіріп, атын жазады.'], ['Не тегін, не ақылы?', 'Барлық сабақтың ҚМЖ, презентация, жұмыс парағы, тест, БЖБ, ТЖБ мен ойыны тегін. Бейнесабақ, 3D зертхананың толық нұсқасы, олимпиада жинақтары мен ҰБТ сынағы жазылыммен ашылады.'], ['ЖИ-ды қанша қолдана аламын?', '5 сағатта 10 рет. Бітсе, бір сағаттан кейін қайта ашылады. Дайын ҚМЖ мен бұрын жасалған сабақтар бұған кірмейді.'], ['Жазылым біткенде не болады?', 'Ақылы бөлімдер жабылады, тегіндері ашық қала береді. Ақша өздігінен алынбайды.']];
const Faq = () => <section className="band faq"><h2>Жиі қойылатын сұрақтар</h2><div>{FAQ.map(([q, a]) => <details key={q}><summary>{q}</summary><p>{a}</p></details>)}</div></section>;
/** What the subscription opens, with a free try of each. */
const Pro = () => <section id="lab" className="pro"><div className="band"><div><h2>3D зертхана</h2><p>{LABS.length} тәжірибе: сырғытпаны жылжытсаңыз, құбылыс сол сәтте өзгереді. Өлшемі кестеге жазылады, есебі Word-қа шығады.</p></div><Try /><LabStrip /><div className="row"><a className="btn" href="#/labs">Барлық тәжірибе</a></div>
  <div className="duo"><div><h3>ҰБТ сынағы</h3><p>120 тапсырма, 240 минут, 140 балл. Соңында әр қатенің түсіндірмесі шығады. 25 тапсырмалық сынақ тегін.</p><a className="btn gold" href="#/ubt">Тегін сынақты бастау</a></div><div><h3>Олимпиадаға дайындық</h3><p>1–11-сынып, әр пәнге жеңілден қиынға қарай құрастырылған жинақтар мен шешу жолдары.</p><a className="btn" href="#/olymp">Пәндерді көру</a></div></div></div></section>;
const SHOW = ['world', 'race', 'map', 'eagle', 'penalty', 'asyk'].map(id => MODES.find(m => m.id === id)!);
function jump(e: React.MouseEvent<HTMLAnchorElement>) { e.preventDefault(); document.getElementById(e.currentTarget.getAttribute('href')!.slice(1))?.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }) }

/** Anybody opens an account at once; nobody has to wait for the administrator. */
function SignUp() {
  const { reload } = useApp(), [f, setF] = useState({ name: '', email: '', password: '', school: '', subject: '' }), [code, setCode] = useState<string | null>(null), [wait, setWait] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const on = (k: keyof typeof f) => (e: { target: { value: string } }) => setF({ ...f, [k]: e.target.value });
  useEffect(() => { if (wait < 1) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t) }, [wait]);
  /** Without a code it asks for a letter; the account opens when the code from the letter comes back. */
  const send = async (code?: string) => {
    setBusy(true); setError('');
    try {
      const r = await call<{ wait?: boolean }>('POST', 'register', { ...f, code, invite: sessionStorage.getItem('invite') || undefined });
      if (r.wait) { setCode(''); setWait(60) } else { sessionStorage.removeItem('invite'); await reload(); return go(next()) }
    } catch (x) { setError((x as Error).message) }
    setBusy(false);
  };
  if (code !== null) return <form onSubmit={e => { e.preventDefault(); void send(code) }}>
    <p role="status" className="wide"><b>{f.email}</b> поштасына 6 таңбалы код жіберілді. Көрінбесе, «Спам» бөлімін қараңыз. Код 15 минут жарамды.</p>
    <Field label="Хаттағы код"><input required className="code6" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="6 сан" maxLength={6} autoFocus value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></Field>
    {error && <Note bad>{error}</Note>}<button className="btn" disabled={busy}>{busy ? 'Тексерілуде…' : 'Растап, аккаунт ашу'}</button>
    <div className="row wide"><button type="button" className="btn plain" disabled={busy || wait > 0} onClick={() => void send()}>{wait > 0 ? `Қайта жіберу: ${wait} с` : 'Кодты қайта жіберу'}</button><button type="button" className="btn plain" onClick={() => { setCode(null); setError('') }}>Email-ді түзету</button></div></form>;
  return <form onSubmit={async e => { e.preventDefault(); void send(code ?? undefined) }}>
    <Field label="Аты-жөніңіз"><input required maxLength={100} autoComplete="name" value={f.name} onChange={on('name')} /></Field><Field label="Email"><input required type="email" maxLength={150} autoComplete="username" value={f.email} onChange={on('email')} /></Field>
    <Field label="Құпиясөз" hint="Кемінде 8 таңба."><input required type="password" minLength={8} maxLength={200} autoComplete="new-password" value={f.password} onChange={on('password')} /></Field>
    <SubjectsPick label="Пәндеріңіз (міндетті емес)" value={f.subject} set={subject => setF({ ...f, subject })} /><Field label="Мектеп (міндетті емес)"><input maxLength={150} value={f.school} onChange={on('school')} /></Field>
    {error && <Note bad>{error}</Note>}<p className="agree">Аккаунт ашсаңыз, <a href={legal('terms')} target="_blank" rel="noopener">пайдалану шарты</a> мен <a href={legal('privacy')} target="_blank" rel="noopener">құпиялылық саясатына</a> келісесіз.</p><button className="btn" disabled={busy}>{busy ? 'Күте тұрыңыз…' : 'Аккаунт ашу'}</button></form>;
}
const Wall = () => <div className="wall"><div className="walltop"><a href="#/"><Logo /></a><LangSwitch /></div><Clock /><p>{DAYS[weekday(isoOf(new Date()))]}, {dayName(isoOf(new Date()))}</p></div>;
/** A colleague's link carries their code; it is kept until the account is opened. */
export function Register({ invite }: { invite?: string }) {
  useEffect(() => { if (invite) sessionStorage.setItem('invite', invite) }, [invite]);
  return <div className="login"><Wall /><div className="signup"><h1>Аккаунт ашу</h1><SignUp /><p>Аккаунтыңыз бар ма? <a href="#/login">Кіріңіз</a></p></div></div>;
}
export function Login() {
  const { reload, status } = useApp(), [email, setEmail] = useState(() => sessionStorage.getItem('mail') || ''), [password, setPassword] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  return <div className="login"><Wall /><form onSubmit={async e => { e.preventDefault(); setBusy(true); setError(''); try { await call('POST', 'login', { email, password }); await reload() } catch (x) { setError((x as Error).message) } setBusy(false) }}>
    <h1>Кіру</h1><Field label="Логин (email)"><input required type="email" autoComplete="username" autoFocus value={email} onChange={e => setEmail(e.target.value)} /></Field><Field label="Құпиясөз"><input required type="password" autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
    {error && <Note bad>{error}</Note>}{!status.admin && <Note>Әкімші аккаунты әлі бапталмаған: серверге ADMIN_EMAIL мен ADMIN_PASSWORD енгізу керек.</Note>}<button className="btn" disabled={busy}>{busy ? 'Тексерілуде…' : 'Кіру'}</button><p><a href="#/forgot">Құпиясөзді ұмыттыңыз ба?</a></p><p>Аккаунт жоқ па? <a href="#/register">Тегін ашыңыз</a></p></form></div>;
}
/** The code comes to the teacher's own mailbox; with it they choose a new password and are let in at once. */
export function Forgot() {
  const { reload, status, toast } = useApp(), [email, setEmail] = useState(() => sessionStorage.getItem('mail') || ''), [step, setStep] = useState<'mail' | 'code' | 'new'>('mail'), [code, setCode] = useState(''), [password, setPassword] = useState(''), [twice, setTwice] = useState(''), [error, setError] = useState(''), [busy, setBusy] = useState(false), [wait, setWait] = useState(0);
  useEffect(() => { if (wait < 1) return; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t) }, [wait]);
  const run = async (f: () => Promise<void>) => { setBusy(true); setError(''); try { await f() } catch (x) { setError((x as Error).message) } setBusy(false) };
  const ask = () => run(async () => { await call('POST', 'forgot', { email }); sessionStorage.setItem('mail', email); setStep('code'); setCode(''); setWait(60) });
  const check = () => run(async () => { await call('POST', 'forgot-code', { email, code }); setStep('new') });
  const finish = () => password !== twice ? setError('Екі құпиясөз бірдей емес. Қайта теріңіз.') : run(async () => { await call('POST', 'reset', { email, code, password }); toast('Құпиясөз ауысты'); try { await call('POST', 'login', { email, password }); await reload() } catch (x) { toast((x as Error).message, true); go('login') } });
  return <div className="login"><Wall /><form onSubmit={e => { e.preventDefault(); void (step === 'mail' ? ask() : step === 'code' ? check() : finish()) }}><h1>{step === 'new' ? 'Жаңа құпиясөз' : 'Құпиясөзді қалпына келтіру'}</h1>
    {step === 'mail' ? <><p>Тіркелген поштаңызды (Gmail) жазыңыз. Оған 6 таңбалы код жібереміз.</p><Field label="Email"><input required type="email" maxLength={150} autoComplete="username" autoFocus value={email} onChange={e => setEmail(e.target.value.trim())} /></Field></>
      : step === 'code' ? <><p role="status"><b>{email}</b> поштасына код жіберілді. Көрінбесе, «Спам» бөлімін қараңыз. Код 15 минут жарамды.</p><Field label="Хаттағы код"><input required className="code6" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" title="6 сан" maxLength={6} autoFocus value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></Field></>
      : <><p role="status">Код дұрыс. Енді жаңа құпиясөз қойыңыз.</p><input type="text" hidden readOnly autoComplete="username" value={email} /><Field label="Жаңа құпиясөз" hint="Кемінде 8 таңба."><input required type="password" minLength={8} maxLength={200} autoComplete="new-password" autoFocus value={password} onChange={e => setPassword(e.target.value)} /></Field><Field label="Құпиясөзді қайталаңыз"><input required type="password" maxLength={200} autoComplete="new-password" value={twice} onChange={e => { setTwice(e.target.value); setError('') }} /></Field></>}
    {error && <Note bad>{error}</Note>}{status.mail === false && <Note>Хат жіберу әлі қосылмаған. Әкімшіге хабарласыңыз, ол жаңа құпиясөз қойып береді.</Note>}
    <button className="btn" disabled={busy || status.mail === false}>{busy ? 'Күте тұрыңыз…' : step === 'mail' ? 'Код жіберу' : step === 'code' ? 'Кодты тексеру' : 'Құпиясөзді сақтау'}</button>
    {(step === 'code' || (step === 'new' && error)) && <div className="row"><button type="button" className="btn plain" disabled={busy || wait > 0} onClick={() => void ask()}>{wait > 0 ? `Қайта жіберу: ${wait} с` : 'Кодты қайта жіберу'}</button><button type="button" className="btn plain" onClick={() => { setStep('mail'); setError('') }}>Басқа пошта</button></div>}
    <p><a href="#/login">Кіру бетіне қайту</a></p></form></div>;
}
