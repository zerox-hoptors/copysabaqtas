import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { ChevronLeft, ChevronRight, Eye, EyeOff, Gamepad2, Maximize, Smartphone, X } from 'lucide-react';
import { deckOf, gameIn } from '../slides';
import { say } from '../lang';
import { Turned, useRu } from '../lang/lesson';
import { STAGES, type Core } from '../../shared/lesson.js';
import type { Found } from '../../shared/plan.js';
import { call, go, useApp, useLoad } from '../api';
import { Player } from '../games/Player';
import { Modes } from '../games/Modes';
import { Logo, Modal, Note, Spin } from '../ui';
import { LiveButton } from './Games';
import { SlideView } from './Slide';
import { useDeck } from './deckof';

const clock = (s: number) => `${s < 0 ? '+' : ''}${Math.floor(Math.abs(s) / 60)}:${String(Math.abs(s) % 60).padStart(2, '0')}`;
export function Teach({ id }: { id: string }) {
  const { data, error } = useLoad<{ lesson: Found; content: Core | null; locked?: boolean }>('lesson?id=' + id), deck = useDeck(id, data?.content || null, Boolean(data && !data.lesson.kind)), r = useRu(id, 'deck', Boolean(deck));
  if (error) return <div className="teach wait"><Note bad>{error}</Note><a className="btn" href="#/lessons">Сабақтарға қайту</a></div>;
  if (!data) return <div className="teach wait"><Spin /></div>;
  if (data.lesson.kind) { go('lesson/' + id); return null }
  if (!deck) return <div className="teach wait"><Spin /></div>;
  if (r.wait || r.busy) return <div className="teach wait"><Turned r={r} /></div>;
  return <Show lesson={data.lesson} core={deck.core} full={deck.full} />;
}
function Show({ lesson, core, full: games }: { lesson: Found; core: Core; full: boolean }) {
  const { user, toast } = useApp(), slides = useMemo(() => deckOf(core, lesson), [core, lesson]), key = 'board:' + lesson.id;
  const [at, setAt] = useState(() => Math.min(slides.length - 1, Number(sessionStorage.getItem(key)) || 0)), [open, setOpen] = useState(false), [left, setLeft] = useState(0), [play, setPlay] = useState(''), [menu, setMenu] = useState(false), [pult, setPult] = useState<{ token: string; url: string; src: string } | null>(null), [qr, setQr] = useState(false), [phone, setPhone] = useState(false);
  const box = useRef<HTMLDivElement>(null), s = slides[at], began = useRef<Record<number, number>>({}), hidden = Boolean(s.answer || s.q), now = useRef({ at, open }); now.current = { at, open };
  /** `own` is false when the phone has already told the server. */
  const move = useCallback((to: number, show = false, own = true) => { const n = Math.max(0, Math.min(slides.length - 1, to)); setAt(n); setOpen(show); if (own && pult) tell(pult.token, n, show, true) }, [slides, pult]);
  const tell = (token: string, n: number, show: boolean, moved: boolean) => { const x = slides[n]; call('PATCH', 'board', { token, step: n, open: show, moved, title: x.title, next: slides[n + 1]?.title || say('Соңғы слайд'), stage: say(STAGES[x.stage][0]), note: x.q ? `${x.q.q}\n${say('Дұрыс жауап')}: ${'ABCD'[x.q.answer]}) ${x.q.options[x.q.answer]}\n${x.q.why}` : [x.text, x.ex && say('Мысал') + ': ' + x.ex, x.answer && say('Жауабы') + ': ' + x.answer].filter(Boolean).join('\n') }).catch(() => {}) };
  useEffect(() => sessionStorage.setItem(key, String(at)), [at]);
  useEffect(() => { began.current[s.stage] ??= Date.now(); const f = () => setLeft(STAGES[s.stage][1] * 60 - Math.floor((Date.now() - began.current[s.stage]) / 1000)); f(); const t = setInterval(f, 1000); return () => clearInterval(t) }, [s.stage]);
  useEffect(() => { if (play || menu || qr) return; const f = (e: KeyboardEvent) => { if (/INPUT|SELECT|TEXTAREA/.test((e.target as HTMLElement).tagName) || document.querySelector('dialog[open]')) return; if (['ArrowRight', 'PageDown'].includes(e.key)) move(at + 1); else if (['ArrowLeft', 'PageUp'].includes(e.key)) move(at - 1); else if (e.key === ' ' && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); if (hidden && !open) move(at, true); else move(at + 1) } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) }, [at, open, hidden, play, menu, qr, move]);
  // The board asks where the phone has turned to. It rests while the page is hidden.
  useEffect(() => { if (!pult) return; let on = true, t = 0;
    const ask = async () => { if (!document.hidden) try { const b = await call<{ step: number; open: number; phone: boolean }>('GET', 'board?t=' + pult.token, undefined, 8000); if (!on) return; setPhone(b.phone); if (b.phone) setQr(false); if (b.step !== now.current.at || Boolean(b.open) !== now.current.open) { move(b.step, Boolean(b.open), false); tell(pult.token, b.step, Boolean(b.open), false) } } catch { /* the next question may pass */ } if (on) t = window.setTimeout(ask, 1100) };
    ask(); return () => { on = false; clearTimeout(t) } }, [pult]);
  const connect = async () => { if (pult) return setQr(true); try { const { token } = await call<{ token: string }>('POST', 'board', { step: at, total: slides.length }), url = `${location.origin}/#/pult/${token}`; tell(token, at, open, false); setPult({ token, url, src: await QRCode.toDataURL(url, { width: 520, margin: 2, color: { dark: '#17233b' } }) }); setQr(true) } catch (e) { toast((e as Error).message, true) } };
  const full = () => { if (document.fullscreenElement) document.exitFullscreen(); else document.documentElement.requestFullscreen?.().catch(() => toast('Бұл құрылғыда толық экран ашылмайды.', true)) };
  useEffect(() => () => { if (document.fullscreenElement) document.exitFullscreen().catch(() => {}) }, []);
  const set = gameIn(core, lesson);
  if (play) return <Player set={set} mode={play} exit={() => setPlay('')} />;
  return <div className="teach" ref={box}><div className="tstage"><SlideView key={at} slide={s} subject={lesson.subject} open={open} /></div>
    <div className="tbar"><button className="btn tnav" disabled={!at} onClick={() => move(at - 1)} aria-label="Алдыңғы слайд"><ChevronLeft size={24} /></button>
      <ol className="tsteps">{STAGES.map(([name], i) => { const mine = slides.map((x, k) => [x, k] as const).filter(x => x[0].stage === i); if (!mine.length) return null; const first = mine[0][1], part = at < first ? 0 : at > mine[mine.length - 1][1] ? 1 : (at - first + 1) / mine.length; return <li key={name} style={{ flexGrow: mine.length }}><button aria-current={s.stage === i ? 'step' : undefined} onClick={() => move(first)}><i><u style={{ width: part * 100 + '%' }} /></i><span>{name}</span></button></li> })}</ol>
      <time className={left < 0 ? 'late' : ''} title="Осы кезеңнің уақыты">{clock(left)}</time><span className="tcount">{at + 1} / {slides.length}</span>
      {hidden && <button className="btn gold" onClick={() => move(at, !open)}>{open ? <EyeOff size={19} /> : <Eye size={19} />}{open ? 'Жасыру' : 'Жауабы'}</button>}
      <div className="ttools">{user && games && s.kind === 'quiz' && <LiveButton set={() => set} className="btn glass" text="Телефоннан жауап" />}{games && <button className="icon" title="Ойын" aria-label="Ойын" onClick={() => setMenu(true)}><Gamepad2 size={21} /></button>}{user && <button className={'icon' + (phone ? ' on' : '')} title="Телефонды пульт қылу" aria-label="Телефонды пульт қылу" onClick={connect}><Smartphone size={21} /></button>}<button className="icon" title="Толық экран" aria-label="Толық экран" onClick={full}><Maximize size={20} /></button><button className="icon" title="Сабақтан шығу" aria-label="Сабақтан шығу" onClick={() => go('lesson/' + lesson.id)}><X size={22} /></button></div>
      <button className="btn tnav" disabled={at === slides.length - 1} onClick={() => move(at + 1)} aria-label="Келесі слайд"><ChevronRight size={24} /></button></div>
    {menu && <Modal title="Осы сабақтың сұрақтарымен ойнау" close={() => setMenu(false)}><Modes pick={m => { setMenu(false); setPlay(m) }} /></Modal>}
    {qr && pult && <Modal title="Телефонды пульт қылу" close={() => setQr(false)}><p>QR кодты телефон камерасымен сканерлеңіз. Слайдты телефоннан ауыстырасыз, жауабы телефонда көрініп тұрады. Кодты оқушыларға көрсетпеңіз.</p><img className="qr" src={pult.src} alt="Пульт сілтемесінің QR коды" /></Modal>}</div>;
}
type State = { step: number; total: number; open: number; say: { title?: string; next?: string; note?: string; stage?: string } };
/** The teacher's phone: the next slide, the answer and what comes after. */
export function Pult({ token }: { token: string }) {
  const [b, setB] = useState<State | null>(null), [error, setError] = useState(''), [busy, setBusy] = useState(false);
  useEffect(() => { let on = true, t = 0; const ask = async () => { if (!document.hidden) try { const r = await call<State>('GET', 'pult?t=' + token, undefined, 8000); if (on) { setB(r); setError('') } } catch (e) { if (on) setError((e as Error).message) } if (on) t = window.setTimeout(ask, 1500) }; ask(); return () => { on = false; clearTimeout(t) } }, [token]);
  const send = async (x: { move?: number; open?: boolean }) => { setBusy(true); try { setB(await call<State>('POST', 'pult', { t: token, ...x }, 8000)); setError('') } catch (e) { setError((e as Error).message) } setBusy(false) };
  return <div className="pult"><header><Logo />{b && <span>{b.step + 1} / {b.total}</span>}</header>{error && <Note bad>{error}</Note>}{!b ? !error && <Spin /> : <><main><small>{b.say.stage}</small><h1>{b.say.title}</h1><p>{b.say.note}</p>{b.say.next && <p className="pnext">Келесі: {b.say.next}</p>}</main>
    <footer><button className="btn glass" onClick={() => send({ open: !b.open })}>{b.open ? 'Жауапты жасыру' : 'Жауапты тақтада көрсету'}</button><div><button className="btn" disabled={busy || !b.step} onClick={() => send({ move: -1 })} aria-label="Алдыңғы слайд"><ChevronLeft size={40} /></button><button className="btn gold" disabled={busy || b.step === b.total - 1} onClick={() => send({ move: 1 })} aria-label="Келесі слайд"><ChevronRight size={48} /></button></div></footer></>}</div>;
}
