import { useEffect, useState, type ReactNode } from 'react';
import { Check, Copy, ImagePlus, X } from 'lucide-react';
import { costOf, fits, GRADES, KASPI, less, PERIODS, promoScope, promoText, tariffOf, total, type Period, type Promo, type Tariff } from '../../shared/price.js';
import { call, date, shrink, useApp, useLoad } from '../api';
import { Field, Note, Spin } from '../ui';
import { Invite } from './Invite';

/** What one paid grade opens, said the same way everywhere. */
export const OPENS = 'Сол сыныптың бейнесабақтары, 3D зертханасы және олимпиада жинақтары ашылады. 10 не 11-сыныппен бірге ҰБТ сынағы да ашылады.';
export const tenge = (n: number) => String(n).replace(/\B(?=(\d{3})+$)/g, '\u00a0') + '\u00a0₸';
const phone = KASPI.replace(/^\+7(\d{3})(\d{3})(\d\d)(\d\d)$/, '+7 $1 $2 $3 $4');
export type Order = { id: string; code: string; grades: number[]; period: Period; amount: number; payer: string; status: 'open' | 'sent' | 'paid' | 'rejected'; note: string; created: number; sent: number; decided: number; receipt: number; promo: string; off: number; name?: string; email?: string };
export type Plan = { access: Record<string, number>; orders: Order[] };
export const about = (o: Pick<Order, 'grades' | 'period'>) => `${o.grades.length === 11 ? '1–11' : o.grades.join(', ')}-сынып, ${PERIODS[o.period]}`;

