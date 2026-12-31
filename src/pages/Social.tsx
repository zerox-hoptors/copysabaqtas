import { useEffect, useState } from 'react';
import { call, go, next, useApp, useLoad } from '../api';
import { legal } from '../lang';
import { Field, Note } from '../ui';

const KEY = 'tg-sign';
/** Google refuses browsers that live inside another app, and there the way back would be lost anyway. */
const inApp = () => 'Capacitor' in window || /; wv\)|Instagram|FBA[NV]|TikTok|musical_ly/i.test(navigator.userAgent);
/** What the server says in the address after a visit to Google. */
const SAID: Record<string, string> = {
  'google-no': 'Google арқылы кіру тоқтатылды.', 'google-old': 'Уақыт өтіп кетті. Батырманы қайта басыңыз.', 'google-fail': 'Google жауап бермеді. Қайталап көріңіз.', 'google-off': 'Google арқылы кіру әлі қосылмаған.',
  'google-busy': 'Тым көп әрекет жасалды. Бір сағаттан кейін қайталаңыз.', 'google-admin': 'Әкімші сайтқа тек құпиясөзбен кіреді.', 'google-block': 'Аккаунтыңыз бұғатталған. Сұрақ болса, әкімшіге хабарласыңыз.',
  'google-mail': 'Google бұл поштаны растамаған. Email-мен тіркеліңіз.', 'google-exists': 'Бұл email тіркелген. Құпиясөзбен кіріп, Google-ды «Профиль» бетінде қосыңыз.', 'google-taken': 'Бұл Telegram не Google басқа аккаунтқа қосылған.',
};
const G = () => <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.6z" /><path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 10.5 19.4l-8-6.2a24 24 0 0 0 0 21.6z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" /></svg>;
const T = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#229ED9" /><path fill="#fff" d="M5.4 11.7l11.6-4.5c.5-.2 1 .1.8.9l-2 9.3c-.1.6-.500.8-1 .500l-3-2.2-1.5 1.4c-.2.2-.3.3-.6.3l.2-3.1 5.6-5c.2-.2 0-.3-.3-.1l-6.9 4.3-3-.9c-.6-.2-.6-.6.1-.9z" /></svg>;
type Way = { id: string; link: string; at: number };
const saved = (): Way | null => { try { const x = JSON.parse(sessionStorage.getItem(KEY) || 'null'); return x && Date.now() - x.at < 840_000 ? x : null } catch { return null } };

