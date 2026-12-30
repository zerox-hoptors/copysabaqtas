import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Award, Check, Download, Flag, Loader2, Maximize, Pause, Play, Trash2, Users, Volume2, VolumeX, X } from 'lucide-react';
import type { GameSet } from '../bank';
import { call, date, go, useApp, useLoad } from '../api';
import { save } from '../export';
import { beep, sound, store } from '../games/list';
import { kui } from '../games/kui';
import { toAwards } from '../handed';
import { Field, Logo, Modal, More, Note, Spin } from '../ui';
import { ToJournal } from './Journal';

export const TEAMS = ['Бүркіт', 'Барыс', 'Тұлпар', 'Көкжал', 'Сұңқар', 'Арыстан', 'Арқар', 'Жолбарыс'], AVATARS = ['🐎', '🦅', '🐆', '🐺', '🦊', '🐫', '🐑', '🦉', '🐢', '🐬', '🦁', '🐻'], EMOTES = ['👏', '🔥', '😂', '😮', '💪', '❤️'], ABCD = 'ABCD';
type Phase = 'lobby' | 'question' | 'reveal' | 'end';
type P = { id: string; name: string; avatar: string; team: number; score: number; streak: number; right: number; gain: number; here: boolean; emote: string; emote_at: number };
type Game = { id: string; code: string; title: string; subject: string; phase: Phase; at: number; total: number; seconds: number; teams: number; created: number; players: P[]; gold: boolean; q: string; options: string[]; answered: string[]; opensIn: number; closesIn: number; limit: number; answer: number; why: string; counts: number[]; nextIn: number | null; stats: { q: string; answer: string; why: string; all: number; right: number }[] };
type Me = { phase: Phase; at: number; total: number; title: string; name: string; avatar: string; team: number; score: number; streak: number; right: number; gold: boolean; q: string; options: string[]; choice: number | null; opensIn: number; closesIn: number; limit: number; hidden: number[]; answer: number; why: string; gain: number; x2: boolean; fifty: boolean; place: number; players: number; nextIn: number | null };
/** Turns «in N ms» from the server into this device's clock, so a wrong phone clock does not matter. */
const stamp = <T extends { opensIn: number; closesIn: number; nextIn: number | null }>(d: T) => { const t = performance.now(); return { ...d, next: typeof d.nextIn === 'number' ? t + d.nextIn : 0, opens: t + (d.opensIn || 0), closes: t + (d.closesIn || 0) } };
export function useNow(on: boolean, every = 100) {
  const [now, set] = useState(() => performance.now());
  useEffect(() => { if (!on) return; set(performance.now()); const t = setInterval(() => set(performance.now()), every); return () => clearInterval(t) }, [on, every]);
  return now;
}
/** A request that hangs on weak Wi-Fi is dropped, so the next one can go through. */
export const LIMIT = 7000;
/** Keeps asking for news: `delay` says when, and coming back to the page or to the network asks at once. */
export function usePoll(load: () => Promise<void>, delay: () => number, on: boolean, keys: unknown[]) {
  const when = useRef(delay); when.current = delay;
  useEffect(() => {
    if (!on) return;
    let live = true, t: ReturnType<typeof setTimeout>, turn = 0;
    const loop = async () => { const mine = ++turn; clearTimeout(t); await load(); if (live && mine === turn) t = setTimeout(loop, when.current()) };
    void loop();
    const back = () => { if (!document.hidden) void loop() };
    document.addEventListener('visibilitychange', back); addEventListener('online', back); addEventListener('pageshow', back);
    return () => { live = false; clearTimeout(t); document.removeEventListener('visibilitychange', back); removeEventListener('online', back); removeEventListener('pageshow', back) };
  }, [load, on, ...keys]);
}
/** The screen stays lit during the game. */
export function useAwake() {
  useEffect(() => {
    let lock: WakeLockSentinel | null = null, live = true;
    const ask = () => { if (!document.hidden) navigator.wakeLock?.request('screen').then(l => { if (live) lock = l; else void l.release() }, () => {}) };
    ask(); document.addEventListener('visibilitychange', ask);
    return () => { live = false; document.removeEventListener('visibilitychange', ask); void lock?.release().catch(() => {}) };
  }, []);
}
const average = (list: P[], t: number) => { const mine = list.filter(p => p.team === t); return mine.length ? Math.round(mine.reduce((s, p) => s + p.score, 0) / mine.length) : 0 };

