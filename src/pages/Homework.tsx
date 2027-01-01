import { Rate } from './Rate';
import { useEffect, useMemo, useState, type FormEvent, type ReactNode } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, ArrowRight, Check, Copy, Download, Loader2, NotebookPen, QrCode, Send, Sparkles, Trash2, X } from 'lucide-react';
import { isoOf } from '../../shared/table.js';
import { GRADES } from '../../shared/price.js';
import { call, go, ownSubjects, SUBJECTS, useApp, useLoad } from '../api';
import { shuffle, type GameSet, type Question } from '../bank';
import { dayName } from '../board';
import { store } from '../games/list';
import { lang, t } from '../lang';
import { Field, LangSwitch, Logo, Modal, More, Note, Spin, Subjects } from '../ui';
import { Left } from './After';
import { BookPages } from './BookPages';
import { guess, ToJournal, tone } from './Journal';
import { Gone, pupil, saveTables } from './Live';
import '../homework.css';

type Work = { id: string; code: string; title: string; subject: string; total: number; ends: number; tries: number; reveal: number; created: number; closed?: boolean; done?: number };
type Done = { id: string; name: string; best: number; used: number; sent: number; more: [number, number] | null };
type Full = { work: Work; more: 'wait' | { name: string; questions: Question[] }[] | null; done: Done[]; stats: { q: string; answer: string; why: string; right: number }[] };
const two = (n: number) => String(n).padStart(2, '0');
const hour = (ms: number) => { const d = new Date(ms); return `${two(d.getHours())}:${two(d.getMinutes())}` };
/** The value of a date and time field in the clock of this device. */
const field = (ms: number) => `${isoOf(new Date(ms))}T${hour(ms)}`;
const evening = (days: number) => { const d = new Date(); d.setDate(d.getDate() + days); d.setHours(21, 0, 0, 0); return d.getTime() };
const When = ({ at }: { at: number }) => <span className="nb">{dayName(isoOf(new Date(at)))}, {hour(at)}</span>;
const linkOf = (code: string) => `${location.origin}/#/h/${code}`;
const pct = (n: number, all: number) => Math.round(100 * n / Math.max(1, all));