/** The two buttons and, for Telegram, the code from the bot. With `link` they are joined to the account that is open. */
export function Social({ link, only, note, done }: { link?: boolean; only?: string[]; note?: string; done?: () => void }) {
  const { status, reload, toast } = useApp(), [way, setWay] = useState<Way | null>(saved), [code, setCode] = useState(''), [name, setName] = useState<string | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const google = status.google && !inApp() && (!only || only.includes('google')), telegram = status.telegram && (!only || only.includes('telegram')), invite = sessionStorage.getItem('invite') || undefined;
  const keep = (w: Way | null) => { if (w) sessionStorage.setItem(KEY, JSON.stringify(w)); else sessionStorage.removeItem(KEY); setWay(w); setCode(''); setName(null); setError('') };
  const run = async (f: () => Promise<void>) => { setBusy(true); setError(''); try { await f() } catch (x) { setError((x as Error).message) } setBusy(false) };
  const start = () => run(async () => keep({ ...await call<{ id: string; link: string }>('POST', 'telegram/start', {}), at: Date.now() }));
  const send = (create?: boolean) => run(async () => {
    const r = await call<{ fresh?: boolean; name?: string }>('POST', 'telegram/code', { id: way!.id, code, link, create, invite });
    if (r.fresh) return setName(r.name || '');
    keep(null); if (link) { toast('Telegram қосылды'); return done?.() }
    if (create) sessionStorage.removeItem('invite'); await reload(); go(next());
  });
  const said = note && SAID[note];
  if (!google && !telegram) return said ? <Note bad>{said}</Note> : null;
  if (way && telegram) return <div className="social tgcode">
    {name !== null ? <><p role="status">Бұл Telegram-мен бұрын кірмегенсіз. Жаңа аккаунт ашылсын ба?</p><p className="agree">Аккаунтыңыз бар болса, email-мен кіріп, Telegram-ды «Профиль» бетінде қосыңыз. Сонда ашық сыныптарыңыз сақталады.</p>
      {error && <Note bad>{error}</Note>}<button type="button" className="btn" disabled={busy} onClick={() => void send(true)}>Жаңа аккаунт ашу</button><button type="button" className="btn plain" disabled={busy} onClick={() => { keep(null); go('login') }}>Аккаунтым бар</button></>
      : <><p>Ботты ашып, <b>Start</b> басыңыз. Ол 6 таңбалы код жібереді, соны осында теріңіз.</p><a className="btn tg" href={way.link} target="_blank" rel="noopener noreferrer"><T />Ботты ашу</a>
        <Field label="Боттан келген код"><input className="code6" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (code.length === 6 && !busy) void send() } }} /></Field>
        {error && <Note bad>{error}</Note>}<button type="button" className="btn" disabled={busy || code.length !== 6} onClick={() => void send()}>{busy ? 'Тексерілуде…' : link ? 'Қосу' : 'Кіру'}</button>
        <div className="row"><button type="button" className="btn plain" disabled={busy} onClick={() => void start()}>Жаңа код сұрау</button><button type="button" className="btn plain" onClick={() => keep(null)}>Артқа</button></div></>}</div>;
  return <div className="social">{said && <Note bad>{said}</Note>}{error && <Note bad>{error}</Note>}
    {google && <a className="btn plain goog" href={'/api/google/start' + (link ? '?link=1' : invite ? '?invite=' + encodeURIComponent(invite) : '')}><G />{link ? 'Google-ды қосу' : 'Google арқылы кіру'}</a>}
    {telegram && <button type="button" className="btn plain" disabled={busy} onClick={() => void start()}><T />{busy ? 'Күте тұрыңыз…' : link ? 'Telegram-ды қосу' : 'Telegram арқылы кіру'}</button>}
    {!link && <><p className="agree">Кірсеңіз, <a href={legal('terms')} target="_blank" rel="noopener">пайдалану шарты</a> мен <a href={legal('privacy')} target="_blank" rel="noopener">құпиялылық саясатына</a> келісесіз.</p><p className="or"><span>немесе</span></p></>}</div>;
}
const NAMES: Record<string, string> = { google: 'Google', telegram: 'Telegram' };
type Ways = { list: string[]; password: boolean };
/** The part of the profile where a teacher joins Google or Telegram to the account they already have. */
export function Ways({ note, seen }: { note?: string; seen: (w: Ways) => void }) {
  const { toast, status, user } = useApp(), { data, reload } = useLoad<Ways>('logins'), [busy, setBusy] = useState(false);
  useEffect(() => { if (data) seen(data) }, [data]);
  if (!data || user!.role === 'admin' || (!status.google && !status.telegram && !data.list.length)) return null;
  const drop = async (provider: string) => { if (!confirm(`${NAMES[provider]} арқылы кіру өшірілсін бе?`)) return; setBusy(true); try { await call('DELETE', 'logins', { provider }); toast('Өшірілді') } catch (e) { toast((e as Error).message, true) } setBusy(false); reload() };
  const left = ['google', 'telegram'].filter(p => !data.list.includes(p));
  return <section className="signways"><h2>Кіру тәсілдері</h2><p className="sub">Google не Telegram қоссаңыз, келесіде құпиясөзсіз кіресіз.</p>
    {note === 'google-ok' && data.list.includes('google') && <Note>Google қосылды.</Note>}
    {data.list.map(p => <div className="row" key={p}><span className="has">{p === 'google' ? <G /> : <T />}<b>{NAMES[p]}</b> қосулы</span><button type="button" className="btn plain" disabled={busy} onClick={() => void drop(p)}>Ажырату</button></div>)}
    {left.length > 0 && <Social link only={left} note={note} done={reload} />}</section>;
}
