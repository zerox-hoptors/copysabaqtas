import { Rate } from './Rate';
import { useMemo, useState } from 'react';
import { Download, ImagePlus, Loader2, Printer, Sparkles, X } from 'lucide-react';
import { countMarks, readRows, reportOf, type Task, type Words } from '../../shared/marks.js';
import { call, shrink, ownSubjects, useApp, useLoad } from '../api';
import { printDoc, saveDocx } from '../export';
import { Field, Grades, Note, Subjects, Writing } from '../ui';
import { ToJournal } from './Journal';
import { Paper } from './Lessons';

type Quota = { left: number; times: number; minutes: number; admin?: boolean };
/** How many times the teacher may still ask the AI. `n` changes after every use. */
export function Left({ n }: { n: number }) { return <Now key={n} /> }
function Now() {
  const { user } = useApp(), { data } = useLoad<Quota>('ai-left');
  if (!user || !data || data.admin) return null;
  return <p className={'aileft' + (data.left ? '' : ' none')} role="status">{data.left ? <>ЖИ: <b>{data.left}</b> рет қалды. 5 сағатта {data.times} рет.</> : <>ЖИ шегі бітті, <b>{data.minutes} минуттан</b> кейін ашылады.</>}</p>;
}
const AI_OFF = 'ЖИ кілті қосылмаған, сондықтан бұл бөлім әзірге істемейді.';
export const Files = ({ md, name, own }: { md: string; name: string; own?: boolean }) => { const { toast } = useApp(); return <div className="row tools"><button className="btn" onClick={() => saveDocx(md, name, own).catch(() => toast('Файл жасалмады. Қайталап көріңіз.', true))}><Download size={18} />Word жүктеу</button><button className="btn plain" onClick={() => { if (!printDoc(md, name, own)) toast('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.', true) }}><Printer size={18} />Басып шығару</button></div> };

