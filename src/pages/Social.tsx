import { useEffect, useState } from 'react';
import { call, go, next, useApp, useLoad } from '../api';
import { legal } from '../lang';
import { Field, Note } from '../ui';

const KEY = 'tg-sign', APP = 'kz.sabaqtime.app';
/** The site opened as the Android app. */
export const native = 'Capacitor' in window;
/** Google refuses browsers that live inside another app, and there the way back would be lost anyway. */
const inApp = () => !native && /; wv\)|Instagram|FBA[NV]|TikTok|musical_ly/i.test(navigator.userAgent);
/** What the server says in the address after a visit to Google. */
const SAID: Record<string, string> = {
  'google-no': 'Google арқылы кіру тоқтатылды.', 'google-old': 'Уақыт өтіп кетті. Батырманы қайта басыңыз.', 'google-fail': 'Google жауап бермеді. Қайталап көріңіз.', 'google-off': 'Google арқылы кіру әлі қосылмаған.',
  'google-busy': 'Тым көп әрекет жасалды. Бір сағаттан кейін қайталаңыз.', 'google-admin': 'Әкімші сайтқа тек құпиясөзбен кіреді.', 'google-block': 'Аккаунтыңыз бұғатталған. Сұрақ болса, әкімшіге хабарласыңыз.',
  'google-mail': 'Google бұл поштаны растамаған. Email-мен тіркеліңіз.', 'google-exists': 'Бұл email тіркелген. Құпиясөзбен кіріп, Google-ды «Профиль» бетінде қосыңыз.', 'google-taken': 'Бұл Telegram не Google басқа аккаунтқа қосылған.',
};
const G = () => <svg viewBox="0 0 48 48" width="22" height="22" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.5 0 24 0 14.6 0 6.5 5.4 2.6 13.2l8 6.2C12.4 13.7 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.6c0-1.6-.1-3.1-.4-4.6H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.6z" /><path fill="#FBBC05" d="M10.5 28.6A14.5 14.5 0 0 1 10.5 19.4l-8-6.2a24 24 0 0 0 0 21.6z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.2 1.5-4.9 2.3-8.2 2.3-6.3 0-11.6-4.2-13.5-9.9l-8 6.2C6.5 42.6 14.6 48 24 48z" /></svg>;
const T = () => <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="12" fill="#229ED9" /><path fill="#fff" d="M5.4 11.7l11.6-4.5c.5-.2 1 .1.8.9l-2 9.3c-.1.6-.500.8-1 .500l-3-2.2-1.5 1.4c-.2.2-.3.3-.6.3l.2-3.1 5.6-5c.2-.2 0-.3-.3-.1l-6.9 4.3-3-.9c-.6-.2-.6-.6.1-.9z" /></svg>;
/** Android may close the app while the person is in the browser, so there the trip is kept longer than a tab. */
const STORE = native ? localStorage : sessionStorage;
type Way = { id: string; link: string; at: number; google?: boolean; own?: boolean };
const saved = (): Way | null => { try { const x = JSON.parse(STORE.getItem(KEY) || 'null'); return x && Date.now() - x.at < 840_000 ? x : null } catch { return null } };

