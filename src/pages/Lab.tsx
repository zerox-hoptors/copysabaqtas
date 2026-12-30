import { useEffect, useMemo, useRef, useState } from 'react';
import { Check, Download, FileText, LockKeyhole, Maximize, Plus, RotateCcw, Trash2, X } from 'lucide-react';
import { CALC, type Read, type Vals } from '../../shared/lab/calc.js';
import { LABS, type Lab } from '../../shared/lab/list.js';
import { GRADES } from '../../shared/price.js';
import { shuffle } from '../bank';
import { labBack, labText } from '../../shared/words.js';
import { useApp, useLoad } from '../api';
import { lang, say } from '../lang';
import { Turned, useWhole } from '../lang/lesson';
import { saveDocx } from '../export';
import { filmOfLab } from '../media/lesson';
import type { Bench } from '../three/lab';
import { Chips, Note, Spin } from '../ui';
import { saveTables } from './Live';
import { FilmBox } from './Film';
import { Cost } from './Price';
import '../lab.css';

const PICS = import.meta.glob<string>('../assets/lab/*.webp', { eager: true, import: 'default' });
type Slider = [string, string, number, number, number, number, string] | [string, string, string[], number];
type Full = { slide: Slider[]; read: [string, string, string, number][]; goals: [string, Record<string, [number, number] | string>][]; quiz: string[][]; tell: [string, string, string][] };
const met = (want: Full['goals'][number][1], s: Read) => Object.entries(want).every(([k, w]) => Array.isArray(w) ? typeof s[k] === 'number' && (s[k] as number) >= w[0] - 1e-6 && (s[k] as number) <= w[1] + 1e-6 : s[k] === w);
const isPick = (s: Slider): s is [string, string, string[], number] => Array.isArray(s[2]);
const show = (x: number | string, d: number) => typeof x === 'string' ? x : !Number.isFinite(x) ? '∞' : x.toFixed(d).replace('.', ',').replace(/^-(?=0(,0*)?$)/, '').replace('-', '−');
/** Which grades are open for whoever looks at the page. */
export function useMine() { const { data } = useLoad<{ grades: number[]; admin: boolean }>('mine'); return { ready: Boolean(data), open: (g: number) => Boolean(data?.admin || data?.grades.includes(g)) } }

