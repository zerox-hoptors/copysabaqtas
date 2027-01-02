import { useState } from 'react';
import { Copy, Gift, Send } from 'lucide-react';
import { GRADES } from '../../shared/price.js';
import { call, useApp, useLoad } from '../api';
import { lang } from '../lang';

type Data = { code: string; came: number; paid: number; gifts: number };
/** The teacher's own link for colleagues and the free months it has brought. */
export function Invite({ used }: { used?: () => void }) {
  const { toast } = useApp(), { data, reload } = useLoad<Data>('invite'), [grade, setGrade] = useState(5), [busy, setBusy] = useState(false);
  if (!data?.code) return null;
  const url = `${location.origin}/#/register/${data.code}`, text = lang === 'ru' ? `Пользуюсь сайтом Sabaq-time для учителей, рекомендую и вам: ${url}` : `Мұғалімдерге арналған Sabaq-time сайтын қолданып жүрмін, сізге де ұсынамын: ${url}`;
  const take = async () => { setBusy(true); try { await call('POST', 'invite', { grade }); toast(`${grade}-сынып 1 айға ашылды`); used?.() } catch (e) { toast((e as Error).message, true) } setBusy(false); reload() };
  return <section className="invite"><h2><Gift size={22} />Әріптесіңді шақыр</h2><p>Әріптесіңіз сілтемеңізбен тіркеліп, алғашқы жазылымын төлесе, сізге бір сынып 1 айға тегін ашылады.</p>
    <div className="refcopy"><input readOnly value={url} aria-label="Шақыру сілтемесі" onFocus={e => e.target.select()} /><button className="btn" onClick={() => navigator.clipboard.writeText(url).then(() => toast('Сілтеме көшірілді'), () => toast('Сілтемені қолмен белгілеп көшіріңіз.', true))}><Copy size={18} />Көшіру</button><a className="btn plain" href={'https://wa.me/?text=' + encodeURIComponent(text)} target="_blank" rel="noopener noreferrer"><Send size={18} />WhatsApp</a></div>
    <p className="sub">Тіркелгені: <b>{data.came}</b>. Төлегені: <b>{data.paid}</b>.</p>
    {data.gifts > 0 && <div className="row gift"><b>Сізде {data.gifts} тегін ай бар</b><select aria-label="Қай сыныпты ашу" value={grade} onChange={e => setGrade(+e.target.value)}>{GRADES.map(g => <option key={g} value={g}>{g}-сынып</option>)}</select><button className="btn gold" disabled={busy} onClick={take}>1 айға ашу</button></div>}</section>;
}
