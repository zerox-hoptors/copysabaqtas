import { Fragment, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, Download, FileText, Flag, Loader2, LockKeyhole, Maximize2, Minimize2, Play, Printer, RefreshCw, Sparkles } from 'lucide-react';
import { deckOf, gameIn } from '../slides';
import { STAGES, type Core, type Slide } from '../../shared/lesson.js';
import { hasTerm, lessonsOf, testsOf, type Course, type Found } from '../../shared/plan.js';
import { fromSample, handOf, qmj, type Hand } from '../../shared/qmj/index.js';
import { GRADES } from '../../shared/price.js';
import { title, usePlan } from '../plans';
import { elsewhere } from '../board';
import { call, date, SUBJECTS, ownSubjects, useApp, useLoad } from '../api';
import { subjectArt } from '../art';
import { parseBlocks, printDoc, runs, saveDocx, isExam, isPlan, isWide, widths } from '../export';
import { Player } from '../games/Player';
import { Modes } from '../games/Modes';
import { Field, Modal, Note, plain, Spin, Writing } from '../ui';
import { Html, LiveButton, QuestButton } from './Games';
import { filmOf } from '../media/lesson';
import { useBig } from '../media/big';
import { FilmBox } from './Film';
import { SlideView } from './Slide';
import { Cost } from './Price';
import { Left } from './After';
import { ExamView } from './Exam';
import { SheetView } from './Sheet';
import { useDeck } from './deckof';
import { filmText, turned } from '../../shared/words.js';
import { lang, say } from '../lang';
import { learn, Turned, useRu } from '../lang/lesson';

const count = (c: Course) => c.sections.reduce((n, s) => n + s[2].length, 0);
const FREE = import.meta.glob<Record<string, Core>>('../../shared/samples/g*.js', { import: 'default' });
export const samplesOf = (grade: number) => FREE[`../../shared/samples/g${grade}.js`]?.() ?? Promise.resolve({});

