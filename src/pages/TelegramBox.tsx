import { useState } from 'react';
import { Send } from 'lucide-react';
import { call, useApp, useLoad } from '../api';

/** Word about payments straight to the administrator's phone. */
export function TelegramBox() {
  const { toast } = useApp(), { data, reload } = useLoad<{ ready: boolean; on: boolean }>('telegram'), [link, setLink] = useState(''), [busy, setBusy] = useState(false);
  const run = async (f: () => Promise<unknown>, ok = '') => { setBusy(true); try { await f(); if (ok) toast(ok) } catch (e) { toast((e as Error).message, true) } setBusy(false); reload() };
  if (!data) return null;
  return <section className="tgbox"><Send size={22} /><div><b>Төлем туралы Telegram хабар{data.on && ' қосулы'}</b>
    {!data.ready ? <ol><li>Telegram-да <b>@BotFather</b> ботын ашып, <b>/newbot</b> деп жазыңыз, боттың атын қойыңыз.</li><li>Ол берген токенді Vercel → Settings → Environment Variables бөліміне <b>TELEGRAM_BOT_TOKEN</b> деп қосып, Redeploy жасаңыз.</li><li>Осы бетке қайта кіріңіз.</li></ol>
      : data.on ? <span>Мұғалім «Төледім» басса, телефоныңызға хабар келеді. Ақша түскенін Каспиден көріп, хабардың астындағы «✅ Ақша түсті, ашу» батырмасын бассаңыз, сынып бірден ашылады.</span>
        : link ? <span>1. <a href={link} target="_blank" rel="noopener noreferrer">Ботты ашып</a>, <b>Start</b> басыңыз. 2. Осында қайтып, «Тексеру» басыңыз.</span> : <span>Мұғалім «Төледім» басса не хат жазса, телефоныңызға бірден хабар келетін болады.</span>}</div>
    {data.ready && <div className="row">{data.on ? <><button className="btn plain" disabled={busy} onClick={() => run(() => call('POST', 'telegram', { step: 'test' }), 'Сынақ хабар кетті')}>Сынап көру</button><button className="btn plain" disabled={busy} onClick={() => run(() => call('DELETE', 'telegram'), 'Telegram өшірілді')}>Өшіру</button></> : link ? <button className="btn" disabled={busy} onClick={() => run(async () => { await call('POST', 'telegram', { step: 'check' }); setLink('') }, 'Telegram қосылды')}>Тексеру</button> : <button className="btn" disabled={busy} onClick={() => run(async () => setLink((await call<{ link: string }>('POST', 'telegram', { step: 'start' })).link))}>Қосу</button>}</div>}</section>;
}
