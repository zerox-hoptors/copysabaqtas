import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import { Copy, Download, DoorOpen, Loader2, Pencil, Play, Plus, Radio, Share2, Sparkles, Trash2 } from 'lucide-react';
import { bankSet, type GameSet, type Question } from '../bank';
import { call, GAME, go, SUBJECTS, useApp, useLoad, useRoute, type Material } from '../api';
import { ART3D, MODES } from '../games/list';
import { Modes } from '../games/Modes';
import { Player } from '../games/Player';
import { saveHtml } from '../games/save';
import { Field, Grades, Logo, Modal, More, Note, Spin, Subjects, Writing } from '../ui';
import { Rows } from './Home';
import { Frame, ModelBox } from './Make';
import { toolOf } from '../media/kinds';
import { LiveList, LiveStart } from './Live';

function useHtml() {
  const { toast } = useApp(), [busy, setBusy] = useState(false);
  return { busy, save: async (set: GameSet, mode = '') => { setBusy(true); try { await saveHtml(set, mode); toast('HTML файл жүктелді. Ол интернетсіз де ашылады.') } catch (e) { toast((e as Error).message, true) } setBusy(false) } };
}
/** Starts a game on the board that pupils join by QR or code. */
export function LiveButton({ set, className = 'btn', text = 'Тірі жарыс' }: { set: () => GameSet; className?: string; text?: string }) { const [s, setS] = useState<GameSet | null>(null); return <><button className={className} onClick={() => setS(set())}><Radio size={18} />{text}</button>{s && <LiveStart set={s} close={() => setS(null)} />}</> }
const QuestStart = lazy(() => import('./Quest').then(m => ({ default: m.QuestStart }))), QuestList = lazy(() => import('./Quest').then(m => ({ default: m.QuestList })));
/** Teams escape from 3D rooms by answering the same questions. */
export function QuestButton({ set, className = 'btn', text = '3D квест' }: { set: () => GameSet; className?: string; text?: string }) { const [s, setS] = useState<GameSet | null>(null); return <><button className={className} onClick={() => setS(set())}><DoorOpen size={18} />{text}</button>{s && <Suspense fallback={null}><QuestStart set={s} close={() => setS(null)} /></Suspense>}</> }
export const Html = ({ set, plain }: { set: GameSet; plain?: boolean }) => { const h = useHtml(); return <button className={'btn' + (plain ? ' plain' : '')} disabled={h.busy} onClick={() => h.save(set)}>{h.busy ? <Loader2 className="turn" size={18} /> : <Download size={18} />}HTML жүктеу</button> };
type Brief = { objective: string; goal: string; section: string; quarter: string; level: string; source: string; notes: string };
const EMPTY: Brief = { objective: '', goal: '', section: '', quarter: '', level: 'mixed', source: '', notes: '' };
const LESSONS = ['ҚМЖ', 'Ашық сабақ'];
/** Everything besides the topic that the AI should take into account. */
function BriefFields({ b, put, lesson }: { b: Brief; put: (x: Partial<Brief>) => void; lesson: (m: Material) => void }) {
  const { toast } = useApp(), { data } = useLoad<{ materials: Material[] }>('materials'), plans = data?.materials.filter(m => LESSONS.includes(m.kind)) || [];
  const load = (id: string) => { if (id) call<{ material: Material }>('GET', 'material?id=' + id).then(r => { lesson(r.material); toast('Жоспардан алынды. Сұрақтар соған сай құрылады.') }, e => toast(e.message, true)) };
  return <div className="brief">{plans.length > 0 && <div className="wide"><Field label="Дайын ҚМЖ-дан алу" hint="Тақырыбы, пәні, сыныбы мен мазмұны өзі толады."><select value="" onChange={e => load(e.target.value)}><option value="">Жоспарды таңдаңыз</option>{plans.map(m => <option key={m.id} value={m.id}>{m.title} ({m.subject}, {m.grade}-сынып)</option>)}</select></Field></div>}
    <Field label="Оқу мақсаты"><textarea rows={3} maxLength={1500} value={b.objective} placeholder="Кодымен бірге оқу бағдарламасынан көшіріңіз" onChange={e => put({ objective: e.target.value })} /></Field><Field label="Сабақ мақсаты"><textarea rows={3} maxLength={1000} value={b.goal} placeholder="Оқушы сабақ соңында не істей алады?" onChange={e => put({ goal: e.target.value })} /></Field>
    <details className="wide"><summary>Тағы нақтылау: бөлім, тоқсан, қиындығы, мәтін</summary><div className="brief"><Field label="Бөлім"><input maxLength={300} value={b.section} onChange={e => put({ section: e.target.value })} /></Field><div className="pair2"><Field label="Тоқсан"><select value={b.quarter} onChange={e => put({ quarter: e.target.value })}><option value="">Таңдалмаған</option>{[1, 2, 3, 4].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Қиындығы"><select value={b.level} onChange={e => put({ level: e.target.value })}><option value="mixed">Аралас</option><option value="easy">Жеңіл</option><option value="medium">Орташа</option><option value="hard">Күрделі</option></select></Field></div>
      <div className="wide"><Field label="Сабақ мәтіні" hint="Оқулықтан не конспектіден қойсаңыз, сұрақтар соған сүйенеді."><textarea rows={4} maxLength={8000} value={b.source} onChange={e => put({ source: e.target.value })} /></Field></div><div className="wide"><Field label="Қосымша тілек"><textarea rows={2} maxLength={1000} value={b.notes} placeholder="Мысалы: формулаға көбірек сұрақ болсын" onChange={e => put({ notes: e.target.value })} /></Field></div></div></details></div>;
}
/** Topic in, a saved set of questions out, ready for every game. */
function Maker({ play, made, set, saved }: { play: (s: GameSet, mode: string) => void; made: (s: GameSet, id: string) => void; set: GameSet | null; saved: string }) {
  const { user, status, toast } = useApp(), [topic, setTopic] = useState(''), [subject, setSubject] = useState(user?.subject && SUBJECTS.includes(user.subject) ? user.subject : SUBJECTS[0]), [grade, setGrade] = useState(5), [count, setCount] = useState(10), [language, setLanguage] = useState('kk'), [brief, setBrief] = useState(EMPTY), [busy, setBusy] = useState(false), [error, setError] = useState(''), [share, setShare] = useState('');
  const make = async (e: React.FormEvent) => {
    e.preventDefault(); if (!topic.trim()) { toast('Тақырыпты жазыңыз.', true); return }
    setBusy(true); setError('');
    try {
      const r = await call<{ game: Pick<GameSet, 'questions' | 'pairs'> }>('POST', 'generate', { ...brief, kind: GAME, topic, subject, grade, count, language }), title = topic.trim().slice(0, 200), s = { title, subject, ...r.game };
      // The questions stay on screen even when saving fails.
      let id = ''; try { id = (await call<{ id: string }>('POST', 'materials', { title, subject, grade, kind: GAME, content: JSON.stringify(r.game) })).id } catch (e) { toast('Жинақ сақталмады: ' + (e as Error).message, true) }
      made(s, id);
    } catch (e) { setError((e as Error).message) }
    setBusy(false);
  };
  return <section className="maker"><form onSubmit={make}><h2>Тақырыпты жазыңыз, сұрақтарын ЖИ құрайды</h2><Field label="Тақырып"><input maxLength={500} value={topic} placeholder="Мысалы: Фотосинтез" onChange={e => setTopic(e.target.value)} /></Field><Field label="Пән"><Subjects value={subject} set={setSubject} /></Field><Field label="Сынып"><Grades value={grade} set={setGrade} /></Field><Field label="Сұрақ саны"><select value={count} onChange={e => setCount(+e.target.value)}>{[6, 10, 15, 20].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Тілі"><select value={language} onChange={e => setLanguage(e.target.value)}><option value="kk">Қазақша</option><option value="ru">Орысша</option><option value="en">Ағылшынша</option></select></Field><details className="opt"><summary>Сабақ мақсатын, дайын ҚМЖ-ны не мәтінді қосу</summary><BriefFields b={brief} put={x => setBrief(o => ({ ...o, ...x }))} lesson={m => { setTopic(m.title); if (SUBJECTS.includes(m.subject)) setSubject(m.subject); setGrade(m.grade); setBrief(o => ({ ...o, source: m.content.slice(0, 8000) })) }} /></details><button className="btn" disabled={!status.ai || busy}>{busy ? <Loader2 className="turn" size={18} /> : <Sparkles size={18} />}{busy ? 'Құрастырылуда…' : 'Ойын құрастыру'}</button>{!status.ai && <Note>ЖИ кілті қосылмаған. Оған дейін «Ойнау» бетіндегі дайын сұрақтармен ойнай аласыз.</Note>}{error && <Note bad>{error}</Note>}<Writing busy={busy} /></form>
    {set && <div className="made"><h2>{set.title}</h2><p>{set.questions.length} сұрақ, {set.pairs.length} жұп дайын. ЖИ қателесуі мүмкін, сабаққа дейін жауаптарын қарап шығыңыз.</p><div className="row"><LiveButton set={() => set} /><QuestButton set={() => set} /><Html set={set} plain />{saved && <button className="btn plain" onClick={() => setShare(`${location.origin}/#/play/${saved}`)}><Share2 size={18} />Оқушыға жіберу</button>}{saved && <a className="btn plain" href={'#/game/' + saved}><Pencil size={18} />Түзету</a>}</div>
      <details><summary>Сұрақтар мен жауаптар</summary><ol>{set.questions.map((q, i) => <li key={i}>{q.q} <b>{q.options[q.answer]}</b></li>)}</ol><ul>{set.pairs.map(p => <li key={p[0]}><b>{p[0]}</b>: {p[1]}</li>)}</ul></details><h2>Осы сұрақтармен ойнау</h2><Modes pick={m => play(set, m)} /></div>}{share && <Share url={share} close={() => setShare('')} />}</section>;
}
export function Arena({ open }: { open?: boolean }) {
  const [, m = '', sub] = useRoute(), { user } = useApp(), name = decodeURIComponent(sub || ''), [mode, setMode] = useState(open && MODES.some(x => x.id === m) ? m : ''), [subject, setSubject] = useState(SUBJECTS.includes(name) ? name : user?.subject && SUBJECTS.includes(user.subject) ? user.subject : 'Қазақ тілі');
  const bank = useMemo(() => bankSet(subject), [subject]), [chosen, setChosen] = useState<{ set: GameSet; id: string } | null>(null), set = chosen?.set || bank, [ai, setAi] = useState<{ set: GameSet; id: string } | null>(null), [own, setOwn] = useState<GameSet | null>(null), html = useHtml();
  useEffect(() => { if (open && MODES.some(x => x.id === m)) setMode(m); if (!open && m === 'play' && MODES.some(x => x.id === sub)) { setMode(sub); return () => setMode('') } }, [m, sub]);
  if (mode) return <Player set={own || set} mode={mode} save={m => html.save(own || set, m)} exit={() => { setMode(''); setOwn(null); if (open) go('arena//' + encodeURIComponent(subject)); else if (m === 'play') go('games') }} />;
  const what = m === 'live' ? 'Тірі жарыс' : m === 'quest' ? '3D квест' : '', tab = m === 'ai' || m === 'mine' ? m : 'play';
  const source = <Source subject={subject} setSubject={setSubject} chosen={chosen} choose={setChosen} ai={ai} set={set} />;
  const live = <section className="way wlive" style={{ backgroundImage: `url(${ART3D.space})` }}><div><h2>Тірі жарыс</h2><p>Тақтаға QR шығады, оқушылар телефоннан кіріп, бірге жауап береді.</p><LiveButton set={() => set} className="btn gold big" text="Жарысты бастау" /></div></section>, quest = <section className="way wquest"><div><h2>3D квест</h2><p>Топтар төрт 3D бөлмеден сұрақ шешіп, кодты тауып қашып шығады.</p><QuestButton set={() => set} className="btn gold big" text="Квестті бастау" /></div></section>;
  const body = open ? <><div className="head"><h1>Ойындар</h1><Subjects value={subject} set={setSubject} /></div><Modes pick={setMode} /></>
    : what ? <><h1>{what}</h1>{source}<div className="ways one">{m === 'live' ? live : quest}</div>{m === 'live' ? <LiveList /> : <Suspense fallback={null}><QuestList /></Suspense>}</>
    : <><h1>Ойындар</h1><nav className="tabs big" aria-label="Ойындар бөлімі">{[['play', 'Ойнау'], ['ai', 'ЖИ-мен құрау'], ['mine', 'Менікі']].map(([k, n]) => <a key={k} href={'#/games' + (k === 'play' ? '' : '/' + k)} aria-current={tab === k ? 'page' : undefined}>{n}</a>)}</nav>
      {tab === 'ai' ? <Maker set={ai?.set || null} saved={ai?.id || ''} made={(set, id) => { setAi({ set, id }); setChosen({ set, id: id || 'ai' }) }} play={(s, m) => { setOwn(s); setMode(m) }} />
        : tab === 'mine' ? <><Mine key={ai?.id} play={(set, id) => { setChosen({ set, id }); go('games') }} /><LiveList /><Suspense fallback={null}><QuestList /></Suspense></>
        : <>{source}<div className="ways">{live}{quest}</div><h2 className="onboard">Тақтада не компьютерде ойнау</h2><Modes pick={setMode} /></>}</>;
  return open ? <div className="arena"><header><a href="#/"><Logo /></a><a className="btn" href={user ? '#/games' : '#/login'}>{user ? 'Кабинет' : 'Кіру'}</a></header><main className="work">{body}</main></div> : body;
}
/** Which questions the games use: a ready bank, the teacher's own set or the one the AI has just made. */
function Source({ subject, setSubject, chosen, choose, ai, set }: { subject: string; setSubject: (s: string) => void; chosen: { set: GameSet; id: string } | null; choose: (x: { set: GameSet; id: string } | null) => void; ai: { set: GameSet; id: string } | null; set: GameSet }) {
  const { toast } = useApp(), { data } = useLoad<{ materials: Material[] }>('materials'), own = data?.materials.filter(m => m.kind === GAME && m.id !== ai?.id) || [], [busy, setBusy] = useState(false);
  const pick = async (v: string) => {
    const [kind, id] = [v.slice(0, 1), v.slice(2)];
    if (kind === 'b') { choose(null); setSubject(id); return }
    if (ai && id === (ai.id || 'ai')) { choose({ set: ai.set, id }); return }
    setBusy(true); try { choose({ set: parse((await call<{ material: Material }>('GET', 'material?id=' + id)).material), id }) } catch (e) { toast((e as Error).message, true) } setBusy(false);
  };
  return <div className="source"><Field label="Қай сұрақтармен ойнаймыз?"><select disabled={busy} value={chosen ? 'm:' + chosen.id : 'b:' + subject} onChange={e => pick(e.target.value)}>{ai && <optgroup label="ЖИ жаңа құраған"><option value={'m:' + (ai.id || 'ai')}>{ai.set.title}</option></optgroup>}{own.length > 0 && <optgroup label="Менің жинақтарым">{own.map(m => <option key={m.id} value={'m:' + m.id}>{m.title} ({m.subject}, {m.grade}-сынып)</option>)}</optgroup>}<optgroup label="Дайын сұрақтар">{SUBJECTS.map(s => <option key={s} value={'b:' + s}>{s}</option>)}</optgroup></select></Field><p>{set.questions.length} сұрақ, {set.pairs.length} жұп</p><a className="btn plain" href="#/games/ai"><Sparkles size={18} />Жаңа сұрақ құрау</a><Html set={set} plain /></div>;
}
function Mine({ play }: { play: (s: GameSet, id: string) => void }) {
  const { data, error, reload } = useLoad<{ materials: Material[] }>('materials'), { toast } = useApp(), list = data?.materials.filter(m => m.kind === GAME) || [];
  return <><div className="head"><h2>Менің жинақтарым</h2><a className="btn" href="#/game/new"><Plus size={18} />Жаңа жинақ</a></div>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : list.length ? <More list={list} n={8}>{part => <Rows list={part} play={async m => { try { play(parse((await call<{ material: Material }>('GET', 'material?id=' + m.id)).material), m.id) } catch (e) { toast((e as Error).message, true) } }} remove={async m => { if (confirm(`«${m.title}» өшірілсін бе?`)) try { await call('DELETE', 'materials', { id: m.id }); reload() } catch (e) { toast((e as Error).message, true) } }} />}</More> : <p className="empty">Бір жинаққа сұрақ пен жұптарды жазасыз, сонда барлық ойынның бәрі сол сұрақтармен ойналады.</p>}</>;
}
const parse = (m: { title: string; subject: string; content: string }): GameSet => { let c: Partial<GameSet> = {}; try { c = JSON.parse(m.content) } catch { /* old format */ } return { title: m.title, subject: m.subject, questions: Array.isArray(c.questions) ? c.questions : [], pairs: Array.isArray(c.pairs) ? c.pairs : [] } };
/** What a pupil sees behind a link: a 3D model, a simulation, a lesson page or a set of games. */
export function Shared({ id }: { id: string }) {
  const { data, error } = useLoad<{ game: { title: string; subject: string; grade: number; kind: string; content: string } }>('play?id=' + encodeURIComponent(id || '')), tool = data && toolOf(data.game.kind), d = useMemo(() => { try { return tool ? JSON.parse(data!.game.content) : null } catch { return null } }, [data]);
  if (!data || !tool || !d) return data && !tool ? <SharedGame game={data.game} /> : <div className="arena"><header><a href="#/"><Logo /></a></header><main className="work">{error || data ? <Note bad>{error || 'Файл бүлінген.'}</Note> : <Spin />}</main></div>;
  return tool === 'model' ? <div className="arena"><header><a href="#/"><Logo /></a></header><main className="work"><h1>{d.title}</h1><ModelBox d={d} /></main></div> : <div className="fullpage"><Frame html={d.html} title={d.title} /></div>;
}
function SharedGame({ game }: { game: { title: string; subject: string; grade: number; content: string } }) {
  const [mode, setMode] = useState(''), set = useMemo(() => parse(game), [game]), html = useHtml();
  if (mode) return <Player set={set} mode={mode} save={m => html.save(set, m)} exit={() => setMode('')} />;
  return <div className="arena"><header><a href="#/"><Logo /></a></header><main className="work"><h1>{set.title}</h1><p className="sub">{game.subject}, {game.grade}-сынып. Ойынды таңдаңыз.</p><Modes pick={setMode} /></main></div>;
}

const blankQ = (): Question => ({ q: '', options: ['', '', '', ''], answer: 0, why: '' });
export function GameEditor({ id }: { id: string }) {
  const fresh = id === 'new' || !id, { user, status, toast } = useApp(), [loaded, setLoaded] = useState(fresh), [fail, setFail] = useState('');
  const [f, setF] = useState({ title: '', subject: user!.subject || SUBJECTS[0], grade: 5, questions: [blankQ()], pairs: [['', '']] as [string, string][] }), [mine, setMine] = useState(true), [topic, setTopic] = useState(''), [brief, setBrief] = useState(EMPTY), [count, setCount] = useState(10), [busy, setBusy] = useState(''), [mode, setMode] = useState(''), [pick, setPick] = useState(false), [share, setShare] = useState(''), html = useHtml();
  useEffect(() => { if (!fresh) call<{ material: Material; mine: boolean }>('GET', 'material?id=' + id).then(r => { setF({ ...parse(r.material), grade: r.material.grade }); setMine(r.mine); setLoaded(true) }, e => setFail(e.message)) }, [id]);
  const put = (x: Partial<typeof f>) => setF(o => ({ ...o, ...x })), putQ = (i: number, x: Partial<Question>) => put({ questions: f.questions.map((q, k) => k === i ? { ...q, ...x } : q) });
  const clean = () => ({ questions: f.questions.map(q => ({ ...q, q: q.q.trim(), options: q.options.map(o => o.trim()) })).filter(q => q.q && q.options.every(Boolean) && new Set(q.options).size === 4), pairs: f.pairs.map(p => [p[0].trim(), p[1].trim()] as [string, string]).filter(p => p[0] && p[1]) });
  const half = f.questions.filter(q => q.q.trim() || q.options.some(o => o.trim())).length - clean().questions.length;
  const save = async () => {
    const c = clean();
    if (!f.title.trim()) { toast('Жинақтың атауын жазыңыз.', true); return }
    if (!c.questions.length && !c.pairs.length) { toast('Кемінде бір толық сұрақ не жұп қосыңыз.', true); return }
    if (half && !confirm(`${half} сұрақ толық емес (төрт нұсқасы әртүрлі болуы керек) және сақталмайды. Жалғастырасыз ба?`)) return;
    setBusy('save');
    try { const r = await call<{ id: string }>('POST', 'materials', { id: fresh || !mine ? undefined : id, title: f.title, subject: f.subject, grade: f.grade, kind: GAME, content: JSON.stringify(c) }); toast('Жинақ сақталды'); if (r.id !== id) go('game/' + r.id); return r.id } catch (e) { toast((e as Error).message, true) } finally { setBusy('') }
  };
  const make = async () => {
    if (!topic.trim()) { toast('Тақырыпты жазыңыз.', true); return }
    setBusy('ai');
    try { const r = await call<{ game: Pick<GameSet, 'questions' | 'pairs'> }>('POST', 'generate', { ...brief, kind: GAME, topic, subject: f.subject, grade: f.grade, count }), c = clean(); put({ title: f.title || topic, questions: [...c.questions, ...r.game.questions], pairs: [...c.pairs, ...r.game.pairs] }); toast('Сұрақтар қосылды. Жауаптарын тексеріп шығыңыз.') } catch (e) { toast((e as Error).message, true) }
    setBusy('');
  };
  if (fail) return <Note bad>{fail}</Note>;
  if (!loaded) return <Spin />;
  const full = () => ({ title: f.title || 'Ойын', subject: f.subject, ...clean() });
  if (mode) return <Player set={full()} mode={mode} save={m => html.save(full(), m)} exit={() => setMode('')} />;
  return <div className="gedit"><h1>{fresh ? 'Жаңа ойын жинағы' : f.title}</h1>
    <div className="row tools"><button className="btn" onClick={() => setPick(true)}><Play size={18} />Ойнау</button><LiveButton set={full} className="btn gold" /><QuestButton set={full} className="btn" /><button className="btn plain" disabled={Boolean(busy)} onClick={save}>{busy === 'save' ? 'Сақталуда…' : mine ? 'Сақтау' : 'Көшірмесін сақтау'}</button>{!fresh && <button className="btn plain" onClick={() => setShare(`${location.origin}/#/play/${id}`)}><Share2 size={18} />Оқушыға жіберу</button>}<button className="btn plain" disabled={html.busy} onClick={() => { const s = full(); if (s.questions.length + s.pairs.length) html.save(s); else toast('Алдымен сұрақ не жұп қосыңыз.', true) }}><Download size={18} />HTML жүктеу</button><button className="btn plain" onClick={() => { const b = bankSet(f.subject), c = clean(); put({ title: f.title || b.title, questions: [...c.questions, ...b.questions], pairs: [...c.pairs, ...b.pairs] }) }}>Дайын сұрақ қосу</button></div>
    <div className="form"><Field label="Атауы"><input maxLength={200} value={f.title} onChange={e => put({ title: e.target.value })} /></Field><Field label="Пән"><Subjects value={f.subject} set={subject => put({ subject })} /></Field><Field label="Сынып"><Grades value={f.grade} set={grade => put({ grade })} /></Field></div>
    <div className="aibox"><Field label="Тақырып бойынша ЖИ сұрақ құрсын"><input maxLength={500} value={topic} placeholder="Мысалы: Фотосинтез" onChange={e => setTopic(e.target.value)} /></Field><Field label="Саны"><select value={count} onChange={e => setCount(+e.target.value)}>{[6, 10, 15, 20].map(x => <option key={x}>{x}</option>)}</select></Field><details className="opt"><summary>Сабақ мақсатын, дайын ҚМЖ-ны не мәтінді қосу</summary><BriefFields b={brief} put={x => setBrief(o => ({ ...o, ...x }))} lesson={m => { setTopic(m.title); put({ grade: m.grade, ...(SUBJECTS.includes(m.subject) ? { subject: m.subject } : {}) }); setBrief(o => ({ ...o, source: m.content.slice(0, 8000) })) }} /></details><button className="btn" disabled={!status.ai || Boolean(busy)} onClick={make}>{busy === 'ai' ? <Loader2 className="turn" size={18} /> : <Sparkles size={18} />}{busy === 'ai' ? 'Құрастырылуда…' : 'Құрастыру'}</button>{!status.ai && <small>ЖИ кілті қосылмаған.</small>}</div>
    <h2>Сұрақтар</h2><ol className="qs">{f.questions.map((q, i) => <li key={i}><div className="qh"><input aria-label={`${i + 1}-сұрақ`} placeholder="Сұрақ" maxLength={300} value={q.q} onChange={e => putQ(i, { q: e.target.value })} /><button className="icon" aria-label={`${i + 1}-сұрақты өшіру`} onClick={() => put({ questions: f.questions.filter((_, k) => k !== i) })}><Trash2 size={18} /></button></div>
      <div className="opts">{q.options.map((o, k) => <label key={k} className={q.answer === k ? 'ok' : ''}><input type="radio" name={'q' + i} aria-label={`${k + 1}-нұсқа дұрыс`} checked={q.answer === k} onChange={() => putQ(i, { answer: k })} /><input aria-label={`${k + 1}-нұсқа`} placeholder={`${k + 1}-нұсқа`} maxLength={120} value={o} onChange={e => putQ(i, { options: q.options.map((x, z) => z === k ? e.target.value : x) })} /></label>)}</div><input aria-label="Түсіндірме" placeholder="Түсіндірме (міндетті емес)" maxLength={400} value={q.why} onChange={e => putQ(i, { why: e.target.value })} /></li>)}</ol>
    <button className="btn plain" onClick={() => put({ questions: [...f.questions, blankQ()] })}><Plus size={18} />Сұрақ қосу</button>
    <h2>Жұптар</h2><p className="sub">Сәйкестендіру, «Жұбын тап» және сөз ойындары осы жұптарды қолданады.</p><ul className="ps">{f.pairs.map((p, i) => <li key={i}><input aria-label="Ұғым" placeholder="Ұғым" maxLength={100} value={p[0]} onChange={e => put({ pairs: f.pairs.map((x, k) => k === i ? [e.target.value, x[1]] : x) })} /><input aria-label="Жұбы" placeholder="Анықтамасы не жұбы" maxLength={160} value={p[1]} onChange={e => put({ pairs: f.pairs.map((x, k) => k === i ? [x[0], e.target.value] : x) })} /><button className="icon" aria-label="Жұпты өшіру" onClick={() => put({ pairs: f.pairs.filter((_, k) => k !== i) })}><Trash2 size={18} /></button></li>)}</ul>
    <button className="btn plain" onClick={() => put({ pairs: [...f.pairs, ['', '']] })}><Plus size={18} />Жұп қосу</button>
    {pick && <Modal title="Ойынды таңдаңыз" close={() => setPick(false)}><Modes pick={m => { setPick(false); setMode(m) }} /></Modal>}{share && <Share url={share} close={() => setShare('')} />}</div>;
}
function Share({ url, close }: { url: string; close: () => void }) {
  const [src, setSrc] = useState(''), { toast } = useApp();
  useEffect(() => { QRCode.toDataURL(url, { width: 480, margin: 2, color: { dark: '#17233b' } }).then(setSrc) }, [url]);
  return <Modal title="Оқушыға жіберу" close={close}><p>Оқушы аккаунтсыз кіреді. Сақталған соңғы нұсқасы ашылады.</p>{src && <img className="qr" src={src} alt="Ойын сілтемесінің QR коды" />}<div className="copy"><input readOnly value={url} aria-label="Сілтеме" onFocus={e => e.target.select()} /><button className="btn" onClick={() => navigator.clipboard.writeText(url).then(() => toast('Сілтеме көшірілді'), () => toast('Сілтемені қолмен белгілеп көшіріңіз.', true))}><Copy size={18} />Көшіру</button></div></Modal>;
}