export function LabsPage({ first }: { first?: string }) {
  const { user } = useApp(), mine = useMine(), [grade, setGrade] = useState(GRADES.includes(Number(first)) ? Number(first) : 0), [s, setS] = useState(''), list = LABS.filter(l => (!grade || l.grade === grade) && (!s || l.subject === s)), subjects = [...new Set(LABS.map(l => l.subject))];
  return <><h1>3D зертхана</h1><p className="sub">{LABS.length} тәжірибе. Сырғытпаны жылжытасыз, құбылыс сол сәтте өзгереді. Өлшемді кестеге жазып, есебін Word-қа шығарасыз.</p>
    <div className="gradebar" role="group" aria-label="Сынып"><button aria-pressed={!grade} onClick={() => setGrade(0)}>Бәрі</button>{GRADES.map(g => <button key={g} aria-pressed={grade === g} aria-label={`${g}-сынып`} onClick={() => setGrade(g)}>{g}</button>)}<span>сынып</span></div>
    <Chips label="Пән" value={s} set={setS} items={[['', 'Барлық пән'], ...subjects.map(x => [x, x] as const)]} />
    {list.length ? <ul className="labs">{list.map(l => <li key={l.id}><a href={'#/lab/' + l.id}><img src={PICS[`../assets/lab/${l.id}.webp`]} alt="" width="640" height="400" loading="lazy" /><b>{l.name}</b><span>{l.ask}</span><small>{l.grade}-сынып, {l.subject}{l.free ? <em>Тегін</em> : mine.ready && !mine.open(l.grade) && <LockKeyhole size={16} aria-label="Жазылыммен ашылады" />}</small></a></li>)}</ul> : <p className="empty">Бұл таңдауға тәжірибе жоқ. Басқа сынып не пән таңдаңыз.</p>}
    {!user && <p className="sub">Екі тәжірибе тегін. Қалғаны сол сыныптың жазылымымен ашылады: айына <Cost p="month" />, жылына <Cost p="year" />.</p>}</>;
}
export function LabPage({ id }: { id: string }) {
  const { user } = useApp(), { data, error } = useLoad<{ lab: Lab; full?: Full; locked?: boolean }>('lab?id=' + encodeURIComponent(id));
  const raw = useMemo(() => data?.full ? labText(data.full) : null, [data]), { d, r } = useWhole('lab', id, raw), full = useMemo(() => data?.full && d ? labBack(data.full, d) : null, [data, d]);
  if (error) return <Note bad>{error}</Note>; if (!data) return <Spin />; const l = data.lab;
  return <><a className="back" href="#/labs">Барлық тәжірибе</a><h1>{l.name}</h1><p className="sub">{l.ask}</p>
    {data.full ? full ? <><Turned r={r} /><Work key={l.id} lab={l} f={full} /></> : <Turned r={r} /> : <div className="locked"><img className="labpic" src={PICS[`../assets/lab/${l.id}.webp`]} alt="" /><h2>Бұл тәжірибе {l.grade}-сынып жазылымымен ашылады</h2><p>Айына <Cost p="month" g={l.grade} />, жылына <Cost p="year" g={l.grade} />. «Ом заңы» мен «Күн мен түн» тәжірибесі тегін.</p><div className="row"><a className="btn gold" href={user ? '#/price/' + l.grade : '#/login'}>{user ? 'Жазылу' : 'Аккаунтқа кіру'}</a><a className="btn plain" href="#/lab/ohm">Тегін тәжірибені көру</a></div></div>}</>;
}
const TABS = [['goals', 'Тапсырма'], ['table', 'Өлшеу кестесі'], ['quiz', 'Тест'], ['film', 'Бейнетүсіндірме']] as const;
function Work({ lab, f }: { lab: Lab; f: Full }) {
  const { user, toast } = useApp(), start = useMemo(() => Object.fromEntries(f.slide.map(s => [s[0], isPick(s) ? s[3] : s[5]])) as Vals, [f]), [v, setV] = useState(start), r = useMemo(() => CALC[lab.id](v), [v]), canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLDivElement>(null), bench = useRef<Bench | null>(null), now = useRef(v), [bad, setBad] = useState(false), [tab, setTab] = useState<typeof TABS[number][0]>('goals'), [done, setDone] = useState<number[]>([]), [rows, setRows] = useState<string[][]>([]), [picked, setPicked] = useState<Record<number, string>>({});
  const quiz = useMemo(() => f.quiz.map(q => ({ q: q[0], right: q[1], options: shuffle(q.slice(1)) })), [f]), film = useMemo(() => filmOfLab(lab.name, lab.ask, f.tell), [f]);
  useEffect(() => { let on = true; import('../three/lab').then(m => { if (on && canvas.current) bench.current = m.createLab(canvas.current, lab.id, now.current) }).catch(() => { if (on) setBad(true) }); return () => { on = false; bench.current?.dispose(); bench.current = null } }, [lab.id]);
  const all = { ...v, ...r }, next = f.goals.findIndex((_, i) => !done.includes(i));
  useEffect(() => { now.current = v; bench.current?.set(v) }, [v]);
  // A task counts when the slider rests at the answer, not when it flies past.
  useEffect(() => { if (next < 0 || !met(f.goals[next][1], all)) return; const t = setTimeout(() => { setDone(d => [...d, next]); toast('Тапсырма орындалды!') }, 650); return () => clearTimeout(t) }, [v, next]);
  const head = [...f.slide.map(s => s[1] + (isPick(s) || !s[6] ? '' : ', ' + s[6])), ...f.read.map(x => x[1] + (x[2] ? ', ' + x[2] : ''))], sliderText = (s: Slider) => isPick(s) ? s[2][v[s[0]]] : show(v[s[0]], (String(s[4]).split('.')[1] || '').length);
  const write = () => { setRows(x => [...x, [...f.slide.map(sliderText), ...f.read.map(k => say(show(r[k[0]], k[3])))]]); setTab('table'); toast('Өлшем кестеге жазылды') };
  const report = () => saveDocx(['# Зертханалық жұмыстың есебі', '', `**${lab.name}**`, '', `${lab.subject}, ${lab.grade}-сынып`, '', 'Аты-жөні: ______________________  Күні: __________', '', '## Мақсаты', '', lab.ask, '', '## Өлшеу нәтижесі', '', `| № | ${head.join(' | ')} |`, `|${' --- |'.repeat(head.length + 1)}`, ...(rows.length ? rows : [head.map(() => ' ')]).map((x, i) => `| ${i + 1} | ${x.join(' | ')} |`), '', '## Тапсырмалар', '', ...f.goals.flatMap((g, i) => [`${i + 1}. ${g[0]}${done.includes(i) ? ' (орындалды)' : ''}`, '']), '## Бақылау сұрақтары', '', ...quiz.flatMap((q, i) => [`${i + 1}. ${q.q}`, '', '________________________________________________', '']), '## Қорытынды', '', '________________________________________________', '', '________________________________________________'].join('\n'), 'Зертханалық жұмыс. ' + lab.name).catch(e => toast(e.message, true));
  return <><div className="bench" ref={box}><div className="lview"><canvas ref={canvas} aria-label={`${lab.name}: 3D көрініс, айналдыруға болады`} />{bad && <Note bad>Бұл құрылғы 3D графиканы ашпады. Басқа браузерден кіріп көріңіз.</Note>}<div className="lbtn"><button className="icon" aria-label="Толық экран" onClick={() => document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.().catch(() => {})}><Maximize size={20} /></button><button className="icon" aria-label="Бастапқы қалпы" onClick={() => setV(start)}><RotateCcw size={20} /></button></div>{next >= 0 ? <p className="ltask"><b>{next + 1}-тапсырма</b>{f.goals[next][0]}</p> : <p className="ltask ok"><Check size={18} />Барлық тапсырма орындалды</p>}</div>
    <div className="lside">{f.slide.map(s => isPick(s) ? <fieldset key={s[0]}><legend>{s[1]}</legend><div className="lpick">{s[2].map((n, i) => <button key={n} type="button" aria-pressed={v[s[0]] === i} onClick={() => setV({ ...v, [s[0]]: i })}>{n}</button>)}</div></fieldset> : <label key={s[0]}><span>{s[1]}<b>{sliderText(s)}{s[6] && ' ' + s[6]}</b></span><input type="range" min={s[2]} max={s[3]} step={s[4]} value={v[s[0]]} onChange={e => setV({ ...v, [s[0]]: +e.target.value })} /></label>)}
      <dl aria-live="polite">{f.read.map(([k, n, u, d]) => <div key={k}><dt>{n}</dt><dd>{show(r[k], d)}{u && <small>{u}</small>}</dd></div>)}</dl><button className="btn" onClick={write}><Plus size={18} />Өлшемді жазу</button></div></div>
    <div className="tabs four" role="tablist">{TABS.map(([k, n]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)}>{n}{k === 'table' && rows.length > 0 && ` (${rows.length})`}</button>)}</div>
    {tab === 'goals' && <ol className="lgoals">{f.goals.map((g, i) => <li key={g[0]} className={done.includes(i) ? 'ok' : i === next ? 'now' : ''}><i>{done.includes(i) ? <Check size={18} /> : i + 1}</i>{g[0]}</li>)}</ol>}
    {tab === 'table' && <>{rows.length ? <div className="scroll"><table className="ltable"><thead><tr><th>№</th>{head.map(h => <th key={h}>{h}</th>)}<th /></tr></thead><tbody>{rows.map((x, i) => <tr key={i}><td>{i + 1}</td>{x.map((c, k) => <td key={k}>{c}</td>)}<td><button className="icon" aria-label={`${i + 1}-жолды өшіру`} onClick={() => setRows(rows.filter((_, k) => k !== i))}><Trash2 size={17} /></button></td></tr>)}</tbody></table></div> : <p className="empty">Кесте бос. Сырғытпаны қойып, «Өлшемді жазу» түймесін басыңыз.</p>}
      <div className="row tools"><button className="btn" onClick={report}><FileText size={18} />Есепті Word-қа жүктеу</button><button className="btn plain" disabled={!rows.length} onClick={() => saveTables(lab.name, [['Өлшемдер', head.map(() => 22), [head, ...rows]]]).catch((e: Error) => toast(e.message, true))}><Download size={18} />Excel</button></div></>}
    {tab === 'quiz' && <ol className="lquiz">{quiz.map((q, i) => <li key={q.q}><b>{q.q}</b><div>{q.options.map(o => <button key={o} disabled={picked[i] !== undefined} className={picked[i] === undefined ? '' : o === q.right ? 'good' : o === picked[i] ? 'bad' : ''} onClick={() => setPicked({ ...picked, [i]: o })}>{o}{picked[i] !== undefined && (o === q.right ? <Check size={18} /> : o === picked[i] ? <X size={18} /> : null)}</button>)}</div></li>)}</ol>}
    {tab === 'film' && lang === 'ru' && <Note>Бейнесабақ әзірге қазақ тілінде ғана.</Note>}{tab === 'film' && <FilmBox d={film} voice={Boolean(user)} />}</>;
}
export const LabStrip = () => <ul className="labs strip">{LABS.filter(l => ['ohm', 'heart', 'seasons', 'dna'].includes(l.id)).map(l => <li key={l.id}><a href={'#/lab/' + l.id}><img src={PICS[`../assets/lab/${l.id}.webp`]} alt="" width="640" height="400" loading="lazy" /><b>{l.name}</b><span>{l.ask}</span><small>{l.grade}-сынып, {l.subject}{l.free && <em>Тегін</em>}</small></a></li>)}</ul>;
