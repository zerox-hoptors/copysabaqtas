import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Check, ChevronLeft, ChevronRight, Clock, Loader2, LockKeyhole, Trash2, X } from 'lucide-react';
import { olympId, olympOf, SETS } from '../../shared/olymp.js';
import { GRADES } from '../../shared/price.js';
import { examSets, FREE_UBT, mark, MINUTES, PAIRS, partsOf, setId, UBT, VARIANTS, worth, type Paper, type Q } from '../../shared/ubt.js';
import { call, date, useApp, useLoad } from '../api';
import { t } from '../lang';
import { Turned, whole } from '../lang/lesson';
import { steady } from '../media/steady';
import { Field, Note, Spin } from '../ui';
import { LiveButton } from './Games';
import { useMine } from './Lab';
import { Cost } from './Price';
import '../lab.css';

type Result = { id: string; name: string; pair: string; variant: number; score: number; total: number; detail: string; created: number };
type Data = { open: boolean; ready: string[]; results: Result[] };
type Part = { name: string; paper: Paper };
type Exam = { title: string; pair: string; variant: number; name: string; parts: Part[]; answers: Record<string, number[]>; until: number; done?: boolean; real?: boolean };
const KEEP = 'ubt-exam', L = 'ABCDEFGH', load = (): Exam | null => { try { const x = JSON.parse(localStorage.getItem(KEEP) || 'null') as Exam | null; return x?.parts?.length ? x : null } catch { return null } };
const points = (p: Part, k: number, a: Exam['answers']) => p.paper.questions.reduce((n, q, i) => n + mark(q, a[k + '-' + i]), 0), full = (p: Part) => p.paper.questions.reduce((n, q) => n + worth(q), 0);
const join = (list: Paper[]): Paper => { const out: Paper = { texts: [], questions: [] }; for (const p of list) { const from = out.texts.length; out.texts.push(...p.texts); out.questions.push(...p.questions.map(q => ({ ...q, text: q.text ? q.text + from : 0 }))) } return out };
const free = () => Promise.all(Object.entries(FREE_UBT).map(async ([s, paper]) => ({ name: word(UBT[s]), paper: (await whole('ubt', 'free-' + s, paper)).x }))), word = (s: string) => t ? t(s) : s;

export function UbtPage() {
  const { user } = useApp(), [exam, setExam] = useState<Exam | null>(load), [busy, setBusy] = useState(false);
  const put = (x: Exam | null) => { setExam(x); try { if (x) localStorage.setItem(KEEP, JSON.stringify(x)); else localStorage.removeItem(KEEP) } catch { /* a full storage only loses the copy */ } };
  if (exam) return <Run exam={exam} put={put} />;
  const begin = async () => { setBusy(true); const parts = await free(); setBusy(false); put({ title: word('Тегін сынақ'), pair: word('Тегін сынақ'), variant: 0, name: user?.name || '', parts, answers: {}, until: Date.now() + 40 * 60_000 }); scrollTo(0, 0) };
  return <><h1>ҰБТ-ға дайындық</h1><p className="sub">Нағыз сынақтың үлгісі: 120 тапсырма, {MINUTES} минут, 140 балл. Соңында әр пәннің балы мен әр қатенің түсіндірмесі шығады.</p>
    <div className="ufree"><div><h2>Тегін сынақ</h2><p>Тарих, математикалық және оқу сауаттылығы: 25 тапсырма, 40 минут. Аккаунтсыз да болады.</p></div><button className="btn gold" disabled={busy} onClick={begin}>{busy && <Loader2 className="turn" size={18} />}Бастау</button></div>{busy && <Turned r={{ v: 0, wait: true, busy: true, left: 0, why: '' }} />}
    {user ? <Paid put={put} /> : <Shut />}<Shape /></>;
}
const Shut = () => { const { user } = useApp(); return <div className="locked"><LockKeyhole size={30} /><h2>Толық сынақ 10 не 11-сынып жазылымымен ашылады</h2><p>Айына <Cost p="month" g={11} />, жылына <Cost p="year" g={11} />: {PAIRS.length} бейін, әрқайсысында {VARIANTS} нұсқа, пән бойынша жаттығу және нәтижелер тарихы.</p><a className="btn gold" href={user ? '#/price/11' : '#/login'}>{user ? 'Жазылу' : 'Аккаунтқа кіру'}</a></div> };
const Shape = () => <details className="goals"><summary>Балл қалай есептеледі?</summary><div className="scroll"><table className="ltable"><thead><tr><th>Пән</th><th>Тапсырма</th><th>Балл</th></tr></thead><tbody><tr><td>Қазақстан тарихы</td><td>20</td><td>20</td></tr><tr><td>Математикалық сауаттылық</td><td>10</td><td>10</td></tr><tr><td>Оқу сауаттылығы</td><td>10</td><td>10</td></tr><tr><td>Екі бейіндік пән</td><td>40 + 40</td><td>50 + 50</td></tr></tbody></table></div><p>Бейіндік пәнде 30 тапсырма 1 балдан, ал 5 сәйкестендіру мен 5 көп жауапты тапсырма 2 балдан. Екі балдық тапсырмада бір қате болса, 1 балл беріледі.</p><p>Бұл 2026 жылғы үлгі. 2027 жылдан бастап өзгеріс жоспарланып отыр, соңғы ережесін Ұлттық тестілеу орталығынан қараңыз.</p></details>;

