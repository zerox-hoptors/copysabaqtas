import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import QRCode from 'qrcode';
import { ArrowLeft, Check, ChevronLeft, ChevronRight, Clock, Delete, DoorOpen, Download, Flag, KeyRound, Lightbulb, Loader2, Lock, Maximize, Play, Snowflake, Sparkles, Trash2, Users, Volume2, VolumeX, X } from 'lucide-react';
import type { GameSet } from '../bank';
import { call, date, go, useApp, useLoad } from '../api';
import { beep, sound, store } from '../games/list';
import { kui } from '../games/kui';
import type { Rooms, Theme } from '../three/rooms';
import { Field, Logo, Modal, More, Note, Spin } from '../ui';
import { Gone, LIMIT, pupil, saveTables, TEAMS, useAwake, useNow, usePoll } from './Live';

const COLORS = ['#c8262f', '#1466b8', '#2c7d3f', '#a85a00', '#6a3fa0', '#0b7a83', '#b3246f', '#4c5561'], AVATARS = ['🐎', '🦅', '🐆', '🐺', '🦊', '🐫', '🐑', '🦉', '🐢', '🐬', '🦁', '🐻'], ABCD = 'ABCD';
export const ROOMS: { theme: Theme; name: string; things: string[]; story: string }[] = [
  { theme: 'palace', name: 'Хан сарайы', things: ['Сандық', 'Кітап', 'Сурет', 'Сағат'], story: 'Сарайдың есігі тарс жабылды. Уәзір төрт сан ойлап, оларды бөлмедегі заттарға жасырып кеткен. Санды тек білімі барлар ашады.' },
  { theme: 'ship', name: 'Ғарыш кемесі', things: ['Жәшік', 'Журнал', 'Карта', 'Сағат'], story: 'Есіктің ар жағында ғарыш кемесі тұр екен! Борт компьютері өшіп қалды. Оны іске қосу үшін төрт заттың тапсырмасын шешіңіздер.' },
  { theme: 'lab', name: 'Ескі зертхана', things: ['Сейф', 'Дәптер', 'Тақта', 'Сағат'], story: 'Кеме ескі зертхананың ауласына қонды. Ғалым кодты төртке бөліп, әр затқа бір саннан қалдырыпты. Іздеріне түсіңіздер.' },
  { theme: 'pyramid', name: 'Пирамида', things: ['Сандық', 'Папирус', 'Сурет', 'Сағат'], story: 'Зертхананың жасырын жолы пирамиданың ішіне алып келді. Бұл соңғы бөлме: төрт санды тапсаңыздар, далаға шығасыздар!' },
];
const GIFTS: Record<string, string> = { key: 'Тосын сый: алтын кілт! Ол бір затты сұрақсыз ашады.', freeze: 'Тосын сый: мұздату! Қарсылас топты 10 секундқа тоқтатасыз.', time: 'Тосын сый: тобыңызға 30 секунд қосылды!' };
const clock = (ms: number) => { const s = Math.max(0, Math.ceil(ms / 1000)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}` };
type Badge = [string, string, string];
type Team = { team: number; room: number; solved: number; done: boolean; used: number; leftIn: number; frozenIn: number; keys: number; n: number };
type QP = { id: string; name: string; avatar: string; team: number; correct: number; wrong: number; opened: number; here: boolean; badge: Badge };
type Board = { id: string; code: string; title: string; phase: 'lobby' | 'play' | 'end'; rooms: number; count: number; minutes: number; leftIn: number; players: QP[]; teams: Team[]; stats: { q: string; answer: string; tries: number; help: number; done: number }[] };
/** «In N ms» from the server, counted from the moment the answer came. */
const stamp = <T,>(d: T) => ({ ...d, t0: performance.now() });

// ---------- Starting ----------
export function QuestStart({ set, close }: { set: GameSet; close: () => void }) {
  const { user, status, toast } = useApp(), [teams, setTeams] = useState(6), [minutes, setMinutes] = useState(15), [busy, setBusy] = useState(''), [stories, setStories] = useState(() => ROOMS.map(r => r.story)), [hints, setHints] = useState<string[]>([]);
  const pairs = new Set(set.pairs.map(p => p[1])).size >= 4 ? set.pairs.length : 0, most = Math.min(4, Math.floor((set.questions.length + pairs) / 4)), [rooms, setRooms] = useState(most);
  const start = async () => {
    setBusy('start');
    try { const r = await call<{ id: string }>('POST', 'quest', { title: set.title, subject: set.subject, questions: set.questions.map((q, i) => ({ ...q, hint: hints[i] })), pairs: set.pairs, rooms, teams, minutes, stories }); go('quest/' + r.id) } catch (e) { toast((e as Error).message, true); setBusy('') }
  };
  const write = async () => {
    setBusy('ai');
    const q = set.questions.slice(0, 40);
    try { const r = await call<{ quest: { stories: string[]; hints: string[] } }>('POST', 'generate', { kind: 'Квест', topic: set.title.slice(0, 500), subject: set.subject, grade: 5, count: q.length, source: q.map((x, i) => `${i + 1}. ${x.q} (жауабы: ${x.options[x.answer]})`).join('\n').slice(0, 8000) }); setStories(r.quest.stories); setHints(r.quest.hints); toast('Оқиға мен көмек сөздері дайын. Оқып шығыңыз.') } catch (e) { toast((e as Error).message, true) }
    setBusy('');
  };
  return <Modal title="3D квест" close={close}>{!user ? <><p>Квестті ұстаз өз аккаунтынан бастайды.</p><a className="btn" href="#/login">Кіру</a></>
    : most < 1 ? <p>Бұл жинақта сұрақ аз. Сұрақ пен жұптың саны бірге кемінде 4 болуы керек.</p>
      : <><p>«{set.title}» бойынша топтар {rooms} бөлмеден қашып шығады. Оқушылар QR не код арқылы телефоннан кіріп, тобын таңдайды.</p>
        <div className="pair2"><Field label="Топ саны" hint="Бір топқа 3–5 оқушы ыңғайлы."><select value={teams} onChange={e => setTeams(+e.target.value)}>{[1, 2, 3, 4, 5, 6, 7, 8].map(x => <option key={x} value={x}>{x} топ</option>)}</select></Field><Field label="Уақыт"><select value={minutes} onChange={e => setMinutes(+e.target.value)}>{[10, 15, 20, 25, 30].map(x => <option key={x} value={x}>{x} минут</option>)}</select></Field><Field label="Бөлме саны" hint="Әр бөлмеде 4 тапсырма."><select value={rooms} onChange={e => setRooms(+e.target.value)}>{Array.from({ length: most }, (_, i) => <option key={i} value={i + 1}>{i + 1} бөлме</option>)}</select></Field></div>
        <details><summary>Сұрақтар мен жауаптарды тексеру</summary><ol className="qcheck">{set.questions.map((q, i) => <li key={i}>{q.q} <b>{q.options[q.answer]}</b>{hints[i] && <small>Көмек: {hints[i]}</small>}</li>)}</ol>{pairs > 0 && <p>Орын жетсе, {pairs} жұп «Сәйкесін табыңыз» тапсырмасы болып қосылады.</p>}</details>
        <details><summary>Бөлмелердің оқиғасы</summary>{status.ai && <button className="btn plain" disabled={Boolean(busy)} onClick={write}>{busy === 'ai' ? <Loader2 className="turn" size={18} /> : <Sparkles size={18} />}{busy === 'ai' ? 'Жазылуда…' : 'ЖИ тақырыпқа сай жазсын'}</button>}{ROOMS.slice(0, rooms).map((r, i) => <Field key={r.theme} label={`${i + 1}. ${r.name}`}><textarea rows={3} maxLength={500} value={stories[i]} onChange={e => setStories(s => s.map((x, j) => j === i ? e.target.value : x))} /></Field>)}</details>
        <button className="btn" disabled={Boolean(busy)} onClick={start}>{busy === 'start' ? <Loader2 className="turn" size={18} /> : <Play size={18} />}Кодты шығару</button></>}</Modal>;
}
export function QuestList() {
  const { data, reload } = useLoad<{ quests: { id: string; title: string; phase: string; players: number; rooms: number; created: number }[] }>('quests'), { toast } = useApp();
  if (!data?.quests.length) return null;
  return <><div className="head"><h2>3D квесттер</h2></div><More list={data.quests} n={5}>{part => <ul className="rows">{part.map(g => <li key={g.id}><a href={'#/quest/' + g.id}><b className={'tag ' + (g.phase === 'end' ? '' : 'g')}>{g.phase === 'end' ? 'Нәтиже' : 'Жүріп жатыр'}</b><span className="t">{g.title}</span><small>{g.players} оқушы, {g.rooms} бөлме. {date(g.created)}</small></a><button className="icon" aria-label={'Өшіру: ' + g.title} onClick={async () => { if (confirm(`«${g.title}» квесті мен нәтижесі өшірілсін бе?`)) try { await call('DELETE', 'quest', { id: g.id }); reload() } catch (e) { toast((e as Error).message, true) } }}><Trash2 size={18} /></button></li>)}</ul>}</More></>;
}

// ---------- The teacher's board ----------
function Race({ g }: { g: Board }) {
  const ref = useRef<HTMLCanvasElement>(null), api = useRef<{ set: (p: number[]) => void } | null>(null), list = [...g.teams].sort((a, b) => a.team - b.team), key = list.map(t => t.team).join(), prog = list.map(t => t.done ? g.rooms : t.room + t.solved / 4.6), now = useRef(prog); now.current = prog;
  useEffect(() => {
    let on = true, stop = () => {};
    import('../three/quest').then(m => { if (!on || !ref.current) return; const r = m.questRace(ref.current, key.split(',').map(i => ({ name: TEAMS[+i], color: COLORS[+i] })), g.rooms); api.current = r; stop = r.dispose; r.set(now.current) }).catch(e => console.error(e));
    return () => { on = false; api.current = null; stop() };
  }, [key, g.rooms]);
  useEffect(() => { api.current?.set(prog) }, [prog.join()]);
  return <canvas ref={ref} aria-hidden="true" />;
}
function Podium({ names }: { names: string[] }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { let stop = () => {}, on = true; import('../three/live').then(m => { if (on && ref.current) stop = m.podiumScene(ref.current, names) }).catch(e => console.error(e)); return () => { on = false; stop() } }, [names.join()]);
  return <canvas ref={ref} aria-hidden="true" />;
}
export function QuestHost({ id }: { id: string }) {
  const { toast } = useApp(), [g, setG] = useState<ReturnType<typeof stamp<Board>> | null>(null), [error, setError] = useState(''), [lost, setLost] = useState(false), [busy, setBusy] = useState(false), [snd, setSnd] = useState(sound.on), [qr, setQr] = useState(''), [news, setNews] = useState<{ n: number; s: string; c: string }[]>([]);
  const box = useRef<HTMLDivElement>(null), order = useRef(0), old = useRef<Board | null>(null), count = useRef(0), phase = g?.phase;
  const put = useCallback((d: Board) => {
    // What changed since the last look becomes a line on the board.
    const was = old.current; old.current = d;
    if (was?.phase === 'play' && d.phase === 'play') for (const t of d.teams) {
      const o = was.teams.find(x => x.team === t.team); if (!o) continue;
      const s = t.done && !o.done ? 'тобы қашып шықты!' : t.room > o.room ? `тобы ${t.room}-есікті ашты` : t.frozenIn > 0 && o.frozenIn <= 0 ? 'тобы мұздап қалды' : '';
      if (s) { const n = ++count.current; setNews(l => [...l.slice(-3), { n, s: TEAMS[t.team] + ' ' + s, c: COLORS[t.team] }]); setTimeout(() => setNews(l => l.filter(x => x.n !== n)), 5000); beep('good') }
    }
    setG(stamp(d)); setLost(false); setError('');
  }, []);
  const load = useCallback(async () => {
    const n = ++order.current;
    try { const d = await call<Board>('GET', 'quest?id=' + id, undefined, LIMIT); if (n === order.current) put(d) } catch (e) { if (n === order.current) { setLost(true); setError((e as Error).message) } }
  }, [id, put]);
  useEffect(() => { document.body.classList.add('playing'); return () => document.body.classList.remove('playing') }, []);
  useAwake();
  usePoll(load, () => 1200, phase !== 'end', [phase]);
  const url = g?.code ? `${location.origin}/#/q/${g.code}` : '';
  useEffect(() => { if (url) QRCode.toDataURL(url, { width: 640, margin: 1, color: { dark: '#17233b' } }).then(setQr) }, [url]);
  const step = async (action: string, x?: object) => {
    setBusy(true); const n = ++order.current;
    try { const d = await call<Board>('POST', 'quest-step', { id, action, ...x }, 10_000); if (n === order.current) put(d) } catch (e) { toast((e as Error).message, true); void load() }
    setBusy(false);
  };
  const now = useNow(phase === 'play', 500), gone = g ? Math.max(0, now - g.t0) : 0, left = g ? g.leftIn - gone : 0, hurry = phase === 'play' && left < Math.min(180_000, (g?.minutes || 15) * 15_000);
  const music = phase === 'lobby' || phase === 'play';
  useEffect(() => music ? kui(hurry) : undefined, [music, hurry]);
  useEffect(() => { if (phase === 'end') beep('win') }, [phase]);
  if (!g) return <div className="live"><main>{error ? <div className="lmid"><Note bad>{error}</Note><a className="btn" href="#/games">Ойындарға қайту</a></div> : <Spin />}</main></div>;
  const kick = async (p: QP) => { if (confirm(`«${p.name}» квесттен шығарылсын ба?`)) try { put(await call<Board>('POST', 'quest-kick', { id, player: p.id })) } catch (e) { toast((e as Error).message, true) } };
  return <div className={'live quest p-' + g.phase} ref={box}>
    <header><button className="icon" aria-label="Квесттен шығу" onClick={() => go('games')}><ArrowLeft size={20} /></button><div><b>{g.title}</b><span>3D квест, {g.rooms} бөлме{g.phase === 'lobby' ? `, ${g.minutes} минут` : ''}</span></div>
      {g.phase === 'play' && <><span className="lcode2">Код: <b>{g.code}</b></span><strong className={'qtime' + (hurry ? ' hurry' : '')} role="timer"><Clock size={24} />{clock(left)}</strong><button className="btn plain qplus" disabled={busy} onClick={() => step('time')}>+2 минут</button></>}
      <span className="lcount"><Users size={18} />{g.phase === 'end' ? g.players.length : g.players.filter(p => p.here).length}</span>
      {g.phase === 'play' && <button className="icon" aria-label="Квестті аяқтау" title="Квестті аяқтау" onClick={() => { if (confirm('Квест осы жерден аяқталсын ба?')) step('end') }}><Flag size={20} /></button>}
      <button className="icon" aria-label={snd ? 'Дыбысты өшіру' : 'Дыбысты қосу'} onClick={() => { sound.on = !snd; store.set('sound', snd ? '0' : '1'); setSnd(!snd) }}>{snd ? <Volume2 size={20} /> : <VolumeX size={20} />}</button><button className="icon" aria-label="Толық экран" onClick={() => document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.().catch(() => {})}><Maximize size={20} /></button></header>
    <main>{lost && <p className="llost" role="status">Байланыс үзілді, қайта қосылып жатыр…</p>}
      {g.phase === 'lobby' && <div className="lobby"><section>{qr ? <img src={qr} alt={'Квестке кіру QR коды: ' + url} /> : <Spin />}<p>Камераны QR-ға бағыттаңыз не <b>{location.host}</b> сайтында «Кодпен кіру» батырмасын басып, кодты теріңіз</p><strong className="lcode">{g.code.slice(0, 3)} {g.code.slice(3)}</strong></section>
        <section><div className="head"><h1>{g.players.length ? `${g.players.length} оқушы кірді` : 'Топқа бөлініп, телефоннан кіріңіздер'}</h1><button className="btn gold big" disabled={busy || !g.players.length} onClick={() => step('start')}><Play size={22} />Бастау</button></div>
          <ul className="qteams">{Array.from({ length: g.count }, (_, i) => <li key={i} style={{ '--c': COLORS[i] } as CSSProperties}><b>{TEAMS[i]}</b><div>{g.players.filter(p => p.team === i).map(p => <button key={p.id} title="Квесттен шығару" aria-label={`${p.name}: квесттен шығару`} onClick={() => kick(p)}>{p.avatar} {p.name}</button>)}</div></li>)}</ul></section></div>}
      {g.phase === 'play' && <div className="qplay"><div className="qrace"><Race g={g} /><div className="qnews" aria-live="polite">{news.map(x => <p key={x.n} style={{ '--c': x.c } as CSSProperties}>{x.s}</p>)}</div></div>
        <ol className={'qcards' + (g.teams.length > 4 ? ' many' : '')}>{g.teams.map((t, i) => { const mine = t.leftIn - gone, ice = t.frozenIn - gone > 0; return <li key={t.team} className={t.done ? 'out' : ice ? 'ice' : ''} style={{ '--c': COLORS[t.team] } as CSSProperties}><div><b>{i + 1}. {TEAMS[t.team]}</b><span>{t.done ? 'Шықты: ' + clock(t.used) : clock(mine)}</span></div><p>{t.done ? 'Барлық есік ашылды' : mine <= 0 ? 'Уақыты бітті' : ice ? 'Мұздап тұр' : `${t.room + 1}-бөлме: ${ROOMS[t.room].name}`}</p>
          <div className="qdots">{Array.from({ length: g.rooms }, (_, r) => <i key={r} className={t.done || r < t.room ? 'on' : ''}>{[0, 1, 2, 3].map(k => <em key={k} className={t.done || r < t.room || (r === t.room && k < t.solved) ? 'on' : ''} />)}</i>)}</div><small>{g.players.filter(p => p.team === t.team).map(p => p.name).join(', ')}</small>{!t.done && mine > 0 && <button className="icon" disabled={busy} title="Алтын кілт беру" aria-label={`${TEAMS[t.team]} тобына алтын кілт беру`} onClick={() => step('key', { team: t.team })}><KeyRound size={18} />{t.keys || ''}</button>}</li> })}</ol></div>}
      {g.phase === 'end' && <QuestEnd g={g} />}</main></div>;
}
function QuestEnd({ g }: { g: Board }) {
  const { toast } = useApp(), top = g.teams[0], tasks = g.rooms * 4, list = [...g.players].sort((a, b) => b.correct - a.correct || a.wrong - b.wrong);
  const how = (t: Team) => t.done ? `${clock(t.used)} ішінде шықты` : `${Math.min(tasks, t.room * 4 + t.solved)} / ${tasks} тапсырма`;
  const xlsx = () => saveTables(g.title, [
    ['Топтар', [8, 18, 16, 24, 60], [['Орны', 'Топ', 'Ашқан есігі', 'Нәтижесі', 'Оқушылар'], ...g.teams.map((t, i) => [i + 1, TEAMS[t.team], t.room, how(t), g.players.filter(p => p.team === t.team).map(p => p.name).join(', ')])]],
    ['Оқушылар', [28, 16, 16, 12, 20], [['Аты', 'Тобы', 'Шешкен тапсырмасы', 'Қатесі', 'Төсбелгісі'], ...list.map(p => [p.name, TEAMS[p.team], p.correct, p.wrong, p.badge[1]])]],
    ['Сұрақтар', [70, 34, 14, 14, 16], [['Сұрақ', 'Дұрыс жауабы', 'Қате саны', 'Көмек алған', 'Шешкен топ'], ...g.stats.map(x => [x.q, x.answer, x.tries, x.help, x.done])]],
  ]).catch(e => toast((e as Error).message, true));
  return <div className="lend">{top && <div className="lpod"><Podium names={g.teams.slice(0, 3).map(t => TEAMS[t.team])} /><h1>Жеңімпаз: {TEAMS[top.team]} тобы</h1></div>}
    <div className="lsum"><div className="row"><button className="btn" onClick={xlsx}><Download size={18} />Excel-ге жүктеу</button><button className="btn plain" onClick={async () => { if (confirm('Квест пен нәтижесі өшірілсін бе? Қайтару мүмкін емес.')) try { await call('DELETE', 'quest', { id: g.id }); go('games') } catch (e) { toast((e as Error).message, true) } }}><Trash2 size={18} />Нәтижені өшіру</button></div>
      <h2>Топтар</h2>{g.teams.length ? <ol className="qfinal">{g.teams.map((t, i) => <li key={t.team} style={{ '--c': COLORS[t.team] } as CSSProperties}><b>{i + 1}</b><span>{TEAMS[t.team]}<small>{g.players.filter(p => p.team === t.team).map(p => p.name).join(', ')}</small></span><strong>{how(t)}</strong></li>)}</ol> : <p>Ешкім қатыспады.</p>}
      <div className="lcols"><section><h2>Оқушылардың төсбелгілері</h2><ul className="qbadges">{list.map(p => <li key={p.id}><i>{p.badge[0]}</i><span><b>{p.name}</b><small>{p.badge[1]}: {p.correct} тапсырма</small></span></li>)}</ul></section>
        <section><h2>Қиын болған сұрақтар</h2>{g.stats.some(x => x.tries + x.help) ? <ol className="lhard">{g.stats.filter(x => x.tries + x.help).slice(0, 10).map((x, i) => <li key={i}><p>{x.q}</p><small>{x.tries} рет қате басылды{x.help ? `, ${x.help} топ көмек алды` : ''}. Жауабы: <b>{x.answer}</b></small></li>)}</ol> : <p>Топтар қатесіз өтті.</p>}</section></div></div></div>;
}