/** The price table of the site: the first list until the server has answered. */
let tariff = tariffOf();
export const setTariff = (t?: Tariff) => { if (t) tariff = t };
/** One grade, or what any grade costs: the old price is crossed out while a lower one holds. */
export function Cost({ p, g }: { p: Period; g?: number }) {
  const all = (g ? [g] : GRADES).map(x => costOf(tariff[p][x])), a = all[0], low = Math.min(...all.map(x => x.sum)), high = Math.max(...all.map(x => x.sum));
  return all.some(x => x.sum !== a.sum || x.full !== a.full) ? <>{low === high ? tenge(low) : `${String(low)}–${tenge(high)}`}</> : <>{a.percent > 0 && <><s className="was" aria-label={`бұрынғы баға ${tenge(a.full)}`}>{tenge(a.full)}</s> </>}{tenge(a.sum)}</>;
}
/** How big the discount is and how long it holds. */
function Off({ p }: { p: Period }) {
  const on = GRADES.map(g => costOf(tariff[p][g])).filter(x => x.percent); if (!on.length) return null;
  const same = on.length === GRADES.length && on.every(x => x.percent === on[0].percent), until = on.every(x => x.until === on[0].until) ? on[0].until : 0;
  return <em className="offnow">{same ? `−${on[0].percent} %` : 'Жеңілдік бар'}{until > 0 && `, ${new Date(until + 5 * 3_600_000).toISOString().slice(5, 10).split('-').reverse().join('.')} дейін`}</em>;
}
/** Choose grades and the term; the sum is counted on the spot. */
export function Picker({ first, action, promo, extra }: { first?: number[]; promo?: Promo | null; extra?: ReactNode; action: (grades: number[], period: Period, sum: number) => ReactNode }) {
  const [grades, setGrades] = useState<number[]>(first || []), [period, setPeriod] = useState<Period>('year'), { full, sum: due } = total(grades, period, tariff), suits = !promo || fits(promo, grades, period), sum = promo && suits ? less(due, promo.percent) : due, all = grades.length === GRADES.length, own = GRADES.map(g => costOf(tariff[period][g]).sum), vary = own.some(x => x !== own[0]), pack = total(GRADES, period, tariff).sum, saves = pack < own.reduce((a, b) => a + b, 0);
  return <div className="picker"><div className="terms2" role="radiogroup" aria-label="Мерзімі">{(['month', 'year'] as Period[]).map(p => <button key={p} type="button" role="radio" aria-checked={period === p} onClick={() => setPeriod(p)}><span>{PERIODS[p]}</span><b><Cost p={p} /></b><small>бір сыныпқа</small><Off p={p} /></button>)}</div>
    <fieldset><legend>Қай сыныптар керек?</legend><div className="gradepick">{GRADES.map(g => <button key={g} type="button" aria-pressed={grades.includes(g)} aria-label={`${g}-сынып`} onClick={() => setGrades(x => x.includes(g) ? x.filter(y => y !== g) : [...x, g].sort((a, b) => a - b))}>{g}{vary && <small>{own[g - 1]} ₸</small>}</button>)}<button type="button" className="allg" aria-pressed={all} onClick={() => setGrades(all ? [] : [...GRADES])}>Бәрі</button></div>{saves && <p className="packnote">Барлық сынып бірге алынса, {tenge(pack)}.</p>}</fieldset>
    {extra}{promo && grades.length > 0 && !suits && <p className="promobad" role="alert">Бұл код тек мынаған жарайды: {promoScope(promo)}.</p>}
    <div className="sum"><p aria-live="polite">{grades.length ? <><b>{sum < full && <s>{tenge(full)}</s>}{tenge(sum)}</b><span>{grades.length} сынып, {PERIODS[period]}</span></> : <span>Сыныпты таңдаңыз, сомасы осында шығады.</span>}</p>{action(suits ? grades : [], period, sum)}</div></div>;
}
/** The place for a promo code: typed, checked by the server, shown with its terms. */
function PromoBox({ promo, set }: { promo: Promo | null; set: (p: Promo | null) => void }) {
  const [code, setCode] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const check = async () => { if (!code.trim() || busy) return; setBusy(true); setError(''); try { set((await call<{ promo: Promo }>('POST', 'promo', { code })).promo); setCode('') } catch (e) { setError((e as Error).message) } setBusy(false) };
  return promo ? <p className="promoon"><span><b>{promo.code}</b>: {promoText(promo)}</span><button type="button" className="icon" aria-label="Промокодты алып тастау" onClick={() => set(null)}><X size={18} /></button></p>
    : <><div className="promo"><Field label="Промокод (болса)"><input maxLength={20} autoComplete="off" value={code} onChange={e => setCode(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void check() } }} /></Field><button type="button" className="btn plain" disabled={busy || !code.trim()} onClick={check}>Қолдану</button></div>{error && <p className="promobad" role="alert">{error}</p>}</>;
}
const COPY = ({ value, name }: { value: string; name: string }) => { const { toast } = useApp(); return <button type="button" className="icon" aria-label={`${name}: көшіру`} onClick={() => navigator.clipboard.writeText(value).then(() => toast('Көшірілді'), () => toast('Қолмен белгілеп көшіріңіз.', true))}><Copy size={18} /></button> };
/** Kaspi transfer: what to send, where, and the word to the administrator. */
function Pay({ o, done, drop }: { o: Order; done: () => void; drop: () => void }) {
  const { user, toast } = useApp(), [payer, setPayer] = useState(user!.role === 'admin' ? '' : user!.name), [receipt, setReceipt] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState('');
  return <section className="paybox"><h2>Каспи арқылы төлеңіз</h2><p>{about(o)}{o.promo && `. Промокод ${o.promo}, −${o.off} %`}</p>
    <dl><div><dt>Соманы жіберіңіз</dt><dd>{tenge(o.amount)}<COPY value={String(o.amount)} name="Сома" /></dd></div><div><dt>Каспи нөмірі</dt><dd>{phone}<COPY value={KASPI} name="Нөмір" /></dd></div><div><dt>Хабарламаға кодты жазыңыз</dt><dd>{o.code}<COPY value={o.code} name="Код" /></dd></div></dl>
    <ol className="steps3"><li>Kaspi.kz қосымшасында «Аударымдар» бөлімін ашып, телефон нөмірі бойынша аударыңыз.</li><li>Хабарламаға {o.code} кодын жазыңыз, төлеміңіз сонымен табылады.</li><li>Ақшаны жіберген соң төмендегі форманы толтырыңыз. Әкімші ақшаның түскенін тексеріп, сыныбыңызды ашады.</li></ol>
    <form className="form one" onSubmit={async e => { e.preventDefault(); setBusy(true); setError(''); try { await call('POST', 'paid', { id: o.id, payer, receipt }); toast('Хабарыңыз әкімшіге жетті'); done() } catch (x) { setError((x as Error).message) } setBusy(false) }}>
      <Field label="Ақша кімнің атынан жіберілді?" hint="Каспиде көрінетін аты-жөні, мысалы: Айгүл С."><input required minLength={2} maxLength={100} value={payer} onChange={e => setPayer(e.target.value)} /></Field>
      <div className="row"><label className="btn plain upload"><ImagePlus size={18} />{receipt ? 'Чекті ауыстыру' : 'Чек суретін қосу (міндетті емес)'}<input type="file" accept="image/*" onChange={async e => { const f = e.target.files?.[0]; if (f) try { setReceipt(await shrink(f, 1100, .72)) } catch (x) { toast((x as Error).message, true) } }} /></label>{receipt && <img className="receipt" src={receipt} alt="Чек суреті" />}</div>
      {error && <Note bad>{error}</Note>}<div className="row"><button className="btn" disabled={busy}>{busy ? 'Жіберілуде…' : 'Төледім'}</button><button type="button" className="btn plain" disabled={busy} onClick={drop}>Басқа сынып таңдау</button></div></form></section>;
}
const STATE = { open: 'Төленбеген', sent: 'Әкімші тексеріп жатыр', paid: 'Ашылды', rejected: 'Қабылданбады' };
export function PricePage({ first }: { first?: string }) {
  const { user, toast, status } = useApp(), { data, error, reload } = useLoad<Plan>('plan'), [promo, setPromo] = useState<Promo | null>(null), [busy, setBusy] = useState(false), g = Number(first), waiting = data?.orders.some(o => o.status === 'sent'), open = data?.orders.find(o => o.status === 'open'), past = data?.orders.filter(o => o.status !== 'open') || [];
  // While the administrator is checking, the page looks again by itself.
  useEffect(() => { if (!waiting) return; const t = setInterval(() => { if (!document.hidden) reload() }, 20_000); return () => clearInterval(t) }, [waiting]);
  useEffect(() => sessionStorage.removeItem('want'), []);
  if (error) return <Note bad>{error}</Note>; if (!data) return <Spin />;
  const buy = async (grades: number[], period: Period) => { setBusy(true); try { const { order } = await call<{ order: Order }>('POST', 'plan', { grades, period, promo: promo?.code }); setPromo(null); if (order.status === 'paid') toast('Промокод қабылданды, сынып ашылды'); reload(); scrollTo(0, 0) } catch (e) { toast((e as Error).message, true) } setBusy(false) }, mine = Object.entries(data.access);
  return <><h1>Жазылым</h1><p className="sub">{OPENS} Дайын сабақтар, ҚМЖ, ҚТЖ, БЖБ, ТЖБ, ойындар мен ЖИ көмекші жазылымсыз, тегін.</p>
    {user!.role === 'admin' && <Note>Сіз әкімшісіз, сізге барлық сынып ашық.</Note>}
    {status.free ? <Note>{date(status.free)} күніне дейін барлық сынып тегін ашық. Қазір төлеудің қажеті жоқ.</Note> : null}
    {mine.length > 0 && <ul className="mygrades" aria-label="Ашық сыныптар">{mine.map(([k, until]) => <li key={k}><a href={'#/lessons/' + k}><b>{k}-сынып</b><span>{date(until)} дейін</span></a></li>)}</ul>}
    {waiting && <Note>Төлеміңізді әкімші тексеріп жатыр. Ақша түскені расталған соң сынып осы бетте өзі ашылады.</Note>}
    {open ? <Pay key={open.id} o={open} done={reload} drop={async () => { try { await call('DELETE', 'plan', { id: open.id }) } catch { /* already gone */ } reload() }} />
      : <Picker first={g >= 1 && g <= 11 ? [g] : []} promo={promo} extra={<PromoBox promo={promo} set={setPromo} />} action={(grades, period) => <button className="btn gold" disabled={!grades.length || busy} onClick={() => buy(grades, period)}>{promo?.percent === 100 ? 'Тегін ашу' : 'Каспимен төлеу'}</button>} />}
    {past.length > 0 && <><h2>Төлемдерім</h2><ul className="cards">{past.map(o => <li key={o.id}><div><b>{about(o)}</b><span>{o.amount ? `${tenge(o.amount)}, код ${o.code}` : 'Тегін'}{o.promo && `, промокод ${o.promo}`}</span><small>{date(o.sent || o.created)}</small>{o.note && <p>{o.note}</p>}</div><b className={'ostate ' + o.status}>{o.status === 'paid' && <Check size={17} />}{STATE[o.status]}</b></li>)}</ul></>}<Invite used={reload} /></>;
}