type Item = { q: string; wrote: string; right: string; note: string; max: number; points: number };
type Checked = { readable: boolean; items: Item[]; max: number; total: number; good: string; next: string; rid?: string };
/** A photo of a pupil's work is read by the AI; the teacher has the last word on every point. */
export function CheckPage() {
  const { user, status, toast } = useApp(), [photos, setPhotos] = useState<string[]>([]), [f, setF] = useState({ subject: ownSubjects(user)[0] || '', grade: 5, max: 10, task: '' }), [got, setGot] = useState<Checked | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState(''), [n, setN] = useState(0);
  const add = async (list: FileList | null) => { if (!list) return; const out = [...photos]; for (const x of [...list].slice(0, 3 - photos.length)) try { out.push(await shrink(x, 1500, .78)) } catch (e) { toast((e as Error).message, true) } setPhotos(out) };
  const send = async () => { setBusy(true); setError(''); setGot(null); try { setGot({ ...await call<Checked>('POST', 'check', { ...f, photos }), rid: crypto.randomUUID() }) } catch (e) { setError((e as Error).message) } setBusy(false); setN(x => x + 1) };
  const total = got?.items.reduce((a, x) => a + x.points, 0) || 0, safe = (s: string) => s.replace(/\|/g, '／').replace(/\n+/g, '<br>');
  const md = got?.readable ? `# Жазба жұмысын тексеру\n\n| Пән | Сынып | Балл |\n|---|---|---|\n| ${f.subject || '–'} | ${f.grade} | ${total} / ${got.max} |\n\n| Тапсырма | Оқушы жауабы | Дұрысы | Ескерту | Балл |\n|---|---|---|---|---|\n${got.items.map(x => `| ${[x.q, x.wrote, x.right, x.note, `${x.points} / ${x.max}`].map(safe).join(' | ')} |`).join('\n')}\n\n${got.good && `**Жақсы меңгерген:** ${got.good}\n\n`}${got.next && `**Қайталау керек:** ${got.next}`}` : '';
  return <section className="after"><h2>Дәптер тексеру</h2><p className="sub">Жұмысты суретке түсіріңіз, ЖИ қатесін көрсетіп, балл ұсынады. Соңғы баллды өзіңіз қоясыз.</p>{!status.ai && <Note>{AI_OFF}</Note>}
    <form className="form" onSubmit={e => { e.preventDefault(); void send() }}>
      <div className="full shotsin">{photos.map((p, i) => <figure key={p.slice(-40)}><img src={p} alt={`${i + 1}-бет`} /><button type="button" className="icon" aria-label={`${i + 1}-суретті алып тастау`} onClick={() => setPhotos(photos.filter((_, k) => k !== i))}><X size={18} /></button></figure>)}{photos.length < 3 && <label className="btn plain upload"><ImagePlus size={20} />{photos.length ? 'Тағы бет қосу' : 'Сурет қосу'}<input type="file" accept="image/*" multiple onChange={e => { void add(e.target.files); e.target.value = '' }} /></label>}<p>3 бетке дейін. Оқушының аты-жөнін жауып түсіріңіз: сурет ЖИ қызметіне (Google) жіберіледі, біздің сайтта сақталмайды.</p></div>
      <Field label="Пән"><Subjects value={f.subject} set={subject => setF({ ...f, subject })} all="Таңдаңыз" /></Field><Field label="Сынып"><Grades value={f.grade} set={grade => setF({ ...f, grade })} /></Field><Field label="Ең жоғары балл"><input type="number" required min={1} max={100} value={f.max || ''} onChange={e => setF({ ...f, max: +e.target.value })} /></Field>
      <div className="full"><Field label="Тапсырма не дұрыс жауабы (міндетті емес)" hint="Жазсаңыз, дәлірек тексереді."><textarea rows={3} maxLength={3000} value={f.task} onChange={e => setF({ ...f, task: e.target.value })} /></Field></div>
      <div className="full row"><button className="btn gold" disabled={busy || !photos.length || !status.ai}>{busy ? <Loader2 className="turn" size={19} /> : <Sparkles size={19} />}{busy ? 'Тексерілуде…' : 'Тексеру'}</button><Left n={n} /></div></form>
    {error && <Note bad>{error}</Note>}<Writing busy={busy} />
    {got && !got.readable && <Note bad>Суреттен жазуды оқу мүмкін болмады. Жарық жерде, тік қаратып, жақынырақ түсіріңіз.</Note>}
    {got?.readable && <div className="checked"><header><h3>Балл: <b>{total}</b> / {got.max}</h3><Files md={md} name={`Тексеру. ${f.subject || 'Жазба жұмысы'}, ${f.grade}-сынып`} /></header>
      <ol>{got.items.map((x, i) => <li key={i} className={x.points === x.max ? 'ok' : x.points ? 'part' : 'no'}><div><b>{x.q}</b>{x.wrote && <p><span>Оқушы:</span> {x.wrote}</p>}{x.right && x.points < x.max && <p><span>Дұрысы:</span> {x.right}</p>}{x.note && <p>{x.note}</p>}</div><label><input type="number" aria-label={`${i + 1}-тапсырма балы`} min={0} max={x.max} value={x.points} onChange={e => setGot({ ...got, items: got.items.map((y, k) => k === i ? { ...y, points: Math.min(y.max, Math.max(0, Math.round(+e.target.value) || 0)) } : y) })} />/ {x.max}</label></li>)}</ol>
      {got.good && <p><b>Жақсы меңгерген:</b> {got.good}</p>}{got.next && <p><b>Қайталау керек:</b> {got.next}</p>}<Note>ЖИ қолжазбаны қате оқуы мүмкін. Балл қоймас бұрын жұмысты өзіңіз бір қарап шығыңыз.</Note><Rate kind="check" id={got.rid} title="ЖИ тексерісін бағалаңыз" /></div>}</section>;
}

