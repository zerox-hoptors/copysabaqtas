import { Copy, Send, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { call, useApp } from '../api';
import { lang, say } from '../lang';

/** The teacher's own code is asked for once; a colleague who joins by the link counts as invited. */
let asked: Promise<string> | undefined;
const mine = () => asked ||= call<{ code: string }>('GET', 'invite').then(x => x.code, () => { asked = undefined; return '' });
/** Sends one lesson to a colleague. Without an account the link asks to join, then opens the same lesson. */
export function Share({ id, topic, test }: { id: string; topic: string; test?: boolean }) {
  const { toast } = useApp(), [code, setCode] = useState('');
  useEffect(() => { let on = true; void mine().then(x => { if (on) setCode(x) }); return () => { on = false } }, []);
  const url = `${location.origin}/#/lesson/${id}${code && '/' + code}`, name = say(topic), text = lang === 'ru' ? test ? `«${name}»: готовая работа, бесплатно скачивается в Word: ${url}` : `Готовый КСП, слайды и рабочий лист урока «${name}», бесплатно: ${url}`
    : test ? `«${name}»: дайын жұмыс, Word-қа тегін жүктеледі: ${url}` : `«${name}» сабағының дайын ҚМЖ, слайды мен жұмыс парағы, тегін: ${url}`;
  return <div className="row share"><a className="btn wa" href={'https://wa.me/?text=' + encodeURIComponent(text)} target="_blank" rel="noopener noreferrer"><Send size={18} />Әріптеске жібер</a><button type="button" className="btn plain" aria-label="Сілтемені көшіру" title="Сілтемені көшіру" onClick={() => navigator.clipboard.writeText(url).then(() => toast('Сілтеме көшірілді'), () => toast(url))}><Copy size={18} /><span>Сілтемені көшіру</span></button></div>;
}

export const FROM: Record<string, string> = { tiktok: 'TikTok', whatsapp: 'WhatsApp', instagram: 'Instagram', google: 'Google', friend: 'Әріптесім айтты', other: 'Басқа' };
/** One press and it never comes back. */
export function AskSource() {
  const { toast } = useApp(), [gone, setGone] = useState(false); if (gone) return null;
  const send = (from: string) => { setGone(true); call('POST', 'source', { from }).then(() => { if (from !== 'skip') toast('Рахмет!') }, () => {}) };
  return <section className="asksrc" aria-label="Сайтты қайдан білдіңіз?"><div><b>Сайтты қайдан білдіңіз?</b><button type="button" aria-label="Жабу" onClick={() => send('skip')}><X size={20} /></button></div><div className="chips" role="group" aria-label="Сайтты қайдан білдіңіз?">{Object.entries(FROM).map(([k, n]) => <button key={k} type="button" className="chip" onClick={() => send(k)}>{n}</button>)}</div></section>;
}