export function LessonsPage({ g, s }: { g?: string; s?: string }) {
  const { user } = useApp(), own = ownSubjects(user), kept = Number(localStorage.getItem('grade')), grade = GRADES.includes(Number(g)) ? Number(g) : GRADES.includes(kept) ? kept : 5, plan = usePlan(grade), { data } = useLoad<{ ready: string[]; until: number }>('lessons?grade=' + grade), [free, setFree] = useState<string[]>([]), [q, setQ] = useState('');
  const course = plan?.find(c => String(c.s) === s), ready = useMemo(() => new Set(data?.ready), [data]);
  useEffect(() => { localStorage.setItem('grade', String(grade)); let on = true; samplesOf(grade).then(x => { if (on) setFree(Object.keys(x)) }); return () => { on = false } }, [grade]);
  useEffect(() => setQ(''), [grade, s]);
  const found = q.trim() && plan ? plan.flatMap(c => lessonsOf(grade, c).flatMap(x => x.lessons.filter(l => plain(l.topic).includes(plain(q)) || plain(say(l.topic)).includes(plain(q))).map(l => ({ ...l, c })))) : null;
  const mark = (id: string) => free.includes(id) ? <em className="free">Үлгі</em> : ready.has(id) ? <em>Дайын</em> : null;
  return <><div className="head"><h1>Дайын сабақтар</h1><input type="search" placeholder="Тақырып іздеу" aria-label="Тақырып іздеу" value={q} onChange={e => setQ(e.target.value)} /></div>
    <nav className="gradebar" aria-label="Сынып">{GRADES.map(x => <a key={x} href={`#/lessons/${x}${s && !s.startsWith('x') ? '/' + s : ''}`} aria-label={`${x}-сынып`} aria-current={grade === x ? 'page' : undefined}>{x}</a>)}<span>сынып</span></nav>
    <p className="openline">Барлық сабақ тегін: ҚМЖ, презентация, жұмыс парағы, тест пен ойын, БЖБ, ТЖБ.{data && user?.role !== 'admin' && Number(data.until) > 0 && ` Бейнесабақ ${date(data.until)} дейін ашық.`}</p>
    {!plan ? <Spin /> : found ? found.length ? <ol className="lessons found">{found.slice(0, 60).map(l => <li key={l.id}><a href={'#/lesson/' + l.id}><span>{l.topic}<small>{title(l.c)}</small></span>{mark(l.id)}</a></li>)}</ol> : <p className="empty">Бұл сыныпта ондай тақырып табылмады.</p>
      : !course ? <ul className="courses">{[...plan.filter(c => own.includes(SUBJECTS[c.s])), ...plan.filter(c => !own.includes(SUBJECTS[c.s]))].map(c => <li key={c.s} className={own.includes(SUBJECTS[c.s]) ? 'own' : ''}><a href={`#/lessons/${grade}/${c.s}`}><img src={subjectArt(SUBJECTS[c.s])} alt="" width="800" height="600" loading="lazy" /><b>{title(c)}</b><span>{own.includes(SUBJECTS[c.s]) && <em>Менің пәнім</em>}{count(c)} сабақ</span></a></li>)}{q.trim() ? null : elsewhere(grade).map(x => <li key={x.s} className="far"><a href={`#/lessons/${x.near}/${x.s}`}><img src={subjectArt(x.name)} alt="" width="800" height="600" loading="lazy" /><b>{x.name}</b><span>{x.from === x.to ? x.from : `${x.from}–${x.to}`}-сынып</span></a></li>)}</ul>
        : <CourseView grade={grade} course={course} mark={mark} />}</>;
}
function CourseView({ grade, course, mark }: { grade: number; course: Course; mark: (id: string) => ReactNode }) {
  const sections = useMemo(() => lessonsOf(grade, course), [grade, course]), terms = [...new Set(sections.map(x => x.term))], tests = useMemo(() => testsOf(grade, course), [grade, course]), exams = hasTerm(course.s), { user, toast } = useApp(), [saving, setSaving] = useState(0), [packing, setPacking] = useState(0), [done, setDone] = useState(''); let n = 0;
  /** In Russian the lessons of a term are translated first, a few at a time. Says how many were not finished. */
  const turnAll = async (ids: string[], kind: 'plan' | 'sheets') => { if (lang !== 'ru') return; const line = [...ids]; let left = 0, done = 0; toast('Орысшаға аударылып жатыр. Алғашқы рет бірнеше минут кетуі мүмкін, бетті жаппаңыз.');
    await Promise.all([1, 2, 3].map(async () => { for (let id = line.shift(); id; id = line.shift()) { const g = await learn(id, kind); if (g.left) left++; if (g.why === 'limit') { left += line.length; line.length = 0 } setDone(`${++done} / ${ids.length}`) } }));
    setDone(''); if (left) toast(`${left} сабақтың мәтіні толық аударылмай, қазақша қалды. Кейінірек қайта жүктеп көріңіз.`, true) };
  const pack = async (t: number) => { setPacking(t); try { const own = await (await import('../../shared/sheet.js')).sheets(grade, course.s, t); await turnAll(own.map(x => x.id), 'sheets'); const make = await import('../sheet'), list = own.map(make.sheetIn); await make.sheetDocx(list, say(`Жұмыс парақтары. ${title(course)}, ${grade}-сынып, ${t}-тоқсан`)) } catch { toast('Файл жасалмады. Қайталап көріңіз.', true) } setPacking(0) };
  const all = async (t: number) => { setSaving(t); try {
    const free = await samplesOf(grade) as Record<string, Core>, who = user && user.role !== 'admin' ? { teacher: user.name, school: user.school || '' } : {}, out: string[] = [];
    for (const x of sections) if (x.term === t) for (const l of x.lessons) out.push(qmj({ id: l.id, grade, course: title(course), topic: l.topic, section: x.name, objective: l.goals }, who, await handOf(l.id) || (free[l.id] ? fromSample(free[l.id]) : null)));
    await turnAll(sections.filter(x => x.term === t).flatMap(x => x.lessons.map(l => l.id)), 'plan');
    await saveDocx(out.join('\n'), `ҚМЖ. ${title(course)}, ${grade}-сынып, ${t}-тоқсан`);
  } catch { toast('Файл жасалмады. Қайталап көріңіз.', true) } setSaving(0) };
  return <><div className="coursehead"><img src={subjectArt(SUBJECTS[course.s])} alt="" width="800" height="600" /><div><a className="back" href={'#/lessons/' + grade}>Барлық пән</a><h2>{title(course)}, {grade}-сынып</h2><p>{count(course)} сабақ. Әрқайсысында презентация, ҚМЖ, жұмыс парағы, тест пен ойын бар.</p><div className="row"><a className="btn plain sm" href={`#/year/${grade}/${course.s}`}>ҚТЖ ашу</a><a className="btn plain sm" href={'#/books/' + grade}>Оқулықтары</a></div></div></div>
    {terms.map(t => <section className="quarter" key={t}><div className="qhead"><h3>{t}-тоқсан</h3><div className="row"><button className="btn plain sm" disabled={Boolean(saving)} onClick={() => all(t)}>{saving === t ? <Loader2 className="turn" size={16} /> : <Download size={16} />}Тоқсанның барлық ҚМЖ-сы, Word{saving === t && done && ' · ' + done}</button><button className="btn plain sm" disabled={Boolean(packing)} onClick={() => pack(t)}>{packing === t ? <Loader2 className="turn" size={16} /> : <Download size={16} />}Тоқсанның жұмыс парақтары, Word{packing === t && done && ' · ' + done}</button></div></div>{sections.map((x, i) => x.term === t && <div key={i} className="unit"><h4>{x.name}</h4><ol className="lessons">{x.lessons.map(l => { const t = tests.find(t => t.last === l.id); return <Fragment key={l.id}><li><a href={'#/lesson/' + l.id}><i>{++n}</i><span>{l.topic}</span>{mark(l.id)}</a></li>{t && <li className="exam"><a href={'#/lesson/' + t.id}><FileText size={19} /><span>БЖБ №{t.no}. {t.name}</span><em>Дайын</em></a></li>}</Fragment> })}</ol></div>)}
      {exams && grade >= 2 && <ol className="lessons"><li className="exam"><a href={`#/lesson/${grade}-${course.s}-t${t}`}><FileText size={19} /><span>{grade >= 5 ? 'ТЖБ' : 'Аралық бағалау'}. {t}-тоқсан</span><em>Дайын</em></a></li></ol>}</section>)}</>;
}