// ---------- Starting ----------
export function LiveStart({ set, close }: { set: GameSet; close: () => void }) {
  const { user, toast } = useApp(), [seconds, setSeconds] = useState(20), [teams, setTeams] = useState(0), [mix, setMix] = useState(true), [auto, setAuto] = useState(12), [busy, setBusy] = useState(false);
  const start = async () => {
    setBusy(true);
    try { const r = await call<{ id: string }>('POST', 'live', { title: set.title, subject: set.subject, questions: set.questions, seconds, teams, auto, shuffle: mix }); go('live/' + r.id) } catch (e) { toast((e as Error).message, true); setBusy(false) }
  };
  return <Modal title="Тірі жарыс" close={close}>{!user ? <><p>Тірі жарысты ұстаз өз аккаунтынан бастайды.</p><a className="btn" href="#/login">Кіру</a></>
    : set.questions.length < 2 ? <p>Бұл жинақта сұрақ аз. Кемінде 2 толық сұрақ қосыңыз.</p>
      : <><p>«{set.title}», {set.questions.length} сұрақ. Оқушылар QR не код арқылы телефоннан кіреді, аккаунт керек емес.</p>
        <div className="pair2"><Field label="Бір сұраққа уақыт"><select value={seconds} onChange={e => setSeconds(+e.target.value)}>{[10, 20, 30, 60].map(x => <option key={x} value={x}>{x} секунд</option>)}</select></Field><Field label="Ойнау түрі"><select value={teams} onChange={e => setTeams(+e.target.value)}><option value={0}>Әркім өзі үшін</option>{[2, 3, 4].map(x => <option key={x} value={x}>{x} топ</option>)}</select></Field><Field label="Келесі сұраққа өту"><select value={auto} onChange={e => setAuto(+e.target.value)}>{[7, 12, 20].map(x => <option key={x} value={x}>Өзі өтеді, {x} секундтан кейін</option>)}<option value={0}>Батырманы өзім басамын</option></select></Field></div>
        <label className="tick"><input type="checkbox" checked={mix} onChange={e => setMix(e.target.checked)} />Сұрақтардың ретін араластыру</label>
        <button className="btn" disabled={busy} onClick={start}>{busy ? <Loader2 className="turn" size={18} /> : <Play size={18} />}Кодты шығару</button></>}</Modal>;
}
export function LiveList() {
  const { data, reload } = useLoad<{ lives: { id: string; title: string; phase: Phase; players: number; total: number; created: number }[] }>('lives'), { toast } = useApp();
  if (!data?.lives.length) return null;
  return <><div className="head"><h2>Тірі жарыстар</h2></div><More list={data.lives} n={5}>{part => <ul className="rows">{part.map(g => <li key={g.id}><a href={'#/live/' + g.id}><b className={'tag ' + (g.phase === 'end' ? '' : 'g')}>{g.phase === 'end' ? 'Нәтиже' : 'Жүріп жатыр'}</b><span className="t">{g.title}</span><small>{g.players} оқушы, {g.total} сұрақ. {date(g.created)}</small></a><button className="icon" aria-label={'Өшіру: ' + g.title} onClick={async () => { if (confirm(`«${g.title}» жарысы мен оқушылардың нәтижесі өшірілсін бе?`)) try { await call('DELETE', 'live', { id: g.id }); reload() } catch (e) { toast((e as Error).message, true) } }}><Trash2 size={18} /></button></li>)}</ul>}</More></>;
}

// ---------- The teacher's board ----------
function Scene({ kind, data, k }: { kind: 'baige' | 'podium'; data: unknown; k: string }) {
  const ref = useRef<HTMLCanvasElement>(null), [bad, setBad] = useState(false);
  useEffect(() => {
    let stop = () => {}, on = true;
    import('../three/live').then(m => { if (on && ref.current) stop = kind === 'baige' ? m.baigeScene(ref.current, data as never) : m.podiumScene(ref.current, data as never) }).catch(e => { console.error(e); if (on) setBad(true) });
    return () => { on = false; stop() };
  }, [k]);
  return bad ? null : <canvas ref={ref} aria-hidden="true" />;
}
/** Five leaders with their places before and after the last question. */
function riders(list: P[]) {
  const top = list.slice(0, 5), old = [...top].sort((a, b) => (b.score - b.gain) - (a.score - a.gain));
  return top.map((p, i) => ({ name: p.name, from: old.indexOf(p) * 2.2, to: i * 2.2 }));
}
const Teams = ({ g }: { g: Game }) => g.teams ? <ul className="lteams">{TEAMS.slice(0, g.teams).map((t, i) => ({ t, i, s: average(g.players, i) })).sort((a, b) => b.s - a.s).map(x => <li key={x.t} className={'a' + x.i}><b>{x.t}</b><span>{x.s}</span></li>)}</ul> : null;