/** The numbers are counted in the browser; the AI adds only the reasons and the plan of work. */
export function AnalysisPage() {
  const { user, status } = useApp(), [f, setF] = useState({ kind: 'БЖБ', subject: ownSubjects(user)[0] || '', grade: 5, topic: '' }), [tasks, setTasks] = useState<Task[]>([1, 2, 3].map(() => ({ goal: '', max: 3 }))), [text, setText] = useState(''), [words, setWords] = useState<Words | null>(null), [rid, setRid] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [n, setN] = useState(0);
  const { rows, bad } = useMemo(() => readRows(text, tasks), [text, tasks]), named = tasks.map((t, i) => ({ ...t, goal: t.goal.trim() || `${i + 1}-тапсырма` })), c = useMemo(() => rows.length ? countMarks(named, rows) : null, [rows, tasks]);
  const md = c ? reportOf({ ...f, topic: f.topic || '–', subject: f.subject || '–' }, c, words) : '', put = (k: number, t: Partial<Task>) => { setWords(null); setTasks(tasks.map((x, i) => i === k ? { ...x, ...t } : x)) };
  const write = async () => { setBusy(true); setError(''); try { setWords(await call<Words>('POST', 'analysis', { ...f, tasks: named, rows: rows.map(r => r.points) })); setRid(crypto.randomUUID()) } catch (e) { setError((e as Error).message) } setBusy(false); setN(x => x + 1) };
  return <section className="after"><h2>БЖБ, ТЖБ талдауы</h2><p className="sub">Балдарды қойсаңыз, сапа, үлгерім және әр мақсаттың орындалуы бірден есептеледі. Себептері мен жұмыс жоспарын ЖИ жазады.</p>
    <form className="form" onSubmit={e => { e.preventDefault(); void write() }}><Field label="Жұмыс түрі"><select value={f.kind} onChange={e => setF({ ...f, kind: e.target.value })}><option>БЖБ</option><option>ТЖБ</option></select></Field><Field label="Пән"><Subjects value={f.subject} set={subject => setF({ ...f, subject })} all="Таңдаңыз" /></Field><Field label="Сынып"><Grades value={f.grade} set={grade => setF({ ...f, grade })} /></Field>
      <div className="full"><Field label="Бөлім не тақырып"><input maxLength={200} value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })} /></Field></div>
      <fieldset className="full goalsin"><legend>Тапсырмалар: оқу мақсаты және ең жоғары балы</legend>{tasks.map((t, i) => <div key={i}><span>{i + 1}</span><input aria-label={`${i + 1}-тапсырманың оқу мақсаты`} placeholder="Мысалы: Ом заңын есеп шығаруда қолдану" maxLength={300} value={t.goal} onChange={e => put(i, { goal: e.target.value })} /><input type="number" aria-label={`${i + 1}-тапсырманың ең жоғары балы`} min={1} max={100} value={t.max} onChange={e => put(i, { max: Math.max(1, Math.min(100, +e.target.value || 1)) })} />{tasks.length > 1 && <button type="button" className="icon" aria-label={`${i + 1}-тапсырманы алып тастау`} onClick={() => { setWords(null); setTasks(tasks.filter((_, k) => k !== i)) }}><X size={18} /></button>}</div>)}{tasks.length < 20 && <button type="button" className="btn plain sm" onClick={() => { setWords(null); setTasks([...tasks, { goal: '', max: 3 }]) }}>Тапсырма қосу</button>}</fieldset>
      <div className="full"><Field label="Оқушылардың балдары" hint="Excel-ден көшіріп қойыңыз не қолмен жазыңыз: әр жолда бір оқушы, аты және әр тапсырманың балы. Аттары ЖИ-ға жіберілмейді, «Журналға жазу» баспасаңыз, еш жерде сақталмайды."><textarea rows={8} spellCheck={false} placeholder={'Айгерім 3 2 1\nДамир 2 3 0\nСәуле 3 3 3'} value={text} onChange={e => { setWords(null); setText(e.target.value) }} /></Field></div>
      {bad.length > 0 && <Note bad>{bad.slice(0, 8).join(', ')}-жол есепке кірмеді: балл саны {tasks.length} болуы керек, әрқайсысы өз шегінен аспауы керек.</Note>}
      {c && <dl className="full marks"><div><dt>Оқушы</dt><dd>{c.count}</dd></div><div><dt>Орташа балл</dt><dd>{c.average} / {c.max}</dd></div><div><dt>Үлгерім</dt><dd>{c.passed}%</dd></div><div><dt>Сапа</dt><dd>{c.quality}%</dd></div></dl>}
      <div className="full row"><button className="btn gold" disabled={!c || busy || !status.ai || tasks.some(t => !t.goal.trim())}>{busy ? <Loader2 className="turn" size={19} /> : <Sparkles size={19} />}{busy ? 'Жазылуда…' : words ? 'Қайта жазу' : 'Себептері мен жоспарын жазу'}</button><Left n={n} /></div>
      {c && tasks.some(t => !t.goal.trim()) && <Note>ЖИ жазуы үшін әр тапсырманың оқу мақсатын толтырыңыз. Кестені онсыз да жүктей аласыз.</Note>}{!status.ai && <Note>ЖИ кілті қосылмаған. Есептелген кестені онсыз да жүктей аласыз.</Note>}</form>
    {error && <Note bad>{error}</Note>}<Writing busy={busy} />{c && !busy && <><ToJournal title={`${f.kind}. ${f.topic || '–'}`} subject={f.subject} max={c.max} rows={rows.map((r, i) => ({ name: r.name || `${i + 1}-оқушы`, points: r.points.reduce((a, b) => a + b, 0) }))} /><Files md={md} name={`${f.kind} талдауы. ${f.subject || 'Пән'}, ${f.grade}-сынып`} /><Paper md={md} />{words && rid && <Rate kind="analysis" id={rid} title="ЖИ жазған талдауды бағалаңыз" />}</>}</section>;
}
