import { useState, type FormEvent } from 'react';
import { Copy, Shuffle, Trash2 } from 'lucide-react';
import { PERIODS, promoText, type Promo } from '../../shared/price.js';
import { call, date, useApp, useLoad } from '../api';
import { Field, Note, Spin } from '../ui';

type Row = Promo & { until: number; uses: number; created: number; used: number };
// Without letters and digits that look alike.
const random = () => Array.from(crypto.getRandomValues(new Uint8Array(8)), x => 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'[x % 31]).join('');
const EMPTY = { code: '', percent: '20', uses: '', until: '', period: '', grades: '' };

/** The administrator makes promo codes here and sees how many teachers used them. */
export function Promos() {
  const { toast } = useApp(), { data, error, reload } = useLoad<{ promos: Row[] }>('promos'), [f, setF] = useState(EMPTY), [busy, setBusy] = useState(false), [bad, setBad] = useState(''), put = (x: Partial<typeof f>) => setF(o => ({ ...o, ...x })), free = Number(f.percent) === 100;
  const copy = (code: string) => navigator.clipboard.writeText(code).then(() => toast('Көшірілді'), () => toast('Қолмен белгілеп көшіріңіз.', true));
  const make = async (e: FormEvent) => { e.preventDefault(); setBusy(true); setBad(''); try { await call('POST', 'promos', f); toast('Промокод дайын'); setF(EMPTY); reload() } catch (x) { setBad((x as Error).message) } setBusy(false) };
  const drop = async (code: string) => { if (!confirm(`${code} промокоды өшірілсін бе? Бұрын ашылған сыныптар ашық қалады.`)) return; try { await call('DELETE', 'promos', { code }); toast('Промокод өшірілді') } catch (x) { toast((x as Error).message, true) } reload() };
  const over = (p: Row) => p.until && p.until < Date.now() ? 'Мерзімі өтті' : p.uses && p.used >= p.uses ? 'Таусылды' : '';
  return <><h2>Жаңа промокод</h2><form className="form" onSubmit={make}>
    <Field label="Код" hint="3–20 таңба: әріп, сан, сызықша."><span className="codein"><input required minLength={3} maxLength={20} autoComplete="off" value={f.code} placeholder="Мысалы: USTAZ20" onChange={e => put({ code: e.target.value.toUpperCase() })} /><button type="button" className="icon" aria-label="Код ойлап табу" title="Код ойлап табу" onClick={() => put({ code: random() })}><Shuffle size={18} /></button></span></Field>
    <Field label="Жеңілдік, %" hint="100 десеңіз, сынып төлемсіз бірден ашылады."><input required type="number" min={1} max={100} value={f.percent} onChange={e => put({ percent: e.target.value })} /></Field>
    <Field label="Неше адамға" hint="Бос болса, шексіз. Бір адам бір рет қолданады."><input type="number" min={1} max={100000} value={f.uses} onChange={e => put({ uses: e.target.value })} /></Field>
    <Field label="Соңғы күні" hint="Бос болса, мерзімсіз."><input type="date" value={f.until} onChange={e => put({ until: e.target.value })} /></Field>
    <Field label="Қай жазылымға"><select value={f.period} onChange={e => put({ period: e.target.value })}><option value="">Айлық та, жылдық та</option><option value="month">Тек {PERIODS.month}</option><option value="year">Тек {PERIODS.year}</option></select></Field>
    <Field label="Ең көп сынып саны" hint="Бос болса, 11 сыныпқа дейін."><input type="number" min={1} max={11} value={f.grades} onChange={e => put({ grades: e.target.value })} /></Field>
    {free && !(f.uses && f.grades) && <div className="full"><Note>Бұл код тегін ашады. Адам саны мен сынып санын шектеп қойған дұрыс.</Note></div>}{bad && <div className="full"><Note bad>{bad}</Note></div>}
    <div className="row full"><button className="btn" disabled={busy}>Промокод жасау</button></div></form>
    <h2>Промокодтар</h2>{error ? <Note bad>{error}</Note> : !data ? <Spin /> : data.promos.length ? <ul className="cards promos">{data.promos.map(p => <li key={p.code}><div><b>{p.code}</b><span>{promoText(p)}</span><small>{p.used}{p.uses ? ` / ${p.uses}` : ''} адам қолданды. {p.until ? `${date(p.until)} дейін` : 'Мерзімсіз'}{over(p) && `. ${over(p)}`}</small></div><div className="row"><button className="icon" aria-label={`${p.code}: көшіру`} onClick={() => copy(p.code)}><Copy size={18} /></button><button className="icon" aria-label={`${p.code}: өшіру`} onClick={() => drop(p.code)}><Trash2 size={18} /></button></div></li>)}</ul> : <p className="empty">Промокод әлі жоқ.</p>}</>;
}