export function Host({ id }: { id: string }) {
  const { toast } = useApp(), [g, setG] = useState<ReturnType<typeof stamp<Game>> | null>(null), [error, setError] = useState(''), [lost, setLost] = useState(false), [busy, setBusy] = useState(false), [snd, setSnd] = useState(sound.on), [qr, setQr] = useState(''), [fly, setFly] = useState<{ k: string; e: string; n: string; x: number }[]>([]);
  const box = useRef<HTMLDivElement>(null), seen = useRef<Map<string, number> | null>(null), auto = useRef(''), order = useRef(0);
  const load = useCallback(async () => {
    const n = ++order.current;
    try { const d = await call<Game>('GET', 'live?id=' + id, undefined, LIMIT); if (n === order.current) { setG(stamp(d)); setLost(false); setError('') } } catch (e) { if (n === order.current) { setLost(true); setError((e as Error).message) } }
  }, [id]);
  const phase = g?.phase;
  useEffect(() => { document.body.classList.add('playing'); return () => document.body.classList.remove('playing') }, []);
  useAwake();
  usePoll(load, () => phase === 'reveal' ? g?.next ? Math.min(1600, Math.max(150, g.next - performance.now() + 60)) : 1600 : 1000, phase !== 'end', [phase, g?.at]);
  const url = g?.code ? `${location.origin}/#/join/${g.code}` : '';
  useEffect(() => { if (url) QRCode.toDataURL(url, { width: 640, margin: 1, color: { dark: '#17233b' } }).then(setQr) }, [url]);
  // Pupils' reactions fly over the board once each.
  useEffect(() => {
    if (!g) return;
    const first = !seen.current; seen.current ??= new Map();
    const fresh = g.players.filter(p => p.emote_at > (seen.current!.get(p.id) || 0));
    fresh.forEach(p => seen.current!.set(p.id, p.emote_at));
    if (!first && fresh.length) { setFly(f => [...f.slice(-24), ...fresh.map(p => ({ k: p.id + p.emote_at, e: p.emote, n: p.name, x: 6 + Math.random() * 84 }))]) }
  }, [g]);
  const step = useCallback(async (action: 'next' | 'reveal' | 'hold' | 'end') => {
    if (!g) return;
    setBusy(true);
    const n = ++order.current;
    try { const d = await call<Game>('POST', 'live-step', { id, action, phase: g.phase, at: g.at }, 10_000); if (n === order.current) { setG(stamp(d)); setLost(false) } } catch (e) { toast((e as Error).message, true); void load() }
    setBusy(false);
  }, [g, id, load]);
  const now = useNow(phase === 'question' || (phase === 'reveal' && Boolean(g?.next)), phase === 'question' ? 200 : 500), left = g ? g.closes - now : 0, reading = g ? g.opens - now : 0;
  // Time is up, or everyone who is still here has answered.
  useEffect(() => {
    if (!g || g.phase !== 'question') { auto.current = ''; return }
    const here = g.players.filter(p => p.here), all = reading < 0 && here.length > 0 && here.every(p => g.answered.includes(p.id)), key = g.at + ':' + Math.floor(Math.max(0, -left) / 5000);
    if ((all || left < -900) && auto.current !== key) { auto.current = key; void step('reveal') }
  }, [now, g, step]);
  const slow = phase === 'lobby', fast = phase === 'question';
  useEffect(() => slow || fast ? kui(fast) : undefined, [slow, fast]);
  useEffect(() => { if (phase === 'reveal') beep('good'); if (phase === 'end') beep('win') }, [phase, g?.at]);

  if (!g) return <div className="live"><main>{error ? <div className="lmid"><Note bad>{error}</Note><a className="btn" href="#/games">Ойындарға қайту</a></div> : <Spin />}</main></div>;
  const host = location.host, here = g.players.filter(p => p.here).length;
  const kick = async (p: P) => { if (confirm(`«${p.name}» жарыстан шығарылсын ба?`)) try { await call('POST', 'live-kick', { id, player: p.id }); load() } catch (e) { toast((e as Error).message, true) } };
  return <div className={'live p-' + g.phase + (g.gold && g.phase !== 'end' ? ' gold' : '')} ref={box}>
    <header><button className="icon" aria-label="Жарыстан шығу" onClick={() => go('games')}><ArrowLeft size={20} /></button><div><b>{g.title}</b><span>{g.phase === 'question' || g.phase === 'reveal' ? `${g.at + 1} / ${g.total} сұрақ${g.gold ? '. Алтын сұрақ, ұпай екі есе' : ''}` : g.phase === 'lobby' ? `${g.total} сұрақ, ${g.seconds} секундтан` : 'Қорытынды'}</span></div>
      {g.code && g.phase !== 'lobby' && <span className="lcode2">Код: <b>{g.code}</b></span>}<span className="lcount"><Users size={18} />{g.phase === 'end' ? g.players.length : here}</span>
      {(g.phase === 'question' || g.phase === 'reveal') && <button className="icon" aria-label="Жарысты аяқтау" title="Жарысты аяқтау" onClick={() => { if (confirm('Жарыс осы жерден аяқталсын ба?')) step('end') }}><Flag size={20} /></button>}
      <button className="icon" aria-label={snd ? 'Дыбысты өшіру' : 'Дыбысты қосу'} onClick={() => { sound.on = !snd; store.set('sound', snd ? '0' : '1'); setSnd(!snd) }}>{snd ? <Volume2 size={20} /> : <VolumeX size={20} />}</button><button className="icon" aria-label="Толық экран" onClick={() => document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.().catch(() => {})}><Maximize size={20} /></button></header>
    <main>{lost && <p className="llost" role="status">Байланыс үзілді, қайта қосылып жатыр…</p>}
      {g.phase === 'lobby' && <div className="lobby"><section>{qr ? <img src={qr} alt={'Жарысқа кіру QR коды: ' + url} /> : <Spin />}<p>Камераны QR-ға бағыттаңыз не <b>{host}</b> сайтында «Кодпен кіру» батырмасын басып, кодты теріңіз</p><strong className="lcode">{g.code.slice(0, 3)} {g.code.slice(3)}</strong></section>
        <section><div className="head"><h1>{g.players.length ? `${g.players.length} оқушы кірді` : 'Оқушыларды күтіп тұрмыз'}</h1><button className="btn gold big" disabled={busy || !g.players.length} onClick={() => step('next')}><Play size={22} />Бастау</button></div>
          <ul className={'lnames' + (g.players.length > 15 ? ' many' : '')}>{[...g.players].reverse().map(p => <li key={p.id} className={p.team >= 0 ? 'a' + p.team : ''}><button title="Жарыстан шығару" aria-label={`${p.name}: жарыстан шығару`} onClick={() => kick(p)}><i>{p.avatar}</i>{p.name}{p.team >= 0 && <small>{TEAMS[p.team]}</small>}<X size={16} /></button></li>)}</ul></section></div>}
      {g.phase === 'question' && <div className="lq"><div className="ltop"><span className="lring" style={{ '--p': reading > 0 ? 1 : Math.max(0, left / g.limit) } as CSSProperties}><b>{reading > 0 ? Math.ceil(reading / 1000) : Math.max(0, Math.ceil(left / 1000))}</b></span><h1>{g.q}</h1><span className="ldone"><b>{g.answered.length}</b>жауап берді</span></div>
        {reading > 0 ? <p className="lread">{g.gold ? '⭐ Алтын сұрақ! Ұпай екі есе. Мұқият оқыңыз' : 'Сұрақты оқып шығыңыз'}</p> : <div className="answers">{g.options.map((o, i) => <div key={i} className={'a' + i}><b>{ABCD[i]}</b>{o}</div>)}</div>}
        <div className="lwho">{g.players.map(p => <span key={p.id} title={p.name} className={g.answered.includes(p.id) ? 'on' : ''}>{p.avatar}</span>)}<button className="btn plain" disabled={busy || reading > 0} onClick={() => step('reveal')}>Жауабын көрсету</button></div></div>}
      {g.phase === 'reveal' && <div className="lr"><section><h1>{g.q}</h1><div className="answers">{g.options.map((o, i) => <div key={i} className={`a${i} ${i === g.answer ? 'right' : 'dim'}`}><b>{i === g.answer ? <Check size={20} /> : ABCD[i]}</b><span>{o}</span><em>{g.counts[i]}</em></div>)}</div>{g.why && <p className="lwhy">{g.why}</p>}
        <button className="btn gold big" disabled={busy} onClick={() => step(g.at + 1 < g.total ? 'next' : 'end')}>{busy ? <Loader2 className="turn" size={20} /> : null}{g.at + 2 === g.total && g.total >= 3 ? 'Алтын сұраққа өту' : g.at + 1 < g.total ? 'Келесі сұрақ' : 'Жеңімпаздарды көру'}{g.next > 0 && ` (${Math.max(0, Math.ceil((g.next - now) / 1000))})`}</button>{g.next > 0 && <button className="btn plain lhold" disabled={busy} onClick={() => step('hold')}><Pause size={20} />Тоқтата тұру</button>}</section>
        <section className="ltable"><div className="lrace"><Scene kind="baige" data={riders(g.players)} k={id + g.at} /></div><Teams g={g} /><ol>{g.players.slice(0, 5).map((p, i) => <li key={p.id}><b>{i + 1}</b><i>{p.avatar}</i><span>{p.name}{p.streak > 1 && <small>🔥 {p.streak} қатарынан</small>}</span><strong>{p.score}</strong><em>{p.gain ? '+' + p.gain : ''}</em></li>)}</ol></section></div>}
      {g.phase === 'end' && <Final g={g} />}
      <div className="lfly" aria-hidden="true">{fly.map(f => <span key={f.k} style={{ left: f.x + '%' }} onAnimationEnd={() => setFly(l => l.filter(x => x.k !== f.k))}>{f.e}<small>{f.n}</small></span>)}</div></main></div>;
}
function Final({ g }: { g: Game }) {
  const { toast } = useApp(), hard = useMemo(() => [...g.stats].sort((a, b) => a.right / a.all - b.right / b.all), [g.stats]), top = g.players.slice(0, 3), done = g.stats.length;
  return <div className="lend">{top.length > 0 && <div className="lpod"><Scene kind="podium" data={top.map(p => p.name)} k={g.id} /><h1>Жеңімпаз: {top[0].avatar} {top[0].name}</h1></div>}
    <div className="lsum"><div className="row"><button className="btn" onClick={() => saveXlsx(g).catch(e => toast((e as Error).message, true))}><Download size={18} />Excel-ге жүктеу</button><ToJournal title={g.title} subject={g.subject} max={done} source={g.id} rows={g.players.map(p => ({ name: p.name, points: p.right }))} />{g.players.length > 0 && <button className="btn plain" onClick={() => toAwards({ names: g.players.map(p => p.name), kind: 'diplom', event: g.title })}><Award size={18} />Грамота беру</button>}<button className="btn plain" onClick={async () => { if (confirm('Жарыс пен оқушылардың нәтижесі өшірілсін бе? Қайтару мүмкін емес.')) try { await call('DELETE', 'live', { id: g.id }); go('games') } catch (e) { toast((e as Error).message, true) } }}><Trash2 size={18} />Нәтижені өшіру</button></div>
      <Teams g={g} />
      <div className="lcols"><section><h2>Оқушылар</h2>{g.players.length ? <div className="scroll"><table><thead><tr><th>Орны</th><th>Аты</th><th>Дұрыс</th><th>Ұпайы</th></tr></thead><tbody>{g.players.map((p, i) => <tr key={p.id}><td>{i + 1}</td><td>{p.avatar} {p.name}</td><td>{p.right} / {done}</td><td>{p.score}</td></tr>)}</tbody></table></div> : <p>Ешкім қатыспады.</p>}</section>
        <section><h2>Қайталау керек сұрақтар</h2>{hard.length ? <ol className="lhard">{hard.map((x, i) => { const k = Math.round(100 * x.right / x.all); return <li key={i}><p>{x.q}</p><span className="lbar"><i style={{ width: k + '%' }} /></span><small>{k}% дұрыс жауап берді. Жауабы: <b>{x.answer}</b></small></li> })}</ol> : <p>Жауап берілмеді.</p>}</section></div></div></div>;
}
async function saveXlsx(g: Game) {
  const team = g.teams > 0;
  await saveTables(g.title, [
    ['Оқушылар', [8, 28, 14, 14, 12, 14], [['Орны', 'Аты', 'Дұрыс жауап', 'Сұрақ саны', 'Ұпайы', ...(team ? ['Тобы'] : [])], ...g.players.map((p, i) => [i + 1, p.name, p.right, g.stats.length, p.score, ...(team ? [TEAMS[p.team] || ''] : [])])]],
    ['Сұрақтар', [70, 34, 16, 10, 10], [['Сұрақ', 'Дұрыс жауабы', 'Жауап бергені', 'Дұрысы', 'Пайызы'], ...g.stats.map(x => [x.q, x.answer, x.all, x.right, Math.round(100 * x.right / x.all)])]],
  ]);
}
type Row = (string | number)[];
/** An Excel file made of [sheet name, column widths, rows]. */
export async function saveTables(title: string, tables: [string, number[], Row[]][]) {
  const { default: Zip } = await import('jszip');
  const esc = (s: unknown) => String(s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const cell = (v: string | number) => typeof v === 'number' ? `<c><v>${v}</v></c>` : `<c t="inlineStr"><is><t xml:space="preserve">${esc(v)}</t></is></c>`;
  const sheet = (rows: (string | number)[][], cols: number[]) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><cols>${cols.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map(r => `<row>${r.map(cell).join('')}</row>`).join('')}</sheetData></worksheet>`;
  const z = new Zip(), names = tables.map(t => t[0]);
  z.file('[Content_Types].xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${names.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`);
  z.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>');
  z.file('xl/workbook.xml', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${names.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('')}</sheets></workbook>`);
  z.file('xl/_rels/workbook.xml.rels', `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${names.map((_, i) => `<Relationship Id="rId${i + 1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('')}</Relationships>`);
  tables.forEach(([, cols, rows], i) => z.file(`xl/worksheets/sheet${i + 1}.xml`, sheet(rows, cols)));
  save(await z.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }), `${title.replace(/[\\/:*?"<>|]+/g, ' ').slice(0, 80)} нәтиже.xlsx`);
}

