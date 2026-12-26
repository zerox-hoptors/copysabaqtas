import { useEffect, useState, type FormEvent } from 'react';
import { CreditCard, Mail, Send } from 'lucide-react';
import { call, date, useApp, useLoad, type Notice } from '../api';
import { Field, Note, Spin } from '../ui';
import { tenge } from './Price';
import { Promos } from './Promos';
import { TelegramBox } from './TelegramBox';

type Report = { joined: number; came: number; back: number; ai: number; aiUsers: number; paid: number; money: number; promo: number; games: number; payments: number; letters: number; teachers: number; open: number; first: string | null; ai_keys: Record<string, boolean> };
export type Letter = { id: string; mine: number; text: string; created: number };
const TERMS = [[1, 'Бүгін'], [7, '7 күн'], [30, '30 күн'], [0, 'Барлығы']] as const, KEYS = [['gemini', 'Gemini', 'GEMINI_API_KEY'], ['groq', 'Groq', 'GROQ_API_KEY'], ['openrouter', 'OpenRouter', 'OPENROUTE_API_KEY'], ['openai', 'OpenAI', 'OPENAI_API_KEY']];
const time = (t: number) => new Date(t).toLocaleString('kk-KZ', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

/** What waits for a decision and how the site is doing. */
export function Overview({ open }: { open: (tab: 'pay' | 'mail') => void }) {
  const [days, setDays] = useState<number>(7), { data: r, error } = useLoad<Report>('desk/report?days=' + days);
  if (error) return <Note bad>{error}</Note>; if (!r) return <Spin />;
  const rows = [['Жаңа тіркелген', r.joined], ['Сайтқа кірген', r.came], ['Кемінде екі күн кірген', r.back], ['ЖИ қолданған', r.aiUsers], ['Жазылым төлеген', r.paid]] as const, top = Math.max(1, ...rows.map(x => x[1]));
  return <><section className="todo"><h2>Шешім күтіп тұр</h2>{r.payments + r.letters ? <div className="row">{r.payments > 0 && <button className="btn" onClick={() => open('pay')}><CreditCard size={18} />{r.payments} төлемді тексеру</button>}{r.letters > 0 && <button className="btn" onClick={() => open('mail')}><Mail size={18} />{r.letters} жаңа хат</button>}</div> : <p>Бәрі реттелген, күтіп тұрған іс жоқ.</p>}</section>
    <section className="report"><div className="head"><h2>Есеп</h2><div className="chips" role="group" aria-label="Кезең">{TERMS.map(([d, n]) => <button key={d} className="chip" aria-pressed={days === d} onClick={() => setDays(d)}>{n}</button>)}</div></div>
      <p className="money"><b>{tenge(r.money)}</b><span>осы кезеңде расталған төлем{r.promo > 0 && `, ${r.promo} рет промокодпен`}</span></p>
      <ul className="funnel">{rows.map(([n, v]) => <li key={n}><span>{n}</span><i><em style={{ width: 100 * v / top + '%' }} /></i><b>{v}</b></li>)}</ul>
      <p className="sub">Барлығы {r.teachers} мұғалім тіркелген, {r.open} мұғалімнің жазылымы ашық. ЖИ {r.ai} рет қолданылды, тірі жарыс {r.games} рет өтті.{r.first && ` Кіру есебі ${r.first.split('-').reverse().join('.')} күнінен бері жүргізіледі.`}</p></section>
    <TelegramBox /><section className="aikeys"><h2>ЖИ қызметтері</h2><p className="sub">Осы ретпен сұралады: біріншісінің лимиті бітсе, келесісі жауап береді.</p><ul>{KEYS.map(([k, n, v]) => <li key={k} className={r.ai_keys[k] ? 'on' : ''}><b>{n}</b><span>{r.ai_keys[k] ? 'Кілті қосылған' : `Кілті жоқ: ${v}`}</span></li>)}</ul></section></>;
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
type Settings = { prices: { month: number; year: number }; free: number; notice: Notice | null };
function useSave() { const { toast, reload } = useApp(), [busy, setBusy] = useState(false); return { busy, save: async (path: string, body: object, ok: string) => { setBusy(true); let good = true; try { await call('POST', 'desk/' + path, body); toast(ok); await reload() } catch (e) { good = false; toast((e as Error).message, true) } setBusy(false); return good } } }
function NoticeForm() {
  const { data, reload } = useLoad<Settings>('desk/settings'), [f, setF] = useState({ title: '', text: '', until: '' }), { busy, save } = useSave();
  return <><h2>Хабарландыру</h2><p className="sub">Барлық мұғалімге сайттың жоғарғы жағында бір жолақ болып шығады.</p>{data?.notice && <Note><b>{data.notice.title}</b> {data.notice.text} <small>{date(data.notice.until)} күніне дейін.</small> <button className="btn plain" disabled={busy} onClick={async () => { await save('notice', {}, 'Хабарландыру алынды'); reload() }}>Алып тастау</button></Note>}
    <form className="form" onSubmit={async e => { e.preventDefault(); if (await save('notice', f, 'Хабарландыру шықты')) { setF({ title: '', text: '', until: '' }); reload() } }}><Field label="Тақырыбы"><input required maxLength={80} value={f.title} placeholder="Мысалы: Наурыз құтты болсын!" onChange={e => setF({ ...f, title: e.target.value })} /></Field><Field label="Қай күнге дейін"><input required type="date" value={f.until} onChange={e => setF({ ...f, until: e.target.value })} /></Field><div className="full"><Field label="Мәтіні"><textarea rows={2} maxLength={500} value={f.text} onChange={e => setF({ ...f, text: e.target.value })} /></Field></div><div className="row full"><button className="btn" disabled={busy}>Жариялау</button></div></form></>;
}
export function Prices() {
  const { data, error, reload } = useLoad<Settings>('desk/settings');
  return <>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : <PriceForm key={`${data.prices.month}-${data.prices.year}-${data.free}`} s={data} done={reload} />}<Promos /></>;
}
function PriceForm({ s, done }: { s: Settings; done: () => void }) {
  const [p, setP] = useState({ month: String(s.prices.month), year: String(s.prices.year) }), [until, setUntil] = useState(''), { busy, save } = useSave();
  return <><h2>Жазылым бағасы</h2><form className="form" onSubmit={async e => { e.preventDefault(); if (confirm(`Бір сынып айына ${p.month} ₸, жылына ${p.year} ₸ болады. Сақтайсыз ба?`) && await save('prices', p, 'Баға сақталды')) done() }}><Field label="1 ай, ₸ (бір сыныпқа)"><input required type="number" min={100} value={p.month} onChange={e => setP({ ...p, month: e.target.value })} /></Field><Field label="1 жыл, ₸ (бір сыныпқа)"><input required type="number" min={100} value={p.year} onChange={e => setP({ ...p, year: e.target.value })} /></Field><div className="row full"><button className="btn" disabled={busy}>Сақтау</button><span>Төлеп қойған адамдарға әсер етпейді.</span></div></form>
    <h2>Тегін кезең</h2><p className="sub">Таңдаған күнге дейін ақылы бөлімдердің бәрі барлық тіркелген мұғалімге ашылады. Мерзімі бітсе, өзі жабылады.</p>{s.free > 0 ? <Note>Қазір бәріне тегін, {date(s.free)} күніне дейін. <button className="btn plain" disabled={busy} onClick={async () => { if (confirm('Тегін кезең қазір тоқтатылсын ба?') && await save('free', {}, 'Тегін кезең тоқтады')) done() }}>Тоқтату</button></Note>
      : <form className="form" onSubmit={async e => { e.preventDefault(); if (confirm('Барлық мұғалімге ақылы бөлімдер тегін ашылады. Бастайсыз ба?') && await save('free', { until }, 'Тегін кезең басталды')) done() }}><Field label="Қай күнге дейін"><input required type="date" value={until} onChange={e => setUntil(e.target.value)} /></Field><div className="row full"><button className="btn" disabled={busy}>Бастау</button></div></form>}</>;
}