/** Fetches the parts two at a time; those written before come at once. */
function useParts(reload: () => void) {
  const [busy, setBusy] = useState<{ n: number; all: number } | null>(null), [wait, setWait] = useState(''), [bad, setBad] = useState(''), alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, []);
  const get = async (ids: string[]) => { const out: Record<string, Paper> = {}; let i = 0, n = 0; setBusy({ n, all: ids.length }); setBad(''); const work = async () => { for (let k = i++; k < ids.length && alive.current; k = i++) { out[ids[k]] = (await whole('ubt', ids[k], (await steady(() => call<{ paper: Paper }>('POST', 'ubt', { id: ids[k] }), setWait, () => alive.current)).paper)).x; if (alive.current) setBusy({ n: ++n, all: ids.length }) } }; await Promise.all([work(), work()]); return out };
  const run = async (f: () => Promise<void>) => { try { await f(); if (alive.current) scrollTo(0, 0) } catch (e) { if (alive.current) { setBad((e as Error).message + ' Дайын болған бөліктер сақталды, қайта бассаңыз, жалғасады.'); reload() } } if (alive.current) { setBusy(null); setWait('') } };
  return { busy, wait, bad, alive, get, run };
}
/** Olympiad sets for every grade, solved on the same sheet as the trial. */
export function OlympPage({ first }: { first?: string }) {
  const { user } = useApp(), mine = useMine(), [exam, setExam] = useState<Exam | null>(null), [grade, setGrade] = useState(GRADES.includes(Number(first)) ? Number(first) : 5);
  if (exam) return <Run exam={exam} put={setExam} />;
  return <><h1>Олимпиадаға дайындық</h1><p className="sub">Әр сыныптың өз пәндері, әр пәнде {SETS} жинақ. Бір жинақта жеңілден қиынға қарай 10 тапсырма, соңында шешу жолы шығады.</p>
    <div className="gradebar" role="group" aria-label="Сынып">{GRADES.map(g => <button key={g} aria-pressed={grade === g} aria-label={`${g}-сынып`} onClick={() => setGrade(g)}>{g}</button>)}<span>сынып</span></div>
    {user && mine.ready && mine.open(grade) ? <Olymp key={grade} grade={grade} put={setExam} /> : <div className="locked"><LockKeyhole size={30} /><h2>Бұл бөлім {grade}-сынып жазылымымен ашылады</h2><p>{Object.values(olympOf(grade)).join(', ')}. Айына <Cost p="month" g={grade} />, жылына <Cost p="year" g={grade} />.</p><a className="btn gold" href={user ? '#/price/' + grade : '#/login'}>{user ? 'Жазылу' : 'Аккаунтқа кіру'}</a></div>}</>;
}
function Olymp({ grade, put }: { grade: number; put: (x: Exam) => void }) {
  const { user, status } = useApp(), { data, error, reload } = useLoad<Data>('ubt'), { busy, wait, bad, alive, get, run } = useParts(() => reload());
  if (error) return <Note bad>{error}</Note>; if (!data) return <Spin />;
  const start = (s: string, name: string, v: number) => run(async () => { const id = olympId(grade, s, v), p = (await get([id]))[id], title = `Олимпиада, ${grade}-сынып`; if (alive.current) put({ title: word(`${title}, ${v}-жинақ`), pair: word(name), variant: v, name: user!.name, parts: [{ name: word(name), paper: p }], answers: {}, until: Date.now() + 40 * 60_000 }) });
  return <>{busy && <Note>Жинақ дайындалып жатыр. Бірінші ашқанда ЖИ жазады, келесіде бірден ашылады.</Note>}{wait && <Note>{wait}</Note>}{bad && <Note bad>{bad}</Note>}
    <ul className="olymp">{Object.entries(olympOf(grade)).map(([s, name]) => <li key={s}><h2>{name}</h2><div className="utrain">{Array.from({ length: SETS }, (_, i) => { const ready = data.ready.includes(olympId(grade, s, i + 1)); return <button key={i} aria-label={`${name}, ${i + 1}-жинақ`} className={ready ? 'ready' : ''} disabled={Boolean(busy) || !ready && !status.ai} onClick={() => start(s, name, i + 1)}>{i + 1}</button> })}</div></li>)}</ul><p className="sub">Тапсырмаларды ЖИ жазған, қателесуі мүмкін. Оқушыға бермес бұрын мұғалім қарап шыққаны дұрыс.</p></>;
}
function Paid({ put }: { put: (x: Exam) => void }) {
  const { user, status, toast } = useApp(), { data, error, reload } = useLoad<Data>('ubt'), [pair, setPair] = useState(0), [v, setV] = useState(1), [name, setName] = useState(''), [s, setS] = useState('kt'), { busy, wait, bad, alive, get, run } = useParts(() => reload());
  if (error) return <Note bad>{error}</Note>; if (!data) return <Spin />; if (!data.open) return <><Shut />{data.results.length > 0 && <History list={data.results} reload={reload} />}</>;
  const sets = examSets(PAIRS[pair], v), left = sets.flat().filter(x => !data.ready.includes(x)).length, label = PAIRS[pair].map(x => UBT[x]).join(', ');
  const exam = () => run(async () => { const got = await get(sets.flat()); if (!alive.current) return; put({ title: `ҰБТ сынағы, ${v}-нұсқа`, pair: label, variant: v, name: name.trim() || user!.name, parts: sets.map((ids, i) => ({ name: UBT[['kt', 'ml', 'rl', ...PAIRS[pair]][i]], paper: join(ids.map(x => got[x])) })), answers: {}, until: Date.now() + MINUTES * 60_000, real: true }) });
  const train = (id: string, k: number) => run(async () => { const p = (await get([id]))[id]; if (alive.current) put({ title: `${UBT[s]}, ${k}-жаттығу`, pair: UBT[s], variant: 0, name: user!.name, parts: [{ name: UBT[s], paper: p }], answers: {}, until: Date.now() + 25 * 60_000 }) }), list = Array.from({ length: VARIANTS }, (_, i) => partsOf(s).map((_, p) => setId(s, i + 1, p))).flat();
  return <><section className="ubox"><h2>Толық сынақ</h2><div className="form"><Field label="Бейіндік пәндер"><select value={pair} onChange={e => setPair(+e.target.value)}>{PAIRS.map((p, i) => <option key={i} value={i}>{p.map(x => UBT[x]).join(', ')}</option>)}</select></Field><Field label="Нұсқа"><select value={v} onChange={e => setV(+e.target.value)}>{Array.from({ length: VARIANTS }, (_, i) => <option key={i} value={i + 1}>{i + 1}-нұсқа</option>)}</select></Field><Field label="Кім тапсырады?"><input maxLength={100} value={name} placeholder={user!.name} onChange={e => setName(e.target.value)} /></Field></div>
      <button className="btn gold" disabled={Boolean(busy) || left > 0 && !status.ai} onClick={exam}>{busy && <Loader2 className="turn" size={18} />}{busy ? `Дайындалуда: ${busy.n} / ${busy.all}` : 'Сынақты бастау'}</button>{busy && <progress max={busy.all} value={busy.n} />}
      <p className="sub">{left ? `Бұл нұсқаның ${left} бөлігі әлі жазылмаған. ЖИ оны бір рет жазады, келесі жолы бірден ашылады.` : 'Бұл нұсқа дайын, бірден ашылады.'}</p>{wait && <Note>{wait}</Note>}{bad && <Note bad>{bad}</Note>}</section>
    <section className="ubox"><h2>Пән бойынша жаттығу</h2><p className="sub">Әр жаттығуда 10 тапсырма.</p><Field label="Пән"><select value={s} onChange={e => setS(e.target.value)}>{Object.entries(UBT).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select></Field><div className="utrain">{list.map((id, i) => <button key={id} className={data.ready.includes(id) ? 'ready' : ''} disabled={Boolean(busy) || !status.ai && !data.ready.includes(id)} onClick={() => train(id, i + 1)}>{i + 1}<small>{{ one: 'тест', text: 'мәтін', half: 'мәнмәтін', mix: '2 балдық' }[partsOf(s)[i % partsOf(s).length]]}</small></button>)}</div></section>
    {data.results.length > 0 && <History list={data.results} reload={() => { reload(); toast('Нәтиже өшірілді') }} />}<p className="sub">Тапсырмаларды ЖИ жазған, қателесуі мүмкін. Оқушыға бермес бұрын мұғалім қарап шыққаны дұрыс.</p></>;
}
const History = ({ list, reload }: { list: Result[]; reload: () => void }) => <section className="ubox"><h2>Нәтижелер тарихы</h2><ul className="cards">{list.map(r => <li key={r.id}><div><b>{r.name}: {r.score} / {r.total}</b><span>{r.pair}{r.variant > 0 && `, ${r.variant}-нұсқа`}</span><small>{(JSON.parse(r.detail) as [string, number, number][]).map(d => `${d[0]} ${d[1]}/${d[2]}`).join(', ')}. {date(r.created)}</small></div><button className="icon" aria-label={`${r.name} нәтижесін өшіру`} onClick={() => { if (confirm('Нәтиже өшірілсін бе?')) call('DELETE', 'ubt-result', { id: r.id }).then(reload, () => {}) }}><Trash2 size={18} /></button></li>)}</ul></section>;

function Run({ exam, put }: { exam: Exam; put: (x: Exam | null) => void }) {
  const { user, toast } = useApp(), [k, setK] = useState(0), [i, setI] = useState(0), [now, setNow] = useState(Date.now()), [only, setOnly] = useState(false), part = exam.parts[k], q = part.paper.questions[i], key = k + '-' + i, got = exam.answers[key] || [], done = Boolean(exam.done), left = Math.max(0, Math.ceil((exam.until - now) / 1000)), sum = exam.parts.map((p, n) => [p.name, points(p, n, exam.answers), full(p)] as [string, number, number]), total = sum.reduce((a, d) => a + d[1], 0), most = sum.reduce((a, d) => a + d[2], 0);
  const count = exam.parts.reduce((n, p) => n + p.paper.questions.length, 0), answered = exam.parts.reduce((n, p, x) => n + p.paper.questions.filter((y, j) => { const a = exam.answers[x + '-' + j]; return a && a.filter(z => z !== undefined && z !== null).length >= (y.type === 'match' ? y.left.length : 1) }).length, 0);
  const finish = () => { put({ ...exam, done: true }); scrollTo(0, 0); if (user && exam.real) call('POST', 'ubt-result', { name: exam.name, pair: exam.pair, variant: exam.variant, detail: sum }).then(() => toast('Нәтиже сақталды'), e => toast((e as Error).message, true)) };
  useEffect(() => { if (done) return; const t = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(t) }, [done]);
  useEffect(() => { if (!done && !left) finish() }, [left, done]);
  const answer = (a: number[]) => { if (!done) put({ ...exam, answers: { ...exam.answers, [key]: a } }) }, at = (n: number) => { if (n >= part.paper.questions.length) { if (k < exam.parts.length - 1) { setK(k + 1); setI(0) } } else if (n < 0) { if (k) { setK(k - 1); setI(exam.parts[k - 1].paper.questions.length - 1) } } else setI(n) }, text = q.text ? part.paper.texts[q.text - 1] : null, clock = `${left >= 3600 ? Math.floor(left / 3600) + ':' : ''}${String(Math.floor(left / 60) % 60).padStart(2, '0')}:${String(left % 60).padStart(2, '0')}`, last = k === exam.parts.length - 1 && i === part.paper.questions.length - 1;
  const state = (n: number, j: number) => { const a = exam.answers[n + '-' + j], y = exam.parts[n].paper.questions[j]; if (!done) return a?.length ? 'has' : ''; const m = mark(y, a); return m === worth(y) ? 'good' : m ? 'half' : 'bad' };
  const live = useMemo(() => () => ({ title: exam.title.slice(0, 200), subject: 'Қазақстан тарихы', pairs: [], questions: exam.parts.flatMap(p => p.paper.questions).filter(x => x.type === 'one' && !x.text).slice(0, 25).map(x => ({ q: x.q, options: x.options, answer: x.answers[0], why: x.why })) }), [exam.parts]);
  return <div className="exam2"><div className="uhead"><div><h1>{exam.title}</h1><p>{exam.pair !== exam.title && exam.pair}</p></div>{done ? <button className="btn" onClick={() => put(null)}>Жабу</button> : <><time className={left < 300 ? 'late' : ''}><Clock size={20} />{clock}</time><button className="btn" onClick={() => { if (confirm(answered < count ? `${count - answered} тапсырма жауапсыз қалды. Аяқтайсыз ба?` : 'Сынақты аяқтайсыз ба?')) finish() }}>Аяқтау</button></>}</div>
    {done && <section className="uscore"><div><b>{total}</b><span>{most} балдан</span></div><ul>{sum.map(d => <li key={d[0]}><span>{d[0]}</span><i><em style={{ width: d[1] / d[2] * 100 + '%' }} /></i><b>{d[1]} / {d[2]}</b></li>)}</ul></section>}
    {done && <div className="row tools"><label className="tick"><input type="checkbox" checked={only} onChange={e => setOnly(e.target.checked)} />Тек қателерді көрсету</label>{user && user.role !== 'student' && live().questions.length >= 5 && <LiveButton set={live} className="btn plain" text="Сыныппен тірі ойнау" />}</div>}
    {exam.parts.length > 1 && <div className="utabs" role="tablist">{exam.parts.map((p, n) => <button key={n} role="tab" aria-selected={k === n} onClick={() => { setK(n); setI(0) }}>{p.name}</button>)}</div>}
    <nav className="upal" aria-label="Тапсырмалар">{part.paper.questions.map((_, j) => (!done || !only || state(k, j) !== 'good') && <button key={j} className={state(k, j)} aria-current={i === j} aria-label={`${j + 1}-тапсырма`} onClick={() => setI(j)}>{j + 1}</button>)}</nav>
    <div className={'uq' + (text ? ' withtext' : '')}>{text && <article><h3>{text.title}</h3>{text.text.split(/\n+/).map((p, n) => <p key={n}>{p}</p>)}</article>}<div><small>{i + 1}-тапсырма{worth(q) === 2 && ', 2 балл'}{q.type === 'many' && '. Бірнеше дұрыс жауабы бар'}{q.type === 'match' && '. Сәйкестендіріңіз'}</small><h2>{q.q}</h2><Answers q={q} got={got} done={done} put={answer} />{done && q.why && <p className="uwhy">{q.why}</p>}</div></div>
    <div className="row ufoot"><button className="btn plain" disabled={!k && !i} onClick={() => at(i - 1)}><ChevronLeft size={19} />Алдыңғы</button><button className="btn" disabled={last} onClick={() => at(i + 1)}>Келесі<ChevronRight size={19} /></button>{!done && <span>{answered} / {count} жауап берілді</span>}</div></div>;
}
function Answers({ q, got, done, put }: { q: Q; got: number[]; done: boolean; put: (a: number[]) => void }): ReactNode {
  if (q.type === 'match') return <><ul className="umatch">{q.left.map((l, n) => <li key={n}><b>{l}</b><select aria-label={l} disabled={done} value={got[n] ?? -1} onChange={e => { const a = q.left.map((_, j) => got[j] ?? -1); a[n] = +e.target.value; put(a) }}><option value={-1}>Таңдаңыз</option>{q.options.map((o, j) => <option key={j} value={j}>{L[j]}) {o}</option>)}</select>{done && <span className={got[n] === q.answers[n] ? 'good' : 'bad'}>{L[q.answers[n]]}) {q.options[q.answers[n]]}</span>}</li>)}</ul></>;
  return <div className="uopts" role={q.type === 'one' ? 'radiogroup' : 'group'}>{q.options.map((o, j) => { const on = got.includes(j), right = q.answers.includes(j); return <button key={j} role={q.type === 'one' ? 'radio' : 'checkbox'} aria-checked={on} disabled={done} className={done ? right ? 'good' : on ? 'bad' : '' : ''} onClick={() => put(q.type === 'one' ? [j] : on ? got.filter(x => x !== j) : got.length < 3 ? [...got, j] : got)}><i>{L[j]}</i>{o}{done && (right ? <Check size={19} /> : on ? <X size={19} /> : null)}</button> })}</div>;
}
