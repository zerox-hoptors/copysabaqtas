import { useState } from 'react';
import { Mail } from 'lucide-react';
import { call, useApp } from '../api';

/** Turns on letters with a code for those who forgot their password. */
export function MailBox() {
  const { status, toast } = useApp(), [busy, setBusy] = useState(false);
  const test = async () => { setBusy(true); try { await call('POST', 'mail', {}); toast('Сынақ хат кетті. Сайттың Gmail-ын қараңыз') } catch (e) { toast((e as Error).message, true) } setBusy(false) };
  return <section className="tgbox"><Mail size={22} /><div><b>Құпиясөз кодын Gmail-ға жіберу{status.mail && ' қосулы'}</b>
    {status.mail ? <span>Мұғалім құпиясөзін ұмытса, поштасына 6 таңбалы код барады, жаңасын өзі қояды.</span>
      : <ol><li>Сайтқа арналған Gmail-да <a href="https://myaccount.google.com/security" target="_blank" rel="noopener noreferrer">екі қадамды растауды</a> қосыңыз.</li><li><a href="https://myaccount.google.com/apppasswords" target="_blank" rel="noopener noreferrer">Қолданба құпиясөзі</a> бетінде «Sabaq-time» деп жазып, 16 әріптік кілт алыңыз.</li><li>Vercel → Settings → Environment Variables бөліміне <b>GMAIL_USER</b> (Gmail адресі) мен <b>GMAIL_APP_PASSWORD</b> (сол кілт) қосып, Redeploy жасаңыз.</li></ol>}</div>
    {status.mail && <div className="row"><button className="btn plain" disabled={busy} onClick={test}>Сынап көру</button></div>}</section>;
}
