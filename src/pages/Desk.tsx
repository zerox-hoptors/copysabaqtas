import { FROM } from './Share';
import { useEffect, useState, type FormEvent } from 'react';
import { CreditCard, Mail, Send } from 'lucide-react';
import { call, date, useApp, useLoad, type Notice } from '../api';
import { Field, Note, Spin } from '../ui';
import { costOf, GRADES, PERIODS, ROWS, type Period, type Tariff } from '../../shared/price.js';
import { tenge } from './Price';
import { Promos } from './Promos';
import { BackupBox } from './BackupBox';
import { MailBox } from './MailBox';
import { PLACES } from '../../shared/seen.js';
import { TelegramBox } from './TelegramBox';
import { SeasonBox } from '../Season';

type Report = { root: string; joined: number; came: number; back: number; ai: number; aiUsers: number; paid: number; money: number; promo: number; games: number; payments: number; letters: number; teachers: number; open: number; first: string | null; counts: Record<string, number>; counted: string | null; from: { src: string; n: number }[]; link: number; ai_keys: Record<string, boolean> };
export type Letter = { id: string; mine: number; text: string; created: number };
const TERMS = [[1, 'Бүгін'], [7, '7 күн'], [30, '30 күн'], [0, 'Барлығы']] as const, KEYS = [['gemini', 'Gemini', 'GEMINI_API_KEY'], ['groq', 'Groq', 'GROQ_API_KEY'], ['openrouter', 'OpenRouter', 'OPENROUTE_API_KEY'], ['openai', 'OpenAI', 'OPENAI_API_KEY']];
const time = (t: number) => new Date(t).toLocaleString('kk-KZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** The way of a newcomer from the first visit to the payment, and where newcomers come from. Sums only, nobody is followed. */
function Guests({ r }: { r: Report }) {
  const c = (k: string) => r.counts[k] || 0, first = c('new'), rows = [['Алғаш рет кірді', first], ['Сабақ ашты', c('lesson')], ['Файл жүктеді', c('file')], ['Тіркелу бетін ашты', c('form')], ['Тіркелді', r.joined], ['Төледі', r.paid]] as const, top = Math.max(1, ...rows.map(x => x[1]));
  const from = Object.entries(PLACES).map(([k, [n]]) => [n, c('from:' + k)] as const).filter(x => x[1]).sort((a, b) => b[1] - a[1]);
  return <section className="report"><h2>Сайтқа келушілер</h2>{!r.counted ? <p className="sub">Есеп жаңа қосылды. Алғашқы адам кіргенде сандар осында шығады.</p> : <>
    <ul className="funnel">{rows.map(([n, v]) => <li key={n}><span>{n}</span><i><em style={{ width: 100 * v / top + '%' }} /></i><b>{v}</b></li>)}</ul>
    {from.length > 0 && <><h3>Қайдан келді</h3><ul className="funnel">{from.map(([n, v]) => <li key={n}><span>{n}</span><i><em style={{ width: 100 * v / from[0][1] + '%' }} /></i><b>{v}</b></li>)}</ul></>}
    <p className="sub">{`Есеп ${r.counted.split('-').reverse().join('.')} күнінен бері жүреді. Күнделікті кірулер қосындысы: ${c('day')}.`} Әр браузер бір адам болып саналады. Әкімші мен жарысқа кірген оқушылар саналмайды.</p></>}</section>;
}
/** What waits for a decision and how the site is doing. */
/** Where new teachers heard of the site: their own answers, and those who pressed a colleague's link. */
function Came({ r }: { r: Report }) {
  const rows = [...r.from.map(x => [FROM[x.src] || x.src, x.n] as const), ...(r.link ? [['Әріптестің сілтемесімен', r.link] as const] : [])].sort((a, b) => b[1] - a[1]), top = Math.max(1, ...rows.map(x => x[1]));
  return <section className="report"><h2>Сайтты қайдан білген</h2>{rows.length ? <ul className="funnel">{rows.map(([n, v]) => <li key={n}><span>{n}</span><i><em style={{ width: 100 * v / top + '%' }} /></i><b>{v}</b></li>)}</ul> : <p className="sub">Әзірге жауап жоқ. Жаңа тіркелген мұғалімнен бір рет сұралады.</p>}</section>;
}
export function Overview({ open }: { open: (tab: 'pay' | 'mail') => void }) {
  const { user } = useApp(), [days, setDays] = useState<number>(7), { data: r, error } = useLoad<Report>('desk/report?days=' + days);
  if (error) return <Note bad>{error}</Note>; if (!r) return <Spin />;
  const rows = [['Жаңа тіркелген', r.joined], ['Сайтқа кірген', r.came], ['Кемінде екі күн кірген', r.back], ['ЖИ қолданған', r.aiUsers], ['Жазылым төлеген', r.paid]] as const, top = Math.max(1, ...rows.map(x => x[1]));
  return <><section className="todo"><h2>Шешім күтіп тұр</h2>{r.payments + r.letters ? <div className="row">{r.payments > 0 && <button className="btn" onClick={() => open('pay')}><CreditCard size={18} />{r.payments} төлемді тексеру</button>}{r.letters > 0 && <button className="btn" onClick={() => open('mail')}><Mail size={18} />{r.letters} жаңа хат</button>}</div> : <p>Бәрі реттелген, күтіп тұрған іс жоқ.</p>}</section>
    <div className="head period"><h2>Есеп</h2><div className="chips" role="group" aria-label="Кезең">{TERMS.map(([d, n]) => <button key={d} className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{n}</button>)}</div></div>
    <Guests r={r} />
    <section className="report"><h2>Тіркелген мұғалімдер мен төлем</h2>
      <p className="money"><b>{tenge(r.money)}</b><span>осы кезеңде расталған төлем{r.promo > 0 && `, ${r.promo} рет промокодпен`}</span></p>
      <ul className="funnel">{rows.map(([n, v]) => <li key={n}><span>{n}</span><i><em style={{ width: 100 * v / top + '%' }} /></i><b>{v}</b></li>)}</ul>
      <p className="sub">Барлығы {r.teachers} мұғалім тіркелген, {r.open} мұғалімнің жазылымы ашық. ЖИ {r.ai} рет қолданылды, тірі жарыс {r.games} рет өтті.{r.first && ` Кіру есебі ${r.first.split('-').reverse().join('.')} күнінен бері жүргізіледі.`}</p></section>
    <Came r={r} /><SeasonBox /><TelegramBox /><MailBox />{user?.id === r.root && <BackupBox />}<section className="aikeys"><h2>ЖИ қызметтері</h2><p className="sub">Осы ретпен сұралады: біріншісінің лимиті бітсе, келесісі жауап береді.</p><ul>{KEYS.map(([k, n, v]) => <li key={k} className={r.ai_keys[k] ? 'on' : ''}><b>{n}</b><span>{r.ai_keys[k] ? 'Кілті қосылған' : `Кілті жоқ: ${v}`}</span></li>)}</ul></section></>;
}
/** One conversation, the same for the teacher and the administrator. */
export function Talk({ list, left, send, hint }: { list: Letter[]; left: 0 | 1; send: (text: string) => Promise<void>; hint: string }) {
  const [text, setText] = useState(''), [busy, setBusy] = useState(false), { toast } = useApp();
  const go = async (e: FormEvent) => { e.preventDefault(); if (!text.trim() || busy) return; setBusy(true); try { await send(text); setText('') } catch (x) { toast((x as Error).message, true) } setBusy(false) };
  return <section className="talk"><ol>{list.map(l => <li key={l.id} className={l.mine === left ? 'them' : 'me2'}><p>{l.text}</p><small>{time(l.created)}</small></li>)}{!list.length && <li className="none">{hint}</li>}</ol><form onSubmit={go}><textarea rows={2} maxLength={2000} aria-label="Хат" placeholder="Хат жазу" value={text} onChange={e => setText(e.target.value)} /><button className="btn" disabled={busy || !text.trim()}><Send size={18} />Жіберу</button></form></section>;
}
/** The teacher's page: a letter to the administrator. */
export function LettersPage() {
  const { data, error, reload } = useLoad<{ letters: Letter[] }>('letters');
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) reload() }, 30_000); return () => clearInterval(t) }, []);
  return <><h1>Әкімшіге жазу</h1><p className="sub">Сұрақ, қате не ұсыныс болса, осында жазыңыз. Жауабы да осы бетке келеді.</p>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : <Talk list={data.letters} left={0} hint="Хат әлі жоқ." send={async text => { await call('POST', 'letters', { text }); reload() }} />}</>;
}
type Person = { id: string; name: string; email: string; last: number; fresh: number; text: string };
export function Mail2({ changed }: { changed: () => void }) {
  const { data, error, reload } = useLoad<{ people: Person[] }>('desk/letters'), [who, setWho] = useState<Person | null>(null);
  if (who) return <Thread key={who.id} who={who} back={() => { setWho(null); reload(); changed() }} />;
  return <><h2 className="mailh">Мұғалімдердің хаты</h2>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : data.people.length ? <ul className="cards">{data.people.map(p => <li key={p.id}><div><b>{p.name}{p.fresh > 0 && <em className="fresh">{p.fresh} жаңа</em>}</b><span className="oneline">{p.text}</span><small>{p.email}, {time(p.last)}</small></div><button className="btn plain" onClick={() => setWho(p)}>Ашу</button></li>)}</ul> : <p className="empty">Хат жоқ. Мұғалімдер профиліндегі «Әкімшіге жазу» арқылы жаза алады.</p>}<NoticeForm /></>;
}
function Thread({ who, back }: { who: Person; back: () => void }) {
  const { data, error, reload } = useLoad<{ letters: Letter[] }>('desk/letters?user=' + who.id);
  return <><button className="back" onClick={back}>Барлық хат</button><h2>{who.name}</h2>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : <Talk list={data.letters} left={1} hint="" send={async text => { await call('POST', 'desk/letters', { user: who.id, text }); reload() }} />}</>;
}
type Settings = { tariff: Tariff; free: number; notice: Notice | null };
function useSave() { const { toast, reload } = useApp(), [busy, setBusy] = useState(false); return { busy, save: async (path: string, body: object, ok: string) => { setBusy(true); let good = true; try { await call('POST', 'desk/' + path, body); toast(ok); await reload() } catch (e) { good = false; toast((e as Error).message, true) } setBusy(false); return good } } }
function NoticeForm() {
  const { data, reload } = useLoad<Settings>('desk/settings'), [f, setF] = useState({ title: '', text: '', until: '' }), { busy, save } = useSave();
  return <><h2>Хабарландыру</h2><p className="sub">Барлық мұғалімге сайттың жоғарғы жағында бір жолақ болып шығады.</p>{data?.notice && <Note><b>{data.notice.title}</b> {data.notice.text} <small>{date(data.notice.until)} күніне дейін.</small> <button className="btn plain" disabled={busy} onClick={async () => { await save('notice', {}, 'Хабарландыру алынды'); reload() }}>Алып тастау</button></Note>}
    <form className="form" onSubmit={async e => { e.preventDefault(); if (await save('notice', f, 'Хабарландыру шықты')) { setF({ title: '', text: '', until: '' }); reload() } }}><Field label="Тақырыбы"><input required maxLength={80} value={f.title} placeholder="Мысалы: Наурыз құтты болсын!" onChange={e => setF({ ...f, title: e.target.value })} /></Field><Field label="Қай күнге дейін"><input required type="date" value={f.until} onChange={e => setF({ ...f, until: e.target.value })} /></Field><div className="full"><Field label="Мәтіні"><textarea rows={2} maxLength={500} value={f.text} onChange={e => setF({ ...f, text: e.target.value })} /></Field></div><div className="row full"><button className="btn" disabled={busy}>Жариялау</button></div></form></>;
}
export function Prices() {
  const { data, error, reload } = useLoad<Settings>('desk/settings');
  return <>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : <><PriceTable key={JSON.stringify(data.tariff)} s={data} done={reload} /><FreeForm key={data.free} s={data} done={reload} /></>}<Promos /></>;
}
type Cells = { base: string; sale: string; until: string };
const TERM: Period[] = ['month', 'year'], EMPTY: Cells = { base: '', sale: '', until: '' };
/** The day in Kazakhstan, the way a date field wants it. */
const dayOf = (t: number) => t ? new Date(t + 5 * 3_600_000).toISOString().slice(0, 10) : '';
const cellsOf = (t: Tariff) => Object.fromEntries(TERM.map(p => [p, Object.fromEntries(ROWS.map(k => { const r = t[p][k]; return [k, { base: r.base ? String(r.base) : '', sale: r.sale ? String(r.sale) : '', until: dayOf(r.until) }] }))])) as Record<Period, Record<string, Cells>>;
const rowOf = (c: Cells) => ({ base: Number(c.base) || 0, sale: Number(c.sale) || 0, until: c.until ? Date.parse(c.until + 'T23:59:59+05:00') : 0 });
/** Prices of every grade with a discount and its last day. The last column shows what a teacher pays right now. */
function PriceTable({ s, done }: { s: Settings; done: () => void }) {
  const [t, setT] = useState(() => cellsOf(s.tariff)), [many, setMany] = useState<Record<Period, Cells>>({ month: EMPTY, year: EMPTY }), { busy, save } = useSave(), first = useState(() => JSON.stringify(t))[0], fresh = JSON.stringify(t) === first;
  const put = (p: Period, k: string, x: Partial<Cells>) => setT(o => ({ ...o, [p]: { ...o[p], [k]: { ...o[p][k], ...x } } }));
  /** The upper row writes the same number into every grade; «all together» stays as it is. */
  const spread = (p: Period, x: Partial<Cells>) => { setMany(o => ({ ...o, [p]: { ...o[p], ...x } })); setT(o => ({ ...o, [p]: Object.fromEntries(ROWS.map(k => [k, k === 'all' ? o[p][k] : { ...o[p][k], ...x }])) })) };
  const cells = (p: Period, name: string, c: Cells, set: (x: Partial<Cells>) => void, need: boolean) => <><td><input type="number" inputMode="numeric" required={need} min={100} aria-label={`${name}: негізгі баға`} value={c.base} onChange={e => set({ base: e.target.value })} /></td><td><input type="number" inputMode="numeric" min={10} aria-label={`${name}: жеңілдік бағасы`} value={c.sale} onChange={e => set({ sale: e.target.value })} /></td><td><input type="date" aria-label={`${name}: жеңілдік қай күнге дейін`} value={c.until} onChange={e => set({ until: e.target.value })} /></td></>;
  const nowCell = (p: Period, k: string) => {
    const r = rowOf(t[p][k]), c = costOf(r), sum = GRADES.reduce((n, g) => n + costOf(rowOf(t[p][g])).sum, 0);
    if (!r.base) return <td className="nowp"><b>{tenge(sum)}</b><small>жеке есеп</small></td>;
    return <td className="nowp"><b>{tenge(k === 'all' ? Math.min(c.sum, sum) : c.sum)}</b>{k === 'all' && c.sum >= sum ? <small>жеке есеп арзан</small> : c.percent > 0 ? <small className="ok">−{c.percent}%</small> : r.sale >= r.base ? <small className="bad">қате</small> : r.sale > 0 ? <small>мерзімі өтті</small> : null}</td>;
  };
  return <form className="tariff" onSubmit={async e => { e.preventDefault(); if (await save('prices', { tariff: t }, 'Баға сақталды')) done() }}>
    <div className="head"><h2>Бір сыныптың бағасы, ₸</h2><button className="btn" disabled={busy || fresh}>{busy ? 'Сақталуда…' : 'Сақтау'}</button></div>
    <p className="sub">«Жеңілдік бағасы» толтырылса, сайтта ескі баға сызылып, жаңасы көрсетіледі. «Дейін» күні өткен соң негізгі баға өзі қайтады (бос қалса, мерзімсіз). «Барлық сынып бірге» – мұғалім бәрін бірге таңдағанда (бос қалса, сыныптар жеке есептеледі). Төлеп қойған адамдарға әсер етпейді.</p>
    {TERM.map(p => <div className="tbox" key={p}><table><thead><tr><th scope="col">{PERIODS[p]}</th><th scope="col">Негізгі баға</th><th scope="col">Жеңілдік бағасы</th><th scope="col">Жеңілдік … дейін</th><th scope="col">Қазір</th></tr></thead><tbody>
      <tr className="many"><th scope="row">Бәріне бірдей қою</th>{cells(p, 'Барлық сыныпқа', many[p], x => spread(p, x), false)}<td /></tr>
      {ROWS.map(k => { const name = k === 'all' ? 'Барлық сынып бірге' : k + '-сынып'; return <tr key={k} className={k}><th scope="row">{name}</th>{cells(p, `${name}, ${PERIODS[p]}`, t[p][k], x => put(p, k, x), k !== 'all')}{nowCell(p, k)}</tr> })}
    </tbody></table></div>)}
  </form>;
}
function FreeForm({ s, done }: { s: Settings; done: () => void }) {
  const [until, setUntil] = useState(''), { busy, save } = useSave();
  return <>
    <h2>Тегін кезең</h2><p className="sub">Таңдаған күнге дейін ақылы бөлімдердің бәрі барлық тіркелген мұғалімге ашылады. Мерзімі бітсе, өзі жабылады.</p>{s.free > 0 ? <Note>Қазір бәріне тегін, {date(s.free)} күніне дейін. <button className="btn plain" disabled={busy} onClick={async () => { if (confirm('Тегін кезең қазір тоқтатылсын ба?') && await save('free', {}, 'Тегін кезең тоқтады')) done() }}>Тоқтату</button></Note>
      : <form className="form" onSubmit={async e => { e.preventDefault(); if (confirm('Барлық мұғалімге ақылы бөлімдер тегін ашылады. Бастайсыз ба?') && await save('free', { until }, 'Тегін кезең басталды')) done() }}><Field label="Қай күнге дейін"><input required type="date" value={until} onChange={e => setUntil(e.target.value)} /></Field><div className="row full"><button className="btn" disabled={busy}>Бастау</button></div></form>}</>;
}