// ---------- The pupil's phone ----------
export class Gone extends Error {}
export async function pupil<T>(method: string, path: string, token: string, body?: unknown): Promise<T> {
  const r = await fetch('/api/' + path, { method, headers: { 'x-player': token, ...(body ? { 'Content-Type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(LIMIT) }), d = await r.json().catch(() => null);
  if (r.status === 404) throw new Gone(d?.error || 'Жарыс табылмады.');
  if (!r.ok || !d) throw Error(d?.error || 'Сервер жауап бермеді.');
  return d;
}
const KEY = 'live-player';
const saved = (): { code: string; token: string } | null => { try { return JSON.parse(store.get(KEY) || 'null') } catch { return null } };
export function Join({ code }: { code: string }) {
  const [who, setWho] = useState(() => { const s = saved(); return s && (!code || s.code === code) ? s : null }), [note, setNote] = useState('');
  const out = (s = '') => { store.set(KEY, 'null'); setWho(null); setNote(s) };
  return <div className="join">{who ? <Phone key={who.token} token={who.token} out={out} /> : <JoinForm code={code} note={note} joined={w => { store.set(KEY, JSON.stringify(w)); setWho(w) }} />}</div>;
}
function JoinForm({ code: given, note, joined }: { code: string; note: string; joined: (w: { code: string; token: string }) => void }) {
  const [code, setCode] = useState(given.replace(/\D/g, '').slice(0, 6)), [name, setName] = useState(''), [avatar, setAvatar] = useState(() => AVATARS[Math.floor(Math.random() * AVATARS.length)]), [ready, setReady] = useState(false), [error, setError] = useState(note), [busy, setBusy] = useState(false);
  const send = async (e?: FormEvent) => {
    e?.preventDefault(); setBusy(true); setError('');
    try { if (ready) { const r = await call<{ token: string }>('POST', 'live-join', { code, name, avatar }); joined({ code, token: r.token }) } else { 
      // One place for both kinds of codes: a quest has its own page.
      try { await call('POST', 'live-join', { code, check: true }) } catch (x) { try { await call('POST', 'quest-join', { code, check: true }) } catch { throw x } go('q/' + code); return }
      setReady(true) } } catch (x) { setError((x as Error).message) }
    setBusy(false);
  };
  useEffect(() => { if (code.length === 6 && !note) void send() }, []);
  return <form className="jform" onSubmit={send}><a href="#/"><Logo /></a>
    {!ready ? <><h1>Жарысқа кіру</h1><label>Тақтадағы код<input className="jcode" inputMode="numeric" autoComplete="off" placeholder="000000" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></label></>
      : <><h1>Атыңыз кім?</h1><label>Атыңыз<input autoFocus maxLength={24} autoComplete="off" placeholder="Мысалы: Аружан С." value={name} onChange={e => setName(e.target.value)} /></label><fieldset><legend>Кейіпкеріңіз</legend><div className="javas">{AVATARS.map(a => <button type="button" key={a} aria-pressed={a === avatar} aria-label={'Кейіпкер ' + a} onClick={() => setAvatar(a)}>{a}</button>)}</div></fieldset></>}
    {error && <Note bad>{error}</Note>}<button className="btn gold big" disabled={busy || (ready ? name.trim().length < 2 : code.length !== 6)}>{busy ? <Loader2 className="turn" size={20} /> : null}{ready ? 'Қосылу' : 'Кіру'}</button>{ready && <button type="button" className="jback" onClick={() => { setReady(false); setCode('') }}>Басқа код теру</button>}</form>;
}
function Phone({ token, out }: { token: string; out: (s?: string) => void }) {
  const [me, setMe] = useState<ReturnType<typeof stamp<Me>> | null>(null), [lost, setLost] = useState(false), [x2, setX2] = useState(false), [picked, setPicked] = useState<{ at: number; i: number } | null>(null), [msg, setMsg] = useState(''), [cool, setCool] = useState(false);
  const order = useRef(0), told = useRef('');
  const load = useCallback(async () => {
    const n = ++order.current;
    try { const d = await pupil<Me>('GET', 'live-me', token); if (n === order.current) { setMe(stamp(d)); setLost(false) } } catch (e) { if (e instanceof Gone) out(e.message); else if (n === order.current) setLost(true) }
  }, [token]);
  const phase = me?.phase, answered = Boolean(me && (me.choice !== null || picked?.at === me.at));
  useAwake();
  // While a pupil is thinking there is little to ask about, but the phone wakes up exactly when the picture should change.
  usePoll(load, () => {
    const t = performance.now(), soon = !me || lost ? 1200 : phase === 'question' ? answered ? 1100 : Math.min(2500, Math.max(300, me.closes - t + 1700)) : phase === 'reveal' && me.next ? Math.min(1200, Math.max(200, me.next - t + 120)) : phase === 'reveal' ? 800 : 1100;
    return soon + Math.random() * 250;
  }, phase !== 'end', [phase, me?.at, answered]);
  useEffect(() => { setX2(false); setMsg('') }, [me?.at]);
  useEffect(() => { if (!me || me.phase !== 'reveal' || told.current === me.at + '') return; told.current = me.at + ''; const good = me.choice === me.answer; beep(good ? 'good' : 'bad'); navigator.vibrate?.(good ? 80 : [60, 60, 60]) }, [me]);
  const now = useNow(phase === 'question', 200);
  if (!me) return <main>{lost ? <p className="jwait">Байланыс жоқ, қайта қосылып жатыр…</p> : <Spin />}</main>;
  const answer = async (i: number) => {
    if (answered) return;
    setPicked({ at: me.at, i }); setMsg('');
    try { const r = await pupil<{ choice: number }>('POST', 'live-answer', token, { at: me.at, choice: i, x2 }); setPicked({ at: me.at, i: r.choice }) } catch (e) { if (e instanceof Gone) return out(e.message); setPicked(null); setMsg(e instanceof TypeError || (e as Error).name === 'TimeoutError' ? 'Байланыс үзілді. Жауапты қайта басыңыз.' : (e as Error).message); void load() }
  };
  const fifty = async () => { try { const r = await pupil<{ hidden: number[] }>('POST', 'live-fifty', token, { at: me.at }); setMe(m => m && { ...m, hidden: r.hidden, fifty: false }) } catch (e) { setMsg((e as Error).message) } };
  const emote = (e: string) => { setCool(true); setTimeout(() => setCool(false), 1200); pupil('POST', 'live-emote', token, { e }).catch(() => {}) };
  const react = <div className="jemo" aria-label="Эмоция жіберу">{EMOTES.map(e => <button key={e} disabled={cool} aria-label={'Эмоция ' + e} onClick={() => emote(e)}>{e}</button>)}</div>;
  const reading = me.opens - now, left = me.closes - now, mine = me.choice ?? (picked?.at === me.at ? picked.i : null), good = me.choice === me.answer;
  return <><header><span className="java">{me.avatar}</span><div><b>{me.name}</b><small>{me.team >= 0 ? TEAMS[me.team] + ' тобы' : me.title}</small></div><strong>{me.score}</strong></header>
    <main className={phase === 'reveal' ? good ? 'good' : 'bad' : ''}>{lost && <p className="llost" role="status">Байланыс үзілді, қайта қосылып жатыр…</p>}
      {phase === 'lobby' && <div className="jmid"><i className="jbig">{me.avatar}</i><h1>Сіз жарыстасыз!</h1><p>Атыңыз тақтада тұр. Ұстаз бастағанша күтіңіз.</p>{react}</div>}
      {phase === 'question' && (reading > 0 ? <div className="jmid"><p>{me.at + 1} / {me.total} сұрақ</p>{me.gold && <h2 className="jgold">⭐ Алтын сұрақ: ұпай екі есе</h2>}<h1>{me.q}</h1><b className="jcount">{Math.ceil(reading / 1000)}</b></div>
        : <div className="jq"><div className="jtime"><i style={{ transform: `scaleX(${Math.max(0, Math.min(1, left / me.limit))})` }} /></div><p>{me.at + 1} / {me.total}{me.gold && ' ⭐ алтын сұрақ'}<span>{Math.max(0, Math.ceil(left / 1000))} с</span></p><h2>{me.q}</h2>
          <div className="answers">{me.options.map((o, i) => <button key={i} disabled={mine !== null || left <= 0 || me.hidden.includes(i)} className={`a${i} ${me.hidden.includes(i) ? 'gone' : mine !== null && mine !== i ? 'dim' : ''}`} onClick={() => answer(i)}><b>{ABCD[i]}</b>{o}</button>)}</div>
          {msg && <Note bad>{msg}</Note>}
          {mine !== null ? <p className="jok" role="status"><Check size={20} />Жауап қабылданды. Тақтаға қараңыз.</p> : left <= 0 ? <p className="jok">Уақыт бітті</p> : <div className="jhelp"><button aria-pressed={x2} disabled={!me.x2} onClick={() => setX2(!x2)}><b>×2</b>{me.x2 ? x2 ? 'Қосулы' : 'Ұпайды екі еселеу' : 'Қолданылды'}</button><button disabled={!me.fifty} onClick={fifty}><b>50:50</b>{me.fifty ? 'Екі қатені алу' : 'Қолданылды'}</button></div>}</div>)}
      {phase === 'reveal' && <div className="jmid"><i className="jbig">{good ? '🎉' : me.choice === null ? '⏰' : '💡'}</i><h1>{good ? 'Дұрыс!' : me.choice === null ? 'Үлгермедіңіз' : 'Бұл жолы болмады'}</h1>{good && <b className="jgain">+{me.gain}</b>}{me.streak > 1 && <p>🔥 Қатарынан {me.streak} дұрыс жауап</p>}{!good && <p>Дұрыс жауап: <b>{me.options[me.answer]}</b></p>}{me.why && <p className="jwhy">{me.why}</p>}<p className="jplace">{me.place}-орын, барлығы {me.players} оқушы</p>{react}</div>}
      {phase === 'end' && <div className="jmid"><i className="jbig">{['🥇', '🥈', '🥉'][me.place - 1] || me.avatar}</i><h1>{me.place}-орын</h1><b className="jgain">{me.score} ұпай</b><p>{me.right} сұраққа дұрыс жауап бердіңіз.</p><button className="btn gold big" onClick={() => { out(); go('join') }}>Басқа жарысқа кіру</button></div>}</main></>;
}