// ---------- The teacher ----------
function EndsField({ value, set }: { value: number; set: (n: number) => void }) {
  return <Field label="Қашанға дейін"><input type="datetime-local" required value={value ? field(value) : ''} onChange={e => set(new Date(e.target.value).getTime() || 0)} /><span className="chips hwchips" role="group" aria-label="Жылдам таңдау">{([[1, 'Ертең'], [3, '3 күн'], [7, '1 апта']] as const).map(([n, name]) => <button type="button" key={n} className="chip" aria-pressed={value === evening(n)} onClick={() => set(evening(n))}>{name}</button>)}</span></Field>;
}
export function HomeworkButton({ set, className = 'btn', text = 'Үйге беру', done }: { set: () => GameSet; className?: string; text?: string; done?: () => void }) {
  const [s, setS] = useState<GameSet | null>(null);
  return <><button className={className} onClick={() => setS(set())}><NotebookPen size={18} />{text}</button>{s && <Give set={s} close={() => setS(null)} done={done} />}</>;
}
/** The work given just now with practice: its page asks the AI for the questions once. */
let fresh = '';
function Give({ set, close, done }: { set: GameSet; close: () => void; done?: () => void }) {
  const { user, status } = useApp(), all = set.questions.length, [f, setF] = useState({ title: set.title, ends: evening(1), tries: 1, reveal: false, n: Math.min(all, 40), more: status.ai }), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const send = async (e: FormEvent) => {
    e.preventDefault(); setBusy(true); setError('');
    const some = f.n < all ? shuffle(set.questions).slice(0, f.n) : set.questions;
    try { const { id } = await call<{ id: string }>('POST', 'homework', { ...f, subject: set.subject, questions: some }); if (f.more) fresh = id; done?.(); go('homework/' + id) } catch (x) { setError((x as Error).message); setBusy(false) }
  };
  return <Modal title="Үйге тест беру" close={close}>{!user ? <><p>Үй жұмысын мұғалім өз аккаунтынан береді, ол тегін.</p><a className="btn" href="#/login">Кіру</a></>
    : all < 2 ? <p>Бұл жинақта сұрақ аз. Кемінде 2 толық сұрақ қосыңыз.</p>
      : <form className="form one" onSubmit={send}><p>Сілтеме шығады. Оны сынып чатына жібересіз, оқушы аккаунтсыз ашып, үйден орындайды. Балы өзі есептеледі.</p>
        <Field label="Атауы"><input required maxLength={200} value={f.title} onChange={e => setF({ ...f, title: e.target.value })} /></Field><EndsField value={f.ends} set={ends => setF({ ...f, ends })} />
        <div className="jtwo"><Field label="Сұрақ саны"><select value={f.n} onChange={e => setF({ ...f, n: +e.target.value })}>{[...new Set([5, 10, 15, 20, 30, Math.min(all, 40)])].filter(n => n <= all).sort((a, b) => a - b).map(n => <option key={n} value={n}>{n}</option>)}</select></Field><Field label="Неше рет тапсыруға болады"><select value={f.tries} onChange={e => setF({ ...f, tries: +e.target.value })}>{[1, 2, 3].map(n => <option key={n} value={n}>{`${n} рет`}</option>)}</select></Field></div>
        <Field label="Дұрыс жауабы қашан көрінеді"><select value={f.reveal ? 1 : 0} onChange={e => setF({ ...f, reveal: e.target.value === '1' })}><option value={0}>Мерзімі біткен соң</option><option value={1}>Тапсырып болған соң бірден</option></select></Field>
        {status.ai && <label className="hwcheck"><input type="checkbox" checked={f.more} onChange={e => setF({ ...f, more: e.target.checked })} /><span><b>Қателескен тақырыбынан жаттығу беру</b><small>Оқушы тапсырып болған соң, қателескен тақырыбынан жаңа 5 сұрақ алады. Балға қосылмайды. ЖИ бір рет қолданылады.</small></span></label>}
        {error && <Note bad>{error}</Note>}<div className="row"><button className="btn gold" disabled={busy}>{busy ? <Loader2 className="turn" size={18} /> : <Send size={18} />}Сілтеме алу</button></div></form>}</Modal>;
}
export function HomeworkPage({ id }: { id?: string }) { return id ? <Results key={id} id={id} /> : <Works /> }
/** Questions from the textbook: a photo of the page or the topic as the book names it. */
function Works() {
  const { data, error } = useLoad<{ works: Work[] }>('homeworks');
  return <><h1>Үй жұмысы</h1><p className="sub">Кітаптағы тақырыптан тест шығады, оны сілтемемен жібересіз. Оқушы телефоннан, аккаунтсыз орындайды, балы осында өзі түседі.</p>
    <FromBook />
    {error ? <Note bad>{error}</Note> : !data ? <Spin /> : data.works.length > 0 && <><div className="head"><h2>Берілген жұмыстар</h2></div><More list={data.works} n={12}>{part => <ul className="rows">{part.map(h => { const over = Date.now() > h.ends; return <li key={h.id}><a href={'#/homework/' + h.id}><b className={'tag ' + (over ? '' : 'g')}>{over ? 'Аяқталды' : 'Ашық'}</b><span className="t">{h.title}</span><small><span className="nb">{`${h.done} оқушы тапсырды`}</span> <When at={h.ends} /></small></a></li> })}</ul>}</More></>}</>;
}
const DRAFT = 'hw-draft';
function FromBook() {
  const { user, status } = useApp(), [set, setSet] = useState<GameSet | null>(() => { try { return JSON.parse(sessionStorage.getItem(DRAFT) || 'null') } catch { return null } }), kept = Number(store.get('grade'));
  const [f, setF] = useState({ subject: ownSubjects(user)[0] || SUBJECTS[0], grade: GRADES.includes(kept) ? kept : 5, topic: '', count: 10 }), [photos, setPhotos] = useState<string[]>([]), [busy, setBusy] = useState(false), [error, setError] = useState(''), [n, setN] = useState(0);
  // The questions cost one use of the AI, so they stay until the teacher starts again.
  const keep = (s: GameSet | null) => { setSet(s); try { sessionStorage.setItem(DRAFT, JSON.stringify(s)) } catch { /* no room */ } };
  const make = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setError(''); try { const r = await call<{ topic: string; questions: Question[] }>('POST', 'book-quiz', { ...f, photos }); keep({ title: r.topic || f.subject, subject: f.subject, questions: r.questions, pairs: [] }); setPhotos([]) } catch (x) { setError((x as Error).message) } setBusy(false); setN(x => x + 1) };
  if (set) return <Draft set={set} keep={keep} />;
  return <form className="form hwbook" onSubmit={make}><h2>Кітаптағы тақырыптан</h2>
    <BookPages photos={photos} set={setPhotos} max={3} />
    <Field label={photos.length ? 'Тақырыбы (жазбасаңыз да болады)' : 'Немесе тақырыбын кітаптағыдай жазыңыз'}><input maxLength={300} placeholder="Мысалы: Ньютонның екінші заңы" value={f.topic} onChange={e => setF({ ...f, topic: e.target.value })} /></Field>
    <div className="hwthree"><Field label="Пән"><Subjects value={f.subject} set={subject => setF({ ...f, subject })} /></Field><Field label="Сынып"><select value={f.grade} onChange={e => setF({ ...f, grade: +e.target.value })}>{GRADES.map(g => <option key={g} value={g}>{g}</option>)}</select></Field><Field label="Сұрақ саны"><select value={f.count} onChange={e => setF({ ...f, count: +e.target.value })}>{[5, 10, 15].map(x => <option key={x} value={x}>{x}</option>)}</select></Field></div>
    {!photos.length && f.topic.trim() !== '' && <p className="sub">Суретсіз сұрақтар тақырып атауы бойынша жазылады. Дәл кітаптағыдай болуы үшін бетін түсіріңіз.</p>}
    {!status.ai && <Note>ЖИ кілті қосылмаған, сондықтан сұрақ жазыла алмайды.</Note>}{error && <Note bad>{error}</Note>}
    <div className="row"><button className="btn gold" disabled={busy || !status.ai || (!photos.length && f.topic.trim().length < 3)}>{busy ? <Loader2 className="turn" size={19} /> : <Sparkles size={19} />}{busy ? 'Сұрақтар жазылуда…' : 'Сұрақтарды дайындау'}</button><Left n={n} /></div></form>;
}
/** The teacher reads the questions first: a wrong key would spoil the marks of the whole class. */
function Draft({ set, keep }: { set: GameSet; keep: (s: GameSet | null) => void }) {
  const put = (i: number, x: Partial<Question>) => keep({ ...set, questions: set.questions.map((q, k) => k === i ? { ...q, ...x } : q) }), full = set.questions.length > 1 && set.questions.every(q => q.q.trim() && q.options.every(o => o.trim()) && new Set(q.options.map(o => o.trim().toLowerCase())).size === 4);
  return <section className="hwdraft"><h2>{set.title}</h2><p className="sub">Жіберер алдында бір қарап шығыңыз: дұрыс жауабы сары түспен белгіленген. Түзетуге, басқа жауапты белгілеуге, сұрақты өшіруге болады.</p>
    <ol>{set.questions.map((q, i) => <li key={i}><div className="hwq"><b>{i + 1}</b><textarea rows={2} maxLength={400} aria-label={`${i + 1}-сұрақ`} value={q.q} onChange={e => put(i, { q: e.target.value })} /><button className="icon" aria-label={`${i + 1}-сұрақты өшіру`} onClick={() => keep({ ...set, questions: set.questions.filter((_, k) => k !== i) })}><Trash2 size={18} /></button></div>
      <div className="hwkeys">{q.options.map((o, k) => <label key={k} className={k === q.answer ? 'on' : ''}><input type="radio" name={'key' + i} aria-label="Дұрыс жауап осы" checked={k === q.answer} onChange={() => put(i, { answer: k, why: '' })} /><input maxLength={200} aria-label={`${k + 1}-нұсқа`} value={o} onChange={e => put(i, { options: q.options.map((v, z) => z === k ? e.target.value : v) })} /></label>)}</div>{q.why && <small>{q.why}</small>}</li>)}</ol>
    {!full && <Note bad>Кемінде 2 сұрақ қалсын, әрқайсысында 4 әртүрлі жауап болсын.</Note>}
    <div className="row">{full && <HomeworkButton className="btn gold" text="Сілтемемен жіберу" set={() => set} done={() => keep(null)} />}<button className="btn plain" onClick={() => { if (confirm('Бұл сұрақтар өшіп, жаңадан басталады. Жалғастырасыз ба?')) keep(null) }}>Басқа тақырып</button></div></section>;
}
function Share({ work }: { work: Work }) {
  const { toast } = useApp(), url = linkOf(work.code), [qr, setQr] = useState(''), d = `${dayName(isoOf(new Date(work.ends)))}, ${hour(work.ends)}`;
  const text = lang === 'en' ? `Homework: ${work.title}\nDue: ${t ? t(dayName(isoOf(new Date(work.ends)))) : ''}, ${hour(work.ends)}\n${url}` : lang === 'ru' ? `Домашнее задание: ${work.title}\nСдать до: ${t ? t(dayName(isoOf(new Date(work.ends)))) : ''}, ${hour(work.ends)}\n${url}` : `Үй жұмысы: ${work.title}\nМерзімі: ${d}\n${url}`;
  return <section className="hwshare"><h2>Оқушыларға жіберіңіз</h2><div className="refcopy"><input readOnly value={url} aria-label="Үй жұмысының сілтемесі" onFocus={e => e.target.select()} /><button className="btn" onClick={() => navigator.clipboard.writeText(url).then(() => toast('Сілтеме көшірілді'), () => toast('Қолмен белгілеп көшіріңіз.', true))}><Copy size={18} />Көшіру</button></div>
    <div className="row"><a className="btn wa" target="_blank" rel="noreferrer" href={'https://wa.me/?text=' + encodeURIComponent(text)}><Send size={18} />WhatsApp-қа жіберу</a><button className="btn glass" onClick={() => QRCode.toDataURL(url, { width: 640, margin: 1 }).then(setQr)}><QrCode size={18} />QR көрсету</button></div>
    {qr && <Modal title="Телефон камерасымен ашыңыз" close={() => setQr('')}><img className="hwqr" src={qr} alt="Үй жұмысының QR коды" width="640" height="640" /></Modal>}</section>;
}
function Results({ id }: { id: string }) {
  const { toast } = useApp(), { data, error, reload } = useLoad<Full>('homework?id=' + encodeURIComponent(id)), [ends, setEnds] = useState(0), [busy, setBusy] = useState(false);
  // While the page is open, new works appear by themselves.
  useEffect(() => { const f = () => { if (!document.hidden) reload() }, k = setInterval(f, 30_000); document.addEventListener('visibilitychange', f); return () => { clearInterval(k); document.removeEventListener('visibilitychange', f) } }, []);
  if (error && !data) return <Note bad>{error}</Note>; if (!data) return <Spin />;
  const { work: w, done, stats } = data, sent = done.filter(d => d.used), begun = done.filter(d => !d.used), over = Date.now() > w.ends, mean = sent.length ? pct(sent.reduce((s, d) => s + d.best, 0), sent.length * w.total) : 0, hard = stats.map((s, i) => ({ ...s, i, p: pct(s.right, sent.length) })).sort((a, b) => a.p - b.p);
  const run = async (f: () => Promise<unknown>, then = reload) => { setBusy(true); try { await f(); setEnds(0); then() } catch (e) { toast((e as Error).message, true) } setBusy(false) };
  const excel = () => saveTables(w.title, [['Оқушылар', [8, 30, 14, 14, 10, 14, 12], [['Орны', 'Аты', 'Дұрыс жауап', 'Сұрақ саны', 'Пайызы', 'Неше рет', 'Жаттығу'], ...sent.map((d, i) => [i + 1, d.name, d.best, w.total, pct(d.best, w.total), d.used, d.more ? d.more.join(' / ') : ''])]], ['Сұрақтар', [70, 34, 16, 10], [['Сұрақ', 'Дұрыс жауабы', 'Дұрысы', 'Пайызы'], ...stats.map(s => [s.q, s.answer, s.right, pct(s.right, sent.length)])]]]).catch(e => toast((e as Error).message, true));
  return <><a className="back" href="#/homework">Барлық үй жұмысы</a><h1>{w.title}</h1><p className="sub">{`${w.total} сұрақ.`} {over ? 'Мерзімі бітті:' : 'Мерзімі:'} <When at={w.ends} /></p>
    {!over && <Share work={w} />}
    <dl className="stats hwstats"><div><dd>{sent.length}</dd><dt>тапсырды</dt></div><div><dd>{begun.length}</dd><dt>бастап, жібермеді</dt></div><div><dd>{sent.length ? mean + '%' : '–'}</dd><dt>орташа нәтиже</dt></div></dl>
    {!done.length ? <p className="empty">Әзірге ешкім ашқан жоқ. Нәтиже осында өзі шығады.</p> : <>
      <div className="row tools"><ToJournal title={w.title} subject={w.subject} max={w.total} source={w.id} rows={sent.map(d => ({ name: d.name, points: d.best }))} /><button className="btn plain" disabled={!sent.length} onClick={excel}><Download size={18} />Excel-ге жүктеу</button></div>
      <ol className="hwlist">{[...sent, ...begun].map(d => <li key={d.id}><b>{d.name}</b>{d.used ? <><span className={tone(pct(d.best, w.total))}>{d.best} / {w.total}</span><small><When at={d.sent} />{d.used > 1 && <>{`, ${d.used} рет тапсырды`}</>}{d.more && <>{`, жаттығу: ${d.more[0]} / ${d.more[1]}`}</>}</small></> : <><span className="gone">–</span><small>Бастады, әлі жіберген жоқ</small></>}<button className="icon" disabled={busy} aria-label={`Өшіру: ${d.name}`} onClick={() => { if (confirm(`${d.name}: нәтижесі өшірілсін бе? Содан кейін қайта тапсыра алады.`)) void run(() => call('DELETE', 'homework-done', { id, pupil: d.id })) }}><X size={18} /></button></li>)}</ol>
      <Missing done={done} />
      {sent.length > 0 && <><h2>Қай сұрақ қиын болды</h2><ol className="hwhard">{hard.map(s => <li key={s.i}><span className={tone(s.p)}>{s.p}%</span><div><b>{s.q}</b><small>{`Дұрысы: ${s.answer}`}{s.why && <>. {s.why}</>}</small></div></li>)}</ol></>}</>}
    <Practice id={id} more={data.more} reload={reload} />
    <div className="row foot"><button className="btn plain" onClick={() => setEnds(evening(1))}>{over ? 'Қайта ашу' : 'Мерзімін өзгерту'}</button>{!over && <button className="btn plain" disabled={busy} onClick={() => { if (confirm('Жұмыс қазір жабылсын ба? Оқушылар бұдан кейін жібере алмайды.')) void run(() => call('POST', 'homework-ends', { id, stop: true })) }}>Қазір жабу</button>}<button className="btn plain" disabled={busy} onClick={() => { if (confirm('Үй жұмысы мен оқушылардың нәтижесі өшірілсін бе?')) void run(() => call('DELETE', 'homework', { id }), () => go('homework')) }}><Trash2 size={18} />Өшіру</button></div>
    {ends > 0 && <Modal title="Жаңа мерзім" close={() => setEnds(0)}><form className="form one" onSubmit={e => { e.preventDefault(); void run(() => call('POST', 'homework-ends', { id, ends })) }}><EndsField value={ends} set={setEnds} /><div className="row"><button className="btn" disabled={busy}>Сақтау</button></div></form></Modal>}</>;
}
/** Questions for those who made mistakes. The teacher sees them with the keys. */
function Practice({ id, more, reload }: { id: string; more: Full['more']; reload: () => void }) {
  const { status } = useApp(), [busy, setBusy] = useState(false), [error, setError] = useState(''), wait = busy || more === 'wait';
  const make = async (again = false) => { setBusy(true); setError(''); try { await call('POST', 'homework-more', { id, again }) } catch (e) { setError((e as Error).message) } setBusy(false); reload() };
  useEffect(() => { if (fresh === id) { fresh = ''; if (!more) void make() } }, []);
  if (!more && !status.ai && !error) return null;
  return <section className="hwmore"><h2>Қателескенге жаттығу</h2>{wait ? <Spin text="Сұрақтар жазылуда. Сілтемені қазір-ақ жібере беріңіз." /> : !Array.isArray(more) ? <><p>ЖИ осы жұмыстың әр тақырыпшасына жаңа сұрақ жазады. Оқушы тапсырып болған соң, қателескен тақырыбынан 5 сұрақ алады. Балға қосылмайды.</p>{error && <Note bad>{error}</Note>}<div className="row"><button className="btn" onClick={() => void make()}><Sparkles size={18} />Жаттығу қосу</button></div></>
    : <><p>Оқушы тапсырып болған соң, қателескен тақырыбынан 5 сұрақ алады. Балға қосылмайды.</p>{error && <Note bad>{error}</Note>}{more.map(g => <details key={g.name}><summary>{g.name}<small>{`${g.questions.length} сұрақ`}</small></summary><ol>{g.questions.map(q => <li key={q.q}><b>{q.q}</b><small>{`Дұрысы: ${q.options[q.answer]}`}{q.why && <>. {q.why}</>}</small></li>)}</ol></details>)}<Rate kind="practice" id={id} title="ЖИ жазған сұрақтарды бағалаңыз" />{status.ai && <div className="row"><button className="btn plain" onClick={() => { if (confirm('Жаттығу сұрақтары жаңадан жазылсын ба? ЖИ тағы бір рет қолданылады. Бастап қойған оқушыда ескі сұрақтары қалады.')) void make(true) }}><Sparkles size={18} />Басқа сұрақтар жазу</button></div>}</>}</section>;
}
/** Compares the results with a class of the register. */
function Missing({ done }: { done: Done[] }) {
  const { data } = useLoad<{ classes: { id: string; name: string; pupils: { id: string; name: string }[] }[] }>('classes'), [cid, setCid] = useState(''), c = data?.classes.find(x => x.id === cid);
  if (!data?.classes.some(x => x.pupils.length)) return null;
  const here = new Set(c ? done.filter(d => d.used).map(d => guess(d.name, c.pupils)) : []), gone = c?.pupils.filter(p => !here.has(p.id)) || [];
  return <section className="hwmiss"><Field label="Кім тапсырмады? Сыныпты таңдаңыз"><select value={cid} onChange={e => setCid(e.target.value)}><option value="">Таңдаңыз</option>{data.classes.filter(x => x.pupils.length).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>{c && (gone.length ? <><p><b>{`${gone.length} оқушы тапсырмаған не атын басқаша жазған:`}</b></p><p>{gone.map(p => p.name).join(', ')}</p></> : <p><b>Сыныптың бәрі тапсырды.</b></p>)}</section>;
}

// ---------- The pupil at home ----------
type Seen = { q: string; options: string[]; answer: number; why: string; choice: number | null }[];
type Extra = { topics: string[]; questions?: { q: string; options: string[] }[]; right?: number; review?: Seen };
type Head = { more?: Extra; title: string; subject: string; total: number; ends: number; tries: number; closed: boolean; name?: string; right?: number; left?: number; sent?: boolean; now?: number; questions?: { q: string; options: string[] }[]; review?: Seen };
/** Everybody gets an order of their own, the same one every time the page is opened. */
function orderOf(n: number, seed: string) { let h = 2166136261; for (const c of seed) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const a = Array.from({ length: n }, (_, i) => i); for (let i = n - 1; i > 0; i--) { h = Math.imul(h ^ h >>> 15, 2246822507) + 0x6d2b79f5 | 0; const j = (h >>> 0) % (i + 1); [a[i], a[j]] = [a[j], a[i]] } return a }
export function Solve({ code }: { code: string }) {
  const key = 'hw-' + code, [token, setToken] = useState(() => store.get(key) || ''), [h, setH] = useState<Head | null>(null), [error, setError] = useState(''), [name, setName] = useState(''), [busy, setBusy] = useState(false), [again, setAgain] = useState(false), [train, setTrain] = useState(false);
  const load = async (k = token) => { setError(''); try { setH(await pupil<Head>('GET', 'hw-open?code=' + encodeURIComponent(code), k)); return true } catch (e) { setError(e instanceof Gone || !(e as Error).name.match(/Timeout|Type/) ? (e as Error).message : 'Интернет байланысы жоқ. Қосылымды тексеріңіз.'); return false } };
  useEffect(() => { void load() }, []);
  const start = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setError(''); try { const r = await call<{ token: string }>('POST', 'hw-start', { code, name }); store.set(key, r.token); setToken(r.token); await load(r.token) } catch (x) { setError((x as Error).message) } setBusy(false) };
  const shell = (body: ReactNode) => <div className="hw"><header><Logo /><LangSwitch /></header><main>{body}</main></div>;
  if (!h) return shell(error ? <><Note bad>{error}</Note><button className="btn" onClick={() => void load()}>Қайталау</button></> : <Spin />);
  const top = <div className="hwtop"><p>Үй жұмысы</p><h1>{h.title}</h1></div>;
  if (!h.name) return shell(<>{top}{h.closed ? <Note>Бұл жұмыстың мерзімі бітті. Мұғаліміңізге айтыңыз.</Note> : <form className="hwcard" onSubmit={start}><p>{`${h.total} сұрақ.`} Мерзімі: <When at={h.ends} />. {h.tries > 1 ? `${h.tries} рет тапсыруға болады, ең жақсы нәтиже есептеледі.` : 'Бір-ақ рет тапсырасыз.'}</p><Field label="Атыңыз бен тегіңіз"><input required autoFocus minLength={2} maxLength={40} autoComplete="off" placeholder="Мысалы: Аружан С." value={name} onChange={e => setName(e.target.value)} /></Field>{error && <Note bad>{error}</Note>}<button className="btn gold big" disabled={busy || name.trim().length < 2}>{busy && <Loader2 className="turn" size={20} />}Бастау</button></form>}</>);
  if (h.questions && (!h.sent || again)) return shell(<Paper key={h.left} list={h.questions} seed={token} turn={h.tries - h.left!} slot={key + '-a'} send={async (turn, answers) => { const x = await pupil<Partial<Head>>('POST', 'hw-send', token, { turn, answers }); setAgain(false); setH({ ...h, sent: true, questions: undefined, ...x }) }} />);
  const more = async (path: string, body: object) => { const x = await pupil<{ more: Extra }>('POST', path, token, body); setH({ ...h, more: x.more }); window.scrollTo(0, 0) };
  const begin = async () => { setBusy(true); setError(''); try { if (!h.more?.questions) await more('hw-more', {}); setTrain(true) } catch (e) { setError(wrong(e, 'Интернет байланысы жоқ. Қосылымды тексеріңіз.')) } setBusy(false) };
  if (train && h.more?.questions) return shell(<><div className="hwtop"><p>Жаттығу, балға қосылмайды</p></div><Paper key="more" list={h.more.questions} seed={token} turn={9} slot={key + '-m'} send={async (_, answers) => { await more('hw-more-send', { answers }); setTrain(false) }} /></>);
  const best = h.right || 0, p = pct(best, h.total);
  return shell(<>{top}{!h.sent ? <Note>{`${h.name}, жұмысыңыз жіберілмей қалды, мерзімі бітті. Мұғаліміңізге айтыңыз.`}</Note> : <section className="hwcard hwdone"><Check size={46} /><h2>{`${h.name}, жұмысыңыз жіберілді`}</h2><b className={tone(p)}>{best} / {h.total}</b>{h.now !== undefined && h.now < best && <p>{`Бұл жолы ${h.now}. Ең жақсы нәтижеңіз есептеледі.`}</p>}
    {h.left ? <><p>{`Тағы ${h.left} рет тапсыра аласыз.`}</p><button className="btn gold big" disabled={busy} onClick={async () => { setBusy(true); if (await load()) setAgain(true); setBusy(false) }}>Қайта орындау</button></> : !h.review && <p>Дұрыс жауаптары мерзімі біткен соң осы сілтемеде ашылады.</p>}{error && <Note bad>{error}</Note>}</section>}
    {h.more && <section className="hwcard hwtrain"><h2>{h.more.review ? `Жаттығу нәтижесі: ${h.more.right} / ${h.more.review.length}` : 'Қателескен тақырыбыңызды жаттықтырыңыз'}</h2><p>{h.more.review ? (h.more.right === h.more.review.length ? 'Керемет, бұл тақырыпты түсіндіңіз.' : 'Төменде дұрыс жауаптары мен түсіндірмесі тұр.') : 'Осы тақырыптан жаңа сұрақтар. Балға әсер етпейді, жауабы бірден шығады.'}</p><ul>{h.more.topics.map(x => <li key={x}>{x}</li>)}</ul>{!h.more.review && <button className="btn gold big" disabled={busy} onClick={begin}>{busy && <Loader2 className="turn" size={20} />}{h.more.questions ? 'Жаттығуды жалғастыру' : 'Жаттығуды бастау'}</button>}</section>}
    {h.more?.review && <Review list={h.more.review} />}{h.review && h.more?.review && <h2>Үй жұмысының жауаптары</h2>}{h.review && <Review list={h.review} />}</>);
}
const wrong = (e: unknown, net: string) => e instanceof Gone || !(e as Error).name.match(/Timeout|Type/) ? (e as Error).message : net;
const Review = ({ list }: { list: Seen }) => <ol className="hwreview">{list.map((x, i) => <li key={i} className={x.choice === x.answer ? 'ok' : 'no'}><h3>{x.q}</h3><p>{x.choice === x.answer ? <Check size={18} /> : <X size={18} />}<span>{x.choice === null ? 'Жауап берілмеді' : x.options[x.choice]}</span></p>{x.choice !== x.answer && <p><b>{`Дұрысы: ${x.options[x.answer]}`}</b></p>}{x.why && <small>{x.why}</small>}</li>)}</ol>;
function Paper({ list, seed: token, turn, slot: key, send: deliver }: { list: { q: string; options: string[] }[]; seed: string; turn: number; slot: string; send: (turn: number, answers: (number | null)[]) => Promise<void> }) {
  const order = useMemo(() => orderOf(list.length, token + turn), []), [n, setN] = useState(0), [busy, setBusy] = useState(false), [error, setError] = useState('');
  // Kept on the phone, so a closed page or a dead battery does not lose the work.
  const [mine, setMine] = useState<(number | null)[]>(() => { try { const x = JSON.parse(store.get(key) || ''); if (x.turn === turn && x.a.length === list.length) return x.a } catch { /* nothing kept */ } return list.map(() => null) });
  const i = order[n], x = list[i], opts = useMemo(() => orderOf(x.options.length, token + turn + i), [i]), left = mine.filter(a => a === null).length;
  const pick = (o: number) => { const a = mine.map((v, k) => k === i ? o : v); setMine(a); store.set(key, JSON.stringify({ turn, a })) };
  const send = async () => { if (left && !confirm(`${left} сұраққа жауап берілмеді. Сонда да жіберілсін бе?`)) return; setBusy(true); setError(''); try { await deliver(turn, mine); store.set(key, '') } catch (e) { setError(wrong(e, 'Жіберілмеді: интернет байланысы жоқ. Жауаптарыңыз сақтаулы, қайта басыңыз.')); setBusy(false) } };
  return <div className="hwpaper"><div className="hwdots" role="group" aria-label="Сұрақтар">{order.map((q, k) => <button key={k} className={mine[q] !== null ? 'full' : ''} aria-current={k === n ? 'step' : undefined} aria-label={`${k + 1}-сұрақ`} onClick={() => setN(k)}>{k + 1}</button>)}</div>
    <h1>{x.q}</h1><div className="hwopts" role="radiogroup" aria-label="Жауаптар">{opts.map((o, k) => <button key={o} role="radio" aria-checked={mine[i] === o} onClick={() => pick(o)}><b>{'ABCD'[k]}</b><span>{x.options[o]}</span></button>)}</div>
    {error && <Note bad>{error}</Note>}<div className="hwnav"><button className="btn plain" disabled={!n} onClick={() => setN(n - 1)}><ArrowLeft size={18} />Артқа</button>{n < list.length - 1 ? <button className="btn" onClick={() => setN(n + 1)}>Келесі<ArrowRight size={18} /></button> : <button className="btn gold" disabled={busy} onClick={send}>{busy ? <Loader2 className="turn" size={18} /> : <Send size={18} />}Жіберу</button>}</div></div>;
}