/** The two buttons and, for Telegram, the code from the bot. With `link` they are joined to the account that is open. */
export function Social({ link, only, note, done }: { link?: boolean; only?: string[]; note?: string; done?: () => void }) {
  const { status, reload, toast } = useApp(), [way, setWay] = useState<Way | null>(saved), [code, setCode] = useState(''), [name, setName] = useState<string | null>(null), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const google = status.google && !inApp() && (!only || only.includes('google')), telegram = status.telegram && (!only || only.includes('telegram')), invite = sessionStorage.getItem('invite') || undefined;
  const keep = (w: Way | null) => { if (w) STORE.setItem(KEY, JSON.stringify(w)); else STORE.removeItem(KEY); setWay(w); setCode(''); setName(null); setError('') };
  const run = async (f: () => Promise<void>) => { setBusy(true); setError(''); try { await f() } catch (x) { setError((x as Error).message) } setBusy(false) };
  const start = (g = false) => run(async () => keep({ ...await call<{ id: string; link: string }>('POST', g ? 'google/ask' : 'telegram/start', g ? { link, invite } : {}), at: Date.now(), google: g, own: link }));
  const send = (create?: boolean) => run(async () => {
    const r = await call<{ fresh?: boolean; name?: string }>('POST', 'telegram/code', { id: way!.id, code, link, create, invite });
    if (r.fresh) return setName(r.name || '');
    const by = way!.google ? 'Google' : 'Telegram'; keep(null); if (link) { toast(by + ' қосылды'); return done?.() }
    if (create) sessionStorage.removeItem('invite'); await reload(); go(next());
  });
  const said = note && SAID[note];
  if (!google && !telegram) return said ? <Note bad>{said}</Note> : null;
  if (way && (way.google ? google : telegram)) return <div className="social tgcode">
    {name !== null ? <><p role="status">Бұл Telegram-мен бұрын кірмегенсіз. Жаңа аккаунт ашылсын ба?</p><p className="agree">Аккаунтыңыз бар болса, email-мен кіріп, Telegram-ды «Профиль» бетінде қосыңыз. Сонда ашық сыныптарыңыз сақталады.</p>
      {error && <Note bad>{error}</Note>}<button type="button" className="btn" disabled={busy} onClick={() => void send(true)}>Жаңа аккаунт ашу</button><button type="button" className="btn plain" disabled={busy} onClick={() => { keep(null); go('login') }}>Аккаунтым бар</button></>
      : <>{way.google ? <><p>Google браузерде ашылады. Аккаунтыңызды таңдасаңыз, 6 таңбалы код шығады, соны осында теріңіз.</p><a className="btn plain goog" href={way.link} target="_blank" rel="noopener noreferrer"><G />Google-ды ашу</a></>
        : <><p>Ботты ашып, <b>Start</b> басыңыз. Ол 6 таңбалы код жібереді, соны осында теріңіз.</p><a className="btn tg" href={way.link} target="_blank" rel="noopener noreferrer"><T />Ботты ашу</a></>}
        <Field label={way.google ? 'Браузерде шыққан код' : 'Боттан келген код'}><input className="code6" inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); if (code.length === 6 && !busy) void send() } }} /></Field>
        {error && <Note bad>{error}</Note>}<button type="button" className="btn" disabled={busy || code.length !== 6} onClick={() => void send()}>{busy ? 'Тексерілуде…' : link ? 'Қосу' : 'Кіру'}</button>
        <div className="row"><button type="button" className="btn plain" disabled={busy} onClick={() => void start(way.google)}>Жаңа код сұрау</button><button type="button" className="btn plain" onClick={() => keep(null)}>Артқа</button></div></>}</div>;
  return <div className="social">{said && <Note bad>{said}</Note>}{error && <Note bad>{error}</Note>}
    {google && native ? <button type="button" className="btn plain goog" disabled={busy} onClick={() => void start(true)}><G />{link ? 'Google-ды қосу' : 'Google арқылы кіру'}</button> : google && <a className="btn plain goog" href={'/api/google/start' + (link ? '?link=1' : invite ? '?invite=' + encodeURIComponent(invite) : '')}><G />{link ? 'Google-ды қосу' : 'Google арқылы кіру'}</a>}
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