// ---------- The pupil's phone ----------
type Task = { n: number; q: string; options: string[]; wrong: number[]; waitIn: number; help: boolean; hint?: string; done: boolean; answer: number; why: string; how: string; who: string; mine: boolean; digit: number | null; gift: string };
type Me = { phase: 'lobby' | 'play' | 'end'; id: string; title: string; name: string; avatar: string; team: number; rooms: number; room: number; done: boolean; leftIn: number; frozenIn: number; lockIn: number; keys: number; freezes: number; mates: string[]; teams: { team: number; room: number; solved: number; done: boolean; frozen: boolean }[]; theme: Theme; story: string; tasks: Task[]; place: number; badge: Badge; correct: number; note?: string };
const KEY = 'quest-player';
const saved = (): { code: string; token: string } | null => { try { return JSON.parse(store.get(KEY) || 'null') } catch { return null } };
export function QuestJoin({ code }: { code: string }) {
  const [who, setWho] = useState(() => { const s = saved(); return s && (!code || s.code === code) ? s : null }), [note, setNote] = useState('');
  const out = useCallback((s = '') => { store.set(KEY, 'null'); setWho(null); setNote(s) }, []);
  return <div className="join">{who ? <Phone key={who.token} token={who.token} out={out} /> : <Form code={code} note={note} joined={w => { store.set(KEY, JSON.stringify(w)); setWho(w) }} />}</div>;
}
function Form({ code: given, note, joined }: { code: string; note: string; joined: (w: { code: string; token: string }) => void }) {
  const [code, setCode] = useState(given.replace(/\D/g, '').slice(0, 6)), [name, setName] = useState(''), [avatar, setAvatar] = useState(() => AVATARS[Math.floor(Math.random() * AVATARS.length)]), [team, setTeam] = useState(-1), [info, setInfo] = useState<{ title: string; teams: string[][]; max: number } | null>(null), [error, setError] = useState(note), [busy, setBusy] = useState(false);
  const check = async () => setInfo(await call('POST', 'quest-join', { code, check: true }, LIMIT));
  const send = async (e?: FormEvent) => {
    e?.preventDefault(); setBusy(true); setError('');
    try { if (info) { const r = await call<{ token: string }>('POST', 'quest-join', { code, name, avatar, team }, 10_000); joined({ code, token: r.token }) } else await check() } catch (x) { setError((x as Error).message); if (info) check().catch(() => {}) }
    setBusy(false);
  };
  useEffect(() => { if (code.length === 6 && !note) void send() }, []);
  return <form className="jform" onSubmit={send}><a href="#/"><Logo /></a>
    {!info ? <><h1>Квестке кіру</h1><label>Тақтадағы код<input className="jcode" inputMode="numeric" autoComplete="off" placeholder="000000" value={code} onChange={e => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))} /></label></>
      : <><h1>{info.title}</h1><label>Атыңыз<input maxLength={24} autoComplete="off" placeholder="Мысалы: Аружан С." value={name} onChange={e => setName(e.target.value)} /></label>
        <fieldset><legend>Тобыңыз</legend><div className="jteams">{info.teams.map((t, i) => <button type="button" key={i} style={{ '--c': COLORS[i] } as CSSProperties} aria-pressed={team === i} disabled={t.length >= info.max} onClick={() => setTeam(i)}><b>{TEAMS[i]}</b><small>{t.length ? t.join(', ') : 'әзірге бос'}</small></button>)}</div></fieldset>
        <fieldset><legend>Кейіпкеріңіз</legend><div className="javas">{AVATARS.map(a => <button type="button" key={a} aria-pressed={a === avatar} aria-label={'Кейіпкер ' + a} onClick={() => setAvatar(a)}>{a}</button>)}</div></fieldset></>}
    {error && <Note bad>{error}</Note>}<button className="btn gold big" disabled={busy || (info ? name.trim().length < 2 || team < 0 : code.length !== 6)}>{busy ? <Loader2 className="turn" size={20} /> : null}{info ? 'Қосылу' : 'Кіру'}</button></form>;
}
type Sheet = { kind: 'story' } | { kind: 'task'; n: number } | { kind: 'lock' } | { kind: 'freeze' } | null;
function Phone({ token, out }: { token: string; out: (s?: string) => void }) {
  const [me, setMe] = useState<ReturnType<typeof stamp<Me>> | null>(null), [lost, setLost] = useState(false), [sheet, setSheet] = useState<Sheet>(null), [busy, setBusy] = useState(false), [msg, setMsg] = useState(''), [gate, setGate] = useState(false);
  const order = useRef(0), acting = useRef(false), canvas = useRef<HTMLCanvasElement>(null), scene = useRef<Rooms | null>(null), shown = useRef(-1), [ready, setReady] = useState(0), [flat, setFlat] = useState(false);
  const load = useCallback(async () => {
    if (acting.current) return; // the answer to a tap brings the same news
    const n = ++order.current;
    try { const d = await pupil<Me>('GET', 'quest-me', token); if (n === order.current) { setMe(stamp(d)); setLost(false) } } catch (e) { if (e instanceof Gone) out(e.message); else if (n === order.current) setLost(true) }
  }, [token, out]);
  const phase = me?.phase, room = me?.room ?? 0, play = phase === 'play' && !me?.done, solved = me?.tasks?.map(t => t.done) || [], all = solved.length === 4 && solved.every(Boolean);
  useAwake();
  usePoll(load, () => (lost ? 1200 : phase === 'play' ? me?.done ? 2500 : 1500 : 1300) + Math.random() * 300, phase !== 'end', [phase]);
  useEffect(() => { document.body.classList.add('playing'); return () => document.body.classList.remove('playing') }, []);
  const act = async (path: string, body: object): Promise<Me | null> => {
    if (acting.current) return null;
    acting.current = true; setBusy(true); setMsg(''); const n = ++order.current;
    try { const d = await pupil<Me>('POST', path, token, body); if (n === order.current) { setMe(stamp(d)); setLost(false); if (d.note) setMsg(d.note) } return d }
    catch (e) { if (e instanceof Gone) out(e.message); else setMsg(e instanceof TypeError || (e as Error).name === 'TimeoutError' ? 'Байланыс үзілді. Қайта басып көріңіз.' : (e as Error).message); return null }
    finally { acting.current = false; setBusy(false) }
  };
  const open = useCallback((i: number) => { setMsg(''); scene.current?.look(i); setSheet(i < 4 ? { kind: 'task', n: i } : { kind: 'lock' }) }, []);
  // The 3D room. Without it the buttons below still open everything.
  useEffect(() => {
    if (!play) return;
    let on = true, r: Rooms | null = null;
    import('../three/rooms').then(m => { if (!on || !canvas.current) return; r = m.createRooms(canvas.current, open); scene.current = r; shown.current = -1; setReady(x => x + 1) }).catch(e => { console.error(e); if (on) setFlat(true) });
    return () => { on = false; r?.dispose(); scene.current = null };
  }, [play, open]);
  // A new room: the door opens, the team walks through, and the story of the next room appears.
  const last = useRef(-1), walking = useRef(false);
  useEffect(() => {
    if (!me || !play || last.current === room) return;
    const first = last.current < 0; last.current = room; setMsg('');
    if (first || !scene.current) { setSheet({ kind: 'story' }); return }
    setSheet(null); setGate(true); walking.current = true; beep('win'); navigator.vibrate?.([80, 60, 160]);
    let on = true; const s = scene.current; s.pause(false);
    s.leave().then(() => { if (!on) return; walking.current = false; setReady(x => x + 1); setGate(false); setSheet({ kind: 'story' }) });
    return () => { on = false; walking.current = false; setGate(false) };
  }, [Boolean(me), play, room]);
  useEffect(() => {
    const s = scene.current; if (!s || !me || !play || walking.current) return;
    if (shown.current !== room) { shown.current = room; s.enter(me.theme, solved) } else s.set(solved);
  }, [ready, solved.join(), room, play, gate]);
  useEffect(() => { scene.current?.pause(sheet?.kind === 'task' || sheet?.kind === 'lock') }, [sheet, ready]);
  const now = useNow(phase === 'play', 250), gone = me ? Math.max(0, now - me.t0) : 0;
  if (!me) return <main>{lost ? <p className="jwait">Байланыс жоқ, қайта қосылып жатыр…</p> : <Spin />}</main>;
  const color = { '--c': COLORS[me.team] } as CSSProperties, left = me.leftIn - gone, ice = me.frozenIn - gone, info = ROOMS.find(r => r.theme === me.theme) || ROOMS[0];
  const top = <header style={color}><span className="java">{me.avatar}</span><div><b>{TEAMS[me.team]} тобы</b><small>{play ? `${room + 1} / ${me.rooms} бөлме: ${info.name}` : me.name}</small></div>{phase === 'play' && !me.done && <strong className={'qtime' + (left < 120_000 ? ' hurry' : '')} role="timer">{clock(left)}</strong>}</header>;
  if (phase === 'lobby') return <>{top}<main><div className="jmid"><i className="jbig">{me.avatar}</i><h1>Сіз {TEAMS[me.team]} тобындасыз!</h1><p>Топта: {me.mates.join(', ')}</p><p>Ұстаз бастағанша тобыңызбен бірге отырыңыз. Ойында бір-біріңізге санды айтып тұрасыздар.</p></div></main></>;
  if (phase === 'end') return <>{top}<main><div className="jmid"><i className="jbig">{me.badge[0]}</i><h1>{me.badge[1]}</h1><p>{me.badge[2]}</p><b className="jgain">Тобыңыз {me.place}‑орында</b><p>{me.done ? 'Барлық бөлмеден шықтыңыздар!' : `${room} есік аштыңыздар.`} Сіз {me.correct} тапсырма шештіңіз.</p><button className="btn gold big" onClick={() => { out(); go('join') }}>Басқа ойынға кіру</button></div></main></>;
  if (me.done) return <>{top}<main className="good"><div className="jmid"><i className="jbig">🎉</i><h1>Қашып шықтыңыздар!</h1><p>Қалған топтар аяқтағанша тақтаға қараңыздар.</p></div></main></>;
  if (left <= 0) return <>{top}<main><div className="jmid"><i className="jbig">⏰</i><h1>Уақыт бітті</h1><p>Нәтиже қазір шығады.</p></div></main></>;
  const task = sheet?.kind === 'task' ? me.tasks[sheet.n] : null, rivals = me.teams.filter(t => t.team !== me.team && !t.done);
  return <>{top}<main className="qroom">{lost && <p className="llost" role="status">Байланыс үзілді, қайта қосылып жатыр…</p>}
    {!flat && <canvas ref={canvas} tabIndex={0} aria-label="3D бөлме. Айналдыру үшін сүйреңіз, затты басыңыз." />}
    {!flat && !gate && <><button className="qturn l" aria-label="Солға бұрылу" onClick={() => scene.current?.turn(-1)}><ChevronLeft /></button><button className="qturn r" aria-label="Оңға бұрылу" onClick={() => scene.current?.turn(1)}><ChevronRight /></button></>}
    <div className="qgifts">{me.keys > 0 && <span><KeyRound size={20} />{me.keys}</span>}{me.freezes > 0 && <button onClick={() => { setMsg(''); setSheet({ kind: 'freeze' }) }}><Snowflake size={20} />Мұздату</button>}</div>
    {!gate && <nav className="qbar" aria-label="Бөлмедегі заттар">{me.tasks.map((t, i) => <button key={t.n} className={t.done ? 'on' : ''} onClick={() => open(i)}><b>{t.done ? t.digit ?? <Check size={20} /> : '?'}</b>{info.things[i]}</button>)}<button className={'lock' + (all ? ' on' : '')} onClick={() => open(4)}><b>{all ? <DoorOpen size={20} /> : <Lock size={18} />}</b>Есік</button></nav>}
    {sheet && !gate && <div className="qback" onClick={() => setSheet(null)}><section role="dialog" aria-modal="true" onClick={e => e.stopPropagation()} key={sheet.kind + (task?.n ?? '')}><button className="icon qx" aria-label="Жабу" onClick={() => setSheet(null)}><X size={22} /></button>
      {sheet.kind === 'story' && <><h2>{room + 1}-бөлме. {info.name}</h2><p>{me.story || info.story}</p><p>Төрт затты тауып, тапсырмасын шешіңіз. Әр зат бір сан береді, ол тек шешкен адамға көрінеді. Сандарды тобыңызға айтып, есіктің кодын теріңіздер.</p><button className="btn gold big" onClick={() => setSheet(null)}>Іздеуді бастау</button></>}
      {task && <TaskSheet key={task.n} t={task} gone={gone} busy={busy} keys={me.keys} name={info.things[(sheet as { n: number }).n]} msg={msg} act={act} close={() => setSheet(null)} />}
      {sheet.kind === 'lock' && <LockSheet me={me} gone={gone} busy={busy} msg={msg} things={info.things} act={act} />}
      {sheet.kind === 'freeze' && <><h2>Қай топты мұздатасыз?</h2><p>Олар 10 секунд ештеңе баса алмайды.</p><div className="qpick">{rivals.map(t => <button key={t.team} style={{ '--c': COLORS[t.team] } as CSSProperties} disabled={busy || t.frozen} onClick={async () => { const d = await act('quest-freeze', { team: t.team }); if (d && !d.note) { beep('good'); setSheet(null) } }}><b>{TEAMS[t.team]}</b><small>{t.frozen ? 'жаңа ғана мұздаған' : `${t.room + 1}-бөлмеде`}</small></button>)}</div>{!rivals.length && <p>Мұздататын топ қалмады.</p>}{msg && <Note bad>{msg}</Note>}</>}
    </section></div>}
    {ice > 0 && <div className="qice" role="status"><Snowflake size={64} /><h2>Мұздап қалдыңыздар!</h2><b className="jcount">{Math.ceil(ice / 1000)}</b></div>}</main></>;
}
type Act = (path: string, body: object) => Promise<Me | null>;
function TaskSheet({ t, gone, busy, keys, name, msg, act, close }: { t: Task; gone: number; busy: boolean; keys: number; name: string; msg: string; act: Act; close: () => void }) {
  const [sure, setSure] = useState(false), wait = t.waitIn - gone, was = useRef(t.done);
  useEffect(() => { if (t.done && !was.current) { was.current = true; if (t.mine) { beep('good'); navigator.vibrate?.(80) } } }, [t.done]);
  const answer = async (i: number) => { const d = await act('quest-answer', { task: t.n, choice: i }); if (d?.note) { beep('bad'); navigator.vibrate?.([60, 60, 60]) } };
  if (t.done) return <><h2>{name} ашылды</h2>{t.digit !== null ? <><b className="qdigit">{t.digit}</b><p>{t.mine ? 'Бұл санды тек сіз көріп тұрсыз. Тобыңызға айтыңыз!' : `${t.who || 'Санды тапқан оқушы'} байланыстан шығып кетті, сондықтан сан сізге ашылды.`}</p></> : <p>Санын <b>{t.who}</b> біледі. Одан сұраңыз!</p>}
    {t.gift && <p className="qgift">{GIFTS[t.gift]}</p>}<p className="qwhy">{t.q} <b>{t.options[t.answer]}</b>{t.why && <small>{t.why}</small>}</p><button className="btn gold big" onClick={close}>Іздеуді жалғастыру</button></>;
  return <><small className="qname">{name}</small><h2>{t.q}</h2>{t.hint && <p className="qhint"><Lightbulb size={18} />{t.hint}</p>}
    <div className="answers">{t.options.map((o, i) => <button key={i} className={`a${i}${t.wrong.includes(i) ? ' gone' : ''}`} disabled={busy || wait > 0 || t.wrong.includes(i)} onClick={() => answer(i)}><b>{ABCD[i]}</b>{o}</button>)}</div>
    {wait > 0 ? <Note bad>Қате. Бұл зат {Math.ceil(wait / 1000)} секундқа жабылды. Әзірге басқасын ашып көріңіз.</Note> : msg && msg !== 'Қате жауап' && <Note bad>{msg}</Note>}
    <div className="qtools">{!t.help && (sure ? <button className="btn" disabled={busy} onClick={() => { setSure(false); void act('quest-help', { task: t.n }) }}>Иә, 30 секунд беремін</button> : <button className="btn plain" disabled={busy} onClick={() => setSure(true)}><Lightbulb size={18} />Көмек (−30 секунд)</button>)}{keys > 0 && <button className="btn gold" disabled={busy} onClick={() => act('quest-key', { task: t.n })}><KeyRound size={18} />Алтын кілтпен ашу</button>}</div></>;
}
function LockSheet({ me, gone, busy, msg, things, act }: { me: Me; gone: number; busy: boolean; msg: string; things: string[]; act: Act }) {
  const [code, setCode] = useState(''), wait = me.lockIn - gone, all = me.tasks.every(t => t.done);
  const press = async (d: string) => { if (busy || code.length > 3) return; const next = code + d; setCode(next); if (next.length === 4) { const r = await act('quest-open', { room: me.room, code: next }); if (!r || r.note) { beep('bad'); navigator.vibrate?.([60, 60, 60]) } setCode('') } };
  const rest = me.tasks.filter(t => !t.done).length;
  return <><h2>Есіктің коды</h2>{!all ? <p>Әлі {rest} зат ашылмады. Төртеуін де ашқанда код толық болады.</p> : <p>Сандарды осы ретпен теріңіз. Білмейтініңізді тобыңыздан сұраңыз.</p>}
    <ol className="qslots">{me.tasks.map((t, i) => <li key={t.n} className={code[i] ? 'on' : ''}><b>{code[i] ?? (t.done && t.digit !== null ? <i>{t.digit}</i> : '–')}</b><small>{things[i]}</small></li>)}</ol>
    {all && (wait > 0 ? <Note bad>Код қате. {Math.ceil(wait / 1000)} секундтан кейін қайта теріңіз.</Note> : <div className="qpad">{'123456789'.split('').map(d => <button key={d} disabled={busy} onClick={() => press(d)}>{d}</button>)}<span /><button disabled={busy} onClick={() => press('0')}>0</button><button aria-label="Өшіру" disabled={busy} onClick={() => setCode(c => c.slice(0, -1))}><Delete size={22} /></button></div>)}
    {msg && wait <= 0 && !msg.startsWith('Код қате') && <Note bad>{msg}</Note>}</>;
}