/** A document as it will be printed. */
export function Paper({ md }: { md: string }) {
  const blocks = useMemo(() => parseBlocks(md), [md]), text = (s: string) => runs(say(s)).map((r, i) => r.b ? <b key={i}>{r.s}</b> : <span key={i}>{r.s}</span>);
  return <div className="scroll sheetbox"><div className={'paper ready' + (isWide(blocks) ? ' wide' : '') + (isPlan(blocks) ? ' qmj' : '')}>{blocks.map((b, i) => b.t === 'h' ? b.level === 1 ? <h2 key={i} className="h1">{say(b.text)}</h2> : <h3 key={i}>{say(b.text)}</h3> : b.t === 'p' ? <p key={i}>{text(b.text)}</p> : b.t === 'page' ? <hr key={i} className="pagecut" /> : b.t === 'box' ? <div key={i} className="answerbox" style={{ height: b.n * 32 }} /> : b.t === 'lines' ? <div key={i} className="answerlines" style={{ height: b.n * 32 }} /> : b.t === 'table' ? <table key={i}><colgroup>{widths(b.rows[0].length, isPlan(blocks), b.rows[0].at(-1), isExam(blocks)).map((w, k) => <col key={k} style={{ width: w + '%' }} />)}</colgroup><tbody>{b.rows.map((r, y) => <tr key={y}>{r.map((c, x) => { const T = (b.head ? y === 0 : x === 0) ? 'th' : 'td'; return <T key={x}>{text(c)}</T> })}</tr>)}</tbody></table> : null)}</div></div>;
}
/** Slides one by one with arrows, the way they will look on the board. */
export function Deck({ slides, subject }: { slides: Slide[]; subject: string }) {
  const box = useRef<HTMLDivElement>(null), [big, turn] = useBig(box), [at, setAt] = useState(0), [open, setOpen] = useState(false), s = slides[Math.min(at, slides.length - 1)], move = (n: number) => { setAt(Math.max(0, Math.min(slides.length - 1, n))); setOpen(false) };
  useEffect(() => { setAt(0); setOpen(false) }, [slides]);
  useEffect(() => { if (!big) return; const f = (e: KeyboardEvent) => { if (['ArrowRight', 'PageDown'].includes(e.key)) move(at + 1); else if (['ArrowLeft', 'PageUp'].includes(e.key)) move(at - 1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) });
  return <div className={'deckview' + (big ? ' zoomed' : '')} ref={box}><div className="dstage" onDoubleClick={turn}><SlideView key={at} slide={s} subject={subject} open={open} /></div><div className="row deckbar"><button className="btn plain" disabled={!at} aria-label="Алдыңғы слайд" onClick={() => move(at - 1)}><ChevronLeft size={20} /></button><span aria-live="polite">{at + 1} / {slides.length}</span><button className="btn plain" disabled={at === slides.length - 1} aria-label="Келесі слайд" onClick={() => move(at + 1)}><ChevronRight size={20} /></button>{(s.answer || s.q) && <button className="btn plain" onClick={() => setOpen(!open)}>{open ? 'Жауапты жасыру' : 'Жауабын көру'}</button>}<button className="btn plain dbig" onClick={turn}>{big ? <Minimize2 size={18} /> : <Maximize2 size={18} />}{big ? 'Кішірейту' : 'Үлкейту'}</button></div></div>;
}
type Got = { lesson: Found; content: (Core & { md?: string }) | null; film?: boolean; free?: boolean };
const TABS = [['deck', 'Презентация'], ['plan', 'ҚМЖ'], ['sheet', 'Жұмыс парағы'], ['game', 'Тест пен ойын'], ['film', 'Бейнесабақ']] as const;
export function LessonPage({ id }: { id: string }) {
  const { user, status, toast } = useApp(), first = useLoad<Got>('lesson?id=' + encodeURIComponent(id)), [made, setMade] = useState<Got | null>(null), data = made || first.data, [busy, setBusy] = useState(false), [error, setError] = useState(''), [tab, setTab] = useState<typeof TABS[number][0]>('deck'), [play, setPlay] = useState(''), [flag, setFlag] = useState<string | null>(null), [saving, setSaving] = useState(''), [hand, setHand] = useState<Hand | null>(), [uses, setUses] = useState(0), [ready, setReady] = useState<'deck' | 'plan' | 'sheet'>('deck');
  useEffect(() => { let on = true; setHand(undefined); handOf(id).catch(() => null).then(x => { if (on) setHand(x) }); return () => { on = false } }, [id]);
  const l = data?.lesson, got = data?.content, deck = useDeck(l && !l.kind ? id : '', got || null, Boolean(data)), c = deck?.own ? deck.core as Core & { md?: string } : got, shown = !l || l.kind ? '' : (c0 => c0 ? tab === 'sheet' ? '' : tab === 'film' ? data!.film ? 'film' : '' : tab === 'plan' ? 'plan' : 'deck' : ready === 'sheet' ? '' : ready)(deck?.own || got), r = useRu(id, shown || 'deck', Boolean(shown && data && (shown === 'plan' || deck))), admin = user?.role === 'admin', me = { teacher: user && !admin ? user.name : '', school: user?.school || '' };
  const o = useMemo(() => l && { subject: l.course, grade: l.grade, topic: l.topic, section: l.section, objective: l.objective, ...me }, [l, user]), core = c && !l!.kind ? c : null;
  const film = useMemo(() => core && l && !(shown === 'film' && r.wait) ? filmOf(lang === 'ru' ? { ...core, ...turned(filmText(core), say) } : core, l) : null, [core, l, r.v, r.wait, shown]);
  // The plan is put together here from the programme and hand-written material. No AI, no waiting, open to everyone.
  const plan = useMemo(() => !l || !o || l.kind || hand === undefined ? '' : qmj({ ...l, objective: l.objective || '' }, { teacher: o.teacher, school: o.school }, hand || (core && data?.free ? fromSample(core) : null)), [l, o, hand, core, data]);
  const slides = useMemo(() => deck && o && !(shown === 'deck' && r.wait) ? deckOf(deck.core, o) : [], [deck, o, r.v, r.wait, shown]), md = useMemo(() => !c || !o ? '' : c.md ?? (tab === 'plan' ? plan : ''), [c, o, tab, plan]);
  if (first.error) return <Note bad>{first.error}</Note>; if (!data || !l || !o) return <Spin />;
  const name = `ҚМЖ. ${l.topic}`;
  const make = async (again = false) => { setBusy(true); setError(''); try { setMade(await call<Got>('POST', 'lesson', { id, again })); toast('Дайын. Сабаққа дейін бір қарап шығыңыз.') } catch (e) { setError((e as Error).message) } setBusy(false); setUses(x => x + 1) };
  const act = async (what: string, f: () => Promise<unknown>) => { setSaving(what); try { await f() } catch (e) { toast((e as Error).message, true) } setSaving('') };
  const flagbox = flag !== null && <Modal title="Қай жері қате?" close={() => setFlag(null)}><form className="form one" onSubmit={async e => { e.preventDefault(); try { await call('POST', 'lesson-note', { id, text: flag }); setFlag(null); toast('Рахмет, әкімші көріп, түзетеді') } catch (x) { toast((x as Error).message, true) } }}><Field label="Қатені қысқаша жазыңыз"><textarea required minLength={3} maxLength={500} rows={3} value={flag} onChange={e => setFlag(e.target.value)} /></Field><button className="btn">Жіберу</button></form></Modal>, report = user && <button className="btn plain" onClick={() => setFlag('')}><Flag size={17} />Қате таптым</button>;
  const pptx = <div className="row tools"><button className="btn" disabled={Boolean(saving)} onClick={() => act('pptx', async () => (await import('../deck')).saveDeck(slides, l.topic, l.subject))}>{saving === 'pptx' ? <Loader2 className="turn" size={18} /> : <Download size={18} />}PowerPoint жүктеу</button></div>;
  if (play && core) return <Player set={gameIn(core, o)} mode={play} exit={() => setPlay('')} />;
  return <><a className="back" href={`#/lessons/${l.grade}/${SUBJECTS.indexOf(l.subject)}`}>{l.course}, {l.grade}-сынып</a>
    <div className="lessonhead"><div><h1>{l.kind ? `${say(l.exam || '')}${l.no ? ' №' + l.no : ''}. ${say(l.kind === 't' ? l.term + '-тоқсан' : l.section)}` : l.topic}</h1><p className="sub">{l.kind ? l.topic : <>{l.term}-тоқсан. {l.section}</>}</p></div>{deck && !l.kind && <a className="btn gold big" href={'#/board/' + l.id}><Play size={21} />Сабақты бастау</a>}</div>
    {data.free && <p className="openline">Бұл — үлгі сабақ. Бейнесабағы да тегін.</p>}
    {l.objective && <details className="goals" open={!c && !l.kind}><summary>Оқу мақсаты</summary>{l.objective.split('\n').map(x => <p key={x}>{x}</p>)}</details>}
    {l.kind ? <><ExamView id={l.id} /><div className="row foot">{report}<p>Тақырып пен оқу мақсаты ресми бағдарламадан алынған. Сыныпқа берер алдында бір қарап шығыңыз.</p></div></> : <>
    {!c && <div className="seg" role="group" aria-label="Дайын құжат"><button type="button" aria-pressed={ready === 'deck'} onClick={() => setReady('deck')}>Слайд</button><button type="button" aria-pressed={ready === 'plan'} onClick={() => setReady('plan')}>ҚМЖ</button><button type="button" aria-pressed={ready === 'sheet'} onClick={() => setReady('sheet')}>Жұмыс парағы</button></div>}
    {shown && <Turned r={r} />}
    {!c && ready === 'deck' && (r.wait ? null : slides.length ? <>{pptx}<Deck slides={slides} subject={l.subject} /></> : <Spin />)}
    {!c && ready === 'sheet' && <SheetView id={l.id} />}
    {!c && ready === 'plan' && plan && !r.wait && <section className="qmjbox"><div className="qmjhead"><div><h2>Қысқа мерзімді жоспар</h2><p>Дайын, тегін. Жүктеп алып, күні мен сыныбыңызды жазыңыз.</p></div><div className="row"><button className="btn gold big" disabled={Boolean(saving)} onClick={() => act('plan', () => saveDocx(plan, 'ҚМЖ. ' + l.topic))}>{saving === 'plan' ? <Loader2 className="turn" size={20} /> : <Download size={20} />}Word жүктеу</button><button className="btn plain" onClick={() => { if (!printDoc(plan, 'ҚМЖ. ' + l.topic)) toast('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.', true) }}><Printer size={18} />Басып шығару</button></div></div><Paper md={plan} /></section>}
    {!c ? <div className="locked"><Sparkles size={30} /><h2>Тест, ойын, толық нұсқа</h2><p>ЖИ осы сабаққа 8 сұрақ, ойын және ұзағырақ слайд жазады. Бір рет дайындалған соң, ол сақталып, келесіде бірден ашылады.</p>{error && <Note bad>{error}</Note>}{!user ? <><p>Жаңа сабақ дайындау үшін аккаунт керек, ол тегін.</p><div className="row"><a className="btn gold" href="#/register">Аккаунт ашу</a><a className="btn plain" href="#/login">Кіру</a></div></> : <><Left n={uses} /><button className="btn gold" disabled={busy || !status.ai} onClick={() => make()}>{busy ? <Loader2 className="turn" size={19} /> : <Sparkles size={19} />}{busy ? 'Дайындалуда…' : 'Дайындау'}</button></>}{!status.ai && <Note>ЖИ кілті қосылмаған, сондықтан жаңа сабақ дайындалмайды.</Note>}<Writing busy={busy} /></div>
        : <><div className="tabs four five5" role="tablist">{TABS.map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}</button>)}</div>
          {shown && r.wait ? null : tab === 'deck' && !slides.length ? <Spin /> : tab === 'deck' ? <>{pptx}<Deck slides={slides} subject={l.subject} /><p className="stages">{STAGES.map(([n, m]) => <span key={n}><b>{m} мин</b>{n}</span>)}</p></>
            : tab === 'film' ? !data.film ? <div className="locked"><LockKeyhole size={30} /><h2>Бейнесабақ жазылыммен ашылады</h2><p>{l.grade}-сынып: айына <Cost p="month" g={l.grade} />, жылына <Cost p="year" g={l.grade} />. Қалған файлдардың бәрі тегін.</p><div className="row"><a className="btn gold" href={user ? '#/price/' + l.grade : '#/register'} onClick={() => { if (!user) sessionStorage.setItem('want', 'price/' + l.grade) }}>{user ? 'Жазылу' : 'Аккаунт ашу'}</a></div></div> : r.busy ? null : <FilmBox d={film!} voice={Boolean(user)} /> : tab === 'game' ? <><div className="row tools"><LiveIf user={Boolean(user)}><LiveButton set={() => gameIn(core!, o)} className="btn gold" /><QuestButton set={() => gameIn(core!, o)} /></LiveIf><Html set={gameIn(core!, o)} plain /></div>
              <details className="goals"><summary>{core!.questions.length} сұрақ пен жауабы</summary><ol className="qa">{gameIn(core!, o).questions.map((q, i) => <li key={i}>{q.q} <b>{q.options[q.answer]}</b>{q.why && <small>{q.why}</small>}</li>)}</ol></details><h2>Осы сабақпен ойнау</h2><Modes pick={setPlay} /></>
              : tab === 'sheet' ? <SheetView id={l.id} core={core} /> : <><div className="row tools"><button className="btn" disabled={Boolean(saving)} onClick={() => act('docx', () => saveDocx(md, name))}>{saving === 'docx' ? <Loader2 className="turn" size={18} /> : <Download size={18} />}Word жүктеу</button><button className="btn plain" onClick={() => { if (!printDoc(md, name)) toast('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.', true) }}><Printer size={18} />Басып шығару</button></div>{!me.teacher && tab === 'plan' && !admin && <p className="sub">Аккаунтпен кірсеңіз, аты-жөніңіз бен мектебіңіз өзі жазылады.</p>}<Paper md={md} /></>}
          <div className="row foot">{report}{admin && !data.free && !deck?.own && <button className="btn plain" disabled={busy} onClick={() => { if (confirm('Сабақ қайта жасалады, бұрынғысы ауысады. Жалғастырасыз ба?')) make(true) }}><RefreshCw size={17} />{busy ? 'Жасалуда…' : 'Қайта жасау'}</button>}<p>{data.free || deck?.own || tab === 'plan' ? '' : 'Мазмұны ЖИ көмегімен дайындалған. '}Тақырып пен оқу мақсаты ресми бағдарламадан алынған. Сабаққа дейін бір тексеріп шығыңыз.</p></div>{error && <Note bad>{error}</Note>}</>}</>}
    {flagbox}</>;
}
const LiveIf = ({ user, children }: { user: boolean; children: ReactNode }) => user ? <>{children}</> : null;