/** Shown in the phone's browser after Google, when the trip began in the app. */
export function CodePage({ code = '' }: { code?: string }) {
  // The app itself knows whether it asked for these digits; in any other app they open nothing.
  const good = /^\d{6}$/.test(code), back = `intent://${location.host}/#/signed/${code}#Intent;scheme=https;package=${APP};S.browser_fallback_url=${encodeURIComponent(location.href)};end`;
  useEffect(() => { if (!good || !/Android/.test(navigator.userAgent) || sessionStorage.getItem('back') === code) return; sessionStorage.setItem('back', code); const t = setTimeout(() => { location.href = back }, 600); return () => clearTimeout(t) }, []);
  return <div className="codepage"><h1>{good ? 'Қосымшаға арналған код' : 'Кіру'}</h1>{good ? <><b className="bigcode">{code}</b><p>Қосымша өзі ашылуы керек. Ашылмаса, батырманы басыңыз не осы кодты қосымшаға теріңіз.</p><p className="agree">Кодты ешкімге айтпаңыз. Сілтемені сізге басқа адам жіберсе, бұл бетті жабыңыз.</p>{/Android/.test(navigator.userAgent) && <a className="btn" href={back}>Қосымшаға қайту</a>}</> : <Note bad>{SAID[code] || SAID['google-old']}</Note>}</div>;
}
/** The app comes here from the site with a word that opens the same account. */
export function Pass({ word }: { word: string }) {
  const { user, reload, toast } = useApp(), rest = location.hash.split('/').slice(3).join('/') || 'app';
  useEffect(() => { let on = true; (async () => { if (native && !user && word) try { await call('POST', 'pass/use', { pass: word }); await reload() } catch (e) { toast((e as Error).message, true) } if (on) location.replace('#/' + rest) })(); return () => { on = false } }, []);
  return null;
}
let sent = '';
/** The browser brings the digits from Google back into the app, so nobody has to type them. */
export function Signed({ code }: { code: string }) {
  const { reload, toast } = useApp();
  useEffect(() => { (async () => {
    const way = saved(); if (sent === code) return; sent = code;
    if (!native || !way?.google) return go('login');
    try {
      await call('POST', 'telegram/code', { id: way.id, code, link: way.own }); STORE.removeItem(KEY);
      if (way.own) { toast('Google қосылды'); return go('profile') } await reload(); location.replace('#/' + next());
    } catch (e) { toast((e as Error).message, true); go(way.own ? 'profile' : 'login') }
  })() }, [code]);
  return null;
}
type Found = Navigator & { getInstalledRelatedApps?: () => Promise<unknown[]> };
const OPEN = ['join', 'q', 'h', 'pult', 'code', 'pass', 'signed', 'board'];
/** On a phone that has the app the site moves into it, with the same page and the same account. Without the app nothing is shown. */
export function ToApp() {
  const { user } = useApp(), [show, setShow] = useState(false);
  const move = async () => {
    const page = location.hash.replace(/^#\//, ''); let to = '#/' + page;
    if (user && user.role !== 'admin') try { to = `#/pass/${(await call<{ pass: string }>('POST', 'pass', {})).pass}/${page || 'app'}` } catch { /* it opens without the account */ }
    location.href = `intent://${location.host}/${to}#Intent;scheme=https;package=${APP};end`;
  };
  useEffect(() => { (async () => {
    if (native || !/Android/.test(navigator.userAgent) || location.pathname === '/index.html' || OPEN.includes(location.hash.split('/')[1]) || sessionStorage.getItem('stay')) return;
    if (!(await (navigator as Found).getInstalledRelatedApps?.().catch(() => []))?.length) return;
    // Chrome may refuse to leave the page without a touch; then the bar stays and one press does it.
    setShow(true); if (!sessionStorage.getItem('moved')) { sessionStorage.setItem('moved', '1'); void move() }
  })() }, []);
  if (!show) return null;
  return <div className="toapp" role="region" aria-label="Қосымша"><img src="/icon.svg?v=3" alt="" width="36" height="36" /><span>Sabaq-time қосымшасы телефоныңызда бар.</span><button type="button" className="btn" onClick={() => void move()}>Қосымшада ашу</button><button type="button" className="btn plain" onClick={() => { sessionStorage.setItem('stay', '1'); setShow(false) }}>Сайтта қалу</button></div>;
}
