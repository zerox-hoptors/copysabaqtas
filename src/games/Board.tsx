import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { DoorOpen, Minus, Plus, Shuffle } from 'lucide-react';
import { shuffle, type Question } from '../bank';
import { roomOf } from '../three/inside';
import type { MapOn, MapScene, Paint } from '../three/mapscene';
import { Answers, best, TEAM, useKey } from './ask';
import type { GameProps } from './flat';
import { Inside } from './Inside';
import { beep } from './list';

export type Plan = { kind: 'trip' | 'find' | 'look'; teams: number; goal: number; own: boolean };
/** One map: its places, questions, cards and the right forms of the word for a place. */
export type Geo = {
  ids: string[]; label: string; name(id: string): string; ask(id: string, tries: number): Question; make(c: HTMLCanvasElement, on: MapOn): MapScene; card(id: string, short: boolean): ReactNode;
  w: { one: string; it: string; to: string; with: string; many: string; yours: string };
  /** Draws an answer that is not plain text. */ show?(option: string): ReactNode;
  /** Share of a phone screen by which the map goes up while the card covers its lower part. */ under: number;
  /** Parts of the world to turn to. */ parts?: Record<string, string>;
};
/** Choice of the game: kind, teams, number of places, questions. */
export function Start({ title, f, put, go, kinds, goals, own, from, children }: { title: string; f: Plan; put: (x: Partial<Plan>) => void; go: () => void; kinds: readonly (readonly [Plan['kind'], string, string])[]; goals: [string, [number, string][]]; own: [string, string]; from: string; children?: ReactNode }) {
  return <div className="setup kzstart"><h2>{title}</h2>
    <div className="kzkinds">{kinds.map(([k, n, t]) => <button key={k} aria-pressed={f.kind === k} onClick={() => put({ kind: k })}><b>{n}</b><span>{t}</span></button>)}</div>
    {children}
    {f.kind !== 'look' && <Pick label="Кім ойнайды?" value={f.teams} set={teams => put({ teams })} items={[[1, 'Жалғыз не сынып бірге'], [2, '2 топ'], [3, '3 топ'], [4, '4 топ']]} />}
    {f.kind !== 'look' && <Pick label={goals[0]} value={f.goal} set={goal => put({ goal })} items={goals[1]} />}
    {f.kind === 'trip' && <Pick label="Сұрақтар" value={f.own} set={v => put({ own: v })} items={[[false, own[0]], [true, own[1]]]} />}
    <button className="btn gold big" onClick={go}>{f.kind === 'look' ? 'Картаны ашу' : 'Ұшып шығу'}</button>
    <p className="kzfrom">{from}</p></div>;
}
export const Pick = <T,>({ label, value, set, items }: { label: string; value: T; set: (v: T) => void; items: [T, string][] }) => <div className="kzset"><b>{label}</b><div className="chips" role="group" aria-label={label}>{items.map(([v, n]) => <button type="button" key={n} className="chip" aria-pressed={v === value} onClick={() => set(v)}>{n}</button>)}</div></div>;

type Step = 'choose' | 'fly' | 'ask' | 'told' | 'card';
export function Board({ set, done, plan, leave, geo }: GameProps & { plan: Plan; leave: () => void; geo: Geo }) {
  const { w: say1 } = geo, low = () => innerWidth <= 700 ? geo.under : 0;
  const { kind, teams, goal } = plan, solo = teams === 1, canvas = useRef<HTMLCanvasElement>(null), scene = useRef<MapScene>(undefined), [bad, setBad] = useState(false);
  const [open, setOpen] = useState<Record<string, number>>(() => kind === 'look' ? Object.fromEntries(geo.ids.map(x => [x, 0])) : {}), [step, setStep] = useState<Step>('choose'), [at, setAt] = useState(''), [turn, setTurn] = useState(0), [over, setOver] = useState('');
  const [q, setQ] = useState<Question | null>(null), [picked, setPicked] = useState<number | null>(null), [off, setOff] = useState<number[]>([]), [row, setRow] = useState(0), [help, setHelp] = useState<number[]>(() => Array(teams).fill(0));
  const [within, setWithin] = useState(''), enter = (id: string) => { scene.current?.pause(true); setWithin(id) }, exit = () => { setWithin(''); scene.current?.pause(false); setTimeout(() => { if (live.current) document.querySelector<HTMLElement>('.kzin')?.focus() }) };
  const deck = useRef({ list: shuffle(set.questions), i: 0 }), tries = useRef<Record<string, number>>({}), first = useRef(0), asked = useRef(0), live = useRef(true);
  // «Өңірді тап»
  const order = useMemo(() => shuffle(geo.ids).slice(0, goal), []), [n, setN] = useState(0), [miss, setMiss] = useState<string[]>([]), [pts, setPts] = useState<number[]>(() => Array(teams).fill(0));
  const count = Object.keys(open).length, won = Array.from({ length: teams }, (_, i) => Object.values(open).filter(v => v === i + 1).length);

  const choose = (id: string) => {
    const s = scene.current; if (!s || step !== 'choose') return;
    if (kind === 'look') { setAt(id); setStep('card'); s.look(id, low()); return }
    if (kind === 'find') { find(id); return }
    if (id in open) return;
    setAt(id); setStep('fly');
    s.fly(id, () => {
      if (!live.current) return;
      const t = tries.current[id] || 0;
      if (plan.own) { const d = deck.current; if (d.i === d.list.length) { d.list = shuffle(d.list); d.i = 0 } setQ(d.list[d.i++]) } else setQ(geo.ask(id, t));
      setPicked(null); setOff([]); setStep('ask'); s.look(id);
    });
  };
  const ref = useRef(choose); ref.current = choose;
  useEffect(() => {
    live.current = true;
    try { scene.current = geo.make(canvas.current!, { pick: id => ref.current(id), hover: setOver }) } catch (e) { console.error(e); setBad(true); return }
    return () => { live.current = false; scene.current?.dispose() };
  }, []);
  useEffect(() => { const p: Paint = { open, names: kind !== 'find' }; scene.current?.paint(p) }, [open]);

  const answer = (i: number) => {
    if (step !== 'ask' || !q || picked !== null) return;
    const ok = i === q.answer, s = scene.current!; setPicked(i); setStep('told'); beep(ok ? 'good' : 'bad'); asked.current++;
    if (ok) {
      if (!tries.current[at]) first.current++;
      s.cloud(at, false); s.party(at); setOpen({ ...open, [at]: solo ? 0 : turn + 1 });
      // Three right answers in a row give one 50:50.
      const r = solo ? row + 1 : 0; setRow(r === 3 ? 0 : r); if (r === 3) setHelp(h => h.map(x => x + 1));
    } else { tries.current[at] = (tries.current[at] || 0) + 1; s.cloud(at, true); setRow(0) }
  };
  const half = () => { if (!q || off.length) return; setOff(shuffle(q.options.map((_, i) => i).filter(i => i !== q.answer)).slice(0, 2)); setHelp(h => h.map((x, i) => i === turn ? x - 1 : x)) };
  useKey(e => { if (within) return; const i = ['1', '2', '3', '4'].indexOf(e.key); if (i >= 0 && step === 'ask' && !off.includes(i)) answer(i) });
  const finish = () => done(solo ? { score: first.current, max: Math.max(goal, asked.current && count), text: `Ашылған ${say1.one}: ${count}. Соның ${first.current}-і бірінші жауаптан ашылды.` } : { score: 0, max: 0, text: `${best(won)}. ${won.map((w, i) => `${TEAM[i]}: ${w}`).join(', ')}` });
  const onward = () => {
    if (step === 'told' && picked === q?.answer) { setStep('card'); scene.current?.look(at, low()); return }
    if (kind === 'trip' && count >= goal) { finish(); return }
    if (kind === 'trip' && !solo) setTurn((turn + 1) % teams);
    setAt(''); setQ(null); setStep('choose'); scene.current?.overview();
  };
  const find = (id: string) => {
    const s = scene.current!, want = order[n]; if (id in open || miss.includes(id)) return;
    const ok = id === want, last = miss.length === 1; beep(ok ? 'good' : 'bad');
    if (!ok && !last) { setMiss([id]); s.cloud(id, true); return }
    miss.forEach(m => s.cloud(m, false));
    if (ok) { if (!miss.length) first.current++; setPts(p => p.map((x, i) => i === turn ? x + (miss.length ? 1 : 2) : x)); s.party(want) }
    setPicked(ok ? 1 : 0); setAt(want); setOpen({ ...open, [want]: ok && !solo ? turn + 1 : 0 }); setStep('told'); s.look(want, low());
  };
  const nextFind = () => {
    if (n + 1 === order.length) { done(solo ? { score: first.current, max: order.length, text: `Картадан бірінші рет дұрыс көрсеткен ${say1.yours}.` } : { score: 0, max: 0, text: `${best(pts)}. ${pts.map((x, i) => `${TEAM[i]}: ${x} ұпай`).join(', ')}` }); return }
    setN(n + 1); setMiss([]); setAt(''); setPicked(null); if (!solo) setTurn((turn + 1) % teams); setStep('choose'); scene.current?.overview();
  };
  if (bad) return <p className="note bad nogl">Бұл құрылғыда 3D графика (WebGL) қосылмаған. Браузерді жаңартыңыз немесе 2D ойындарды таңдаңыз.</p>;
  const all = geo.ids.map(id => ({ id, name: geo.name(id) })).sort((a, b) => a.name.localeCompare(b.name, 'kk')), left = all.filter(x => !(x.id in open)), rooms = all.filter(x => roomOf(x.id)), numbers = kind === 'find' ? pts : won;
  const say = kind === 'look' ? `${say1.it} басыңыз` : kind === 'find' ? <>{geo.name(order[n])} <em>қайда?</em></> : Object.keys(tries.current).length && !left.some(x => !tries.current[x.id]) ? `Бұлтты ${say1.many} қайта ашып көріңіз` : `Қай ${say1.to} ұшамыз?`;
  return <div className="deep kz"><canvas ref={canvas} aria-label={geo.label} />
    <div className="hud top">{kind !== 'look' && <div className="kzbar">{solo ? <><span>{kind === 'find' ? `${n + 1} / ${order.length}` : `${Math.min(count, goal)} / ${goal} ${say1.one}`}</span><i><u style={{ width: (kind === 'find' ? n : Math.min(count, goal)) / goal * 100 + '%' }} /></i></> : numbers.map((x, i) => <b key={i} className={'k' + i + (i === turn ? ' on' : '')}>{TEAM[i]} <span>{x}</span></b>)}</div>}
      {(step === 'choose' || step === 'fly') && <h2 aria-live="polite">{!solo && step === 'choose' && kind !== 'look' && <em>{TEAM[turn]} топ: </em>}{step === 'fly' ? geo.name(at) : say}</h2>}{step === 'ask' || step === 'told' && kind === 'trip' ? <h2>{q!.q}</h2> : null}
      {step === 'choose' && <p className="kzover">{kind === 'find' ? miss.length ? `Бұл ${geo.name(miss[0])}. Тағы бір мүмкіндік бар.` : ' ' : over ? geo.name(over) + (kind === 'trip' && over in open ? ' ашылған' : '') : ' '}</p>}</div>
    {step === 'choose' && <div className="kzzoom"><button aria-label="Жақындату" onClick={() => scene.current?.zoom(.75)}><Plus size={22} /></button><button aria-label="Алыстату" onClick={() => scene.current?.zoom(1.33)}><Minus size={22} /></button></div>}
    {step === 'choose' && kind !== 'find' && <div className="hud low kzpick">{geo.parts && <select aria-label="Дүние бөлігіне бұрылу" value="" onChange={e => scene.current?.go?.(e.target.value)}><option value="">Глобусты бұру</option>{Object.entries(geo.parts).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>}{kind === 'look' && rooms.length > 0 && <select className="kzdoor" aria-label="Ғимараттың ішіне кіру" value="" onChange={e => { const id = e.target.value; choose(id); enter(id) }}><option value="">Ішіне кіру ({rooms.length})</option>{rooms.map(x => <option key={x.id} value={x.id}>{x.name}: {roomOf(x.id)!.title}</option>)}</select>}<select aria-label={`${say1.it} тізімнен таңдау`} value="" onChange={e => choose(e.target.value)}><option value="">Тізімнен таңдау</option>{(kind === 'look' ? all : left).map(x => <option key={x.id} value={x.id}>{x.name}</option>)}</select>{kind === 'trip' && <button className="btn gold" onClick={() => { const fresh = left.filter(x => !tries.current[x.id]); choose(shuffle(fresh.length ? fresh : left)[0].id) }}><Shuffle size={18} />Кездейсоқ</button>}{kind === 'trip' && count > 0 && <button className="btn plain" onClick={finish}>Аяқтау</button>}{kind === 'look' && <button className="btn plain" onClick={leave}>Ойынға көшу</button>}</div>}
    {(step === 'ask' || step === 'told') && kind === 'trip' && q && <div className="hud low"><Answers q={q} picked={picked} choose={answer} off={off} show={geo.show} />{picked === null ? help[turn] > 0 && !off.length && <div className="kzhelp"><button className="btn gold" onClick={half}>50:50 ({help[turn]})</button></div> : <div className="why" role="status"><p><b>{picked === q.answer ? `Дұрыс, ${say1.one} ашылды!` : `Қате, ${say1.it.toLowerCase()} бұлт басты.`}</b> {q.why}{picked === q.answer && solo && help[0] > 0 && row === 0 && ' Қатарынан үш дұрыс жауап: 50:50 көмегі берілді.'}</p><button className="btn" autoFocus onClick={onward}>{picked === q.answer ? `${say1.with} танысу` : 'Келесі'}</button></div>}</div>}
    {(step === 'card' || step === 'told' && kind === 'find') && at && <aside className="kzcard" role="status">{kind === 'find' && <p className={'kzok' + (picked ? '' : ' no')}>{picked ? 'Дұрыс!' : 'Міне, осы жерде.'}</p>}{geo.card(at, kind === 'find')}<div className="kzacts">{roomOf(at) && <button className="btn gold kzin" onClick={() => enter(at)}><DoorOpen size={20} />Ішіне кіру</button>}<button className="btn" autoFocus onClick={kind === 'find' ? nextFind : onward}>{kind === 'look' ? 'Картаға қайту' : kind === 'trip' && count >= goal || kind === 'find' && n + 1 === order.length ? 'Нәтиже' : 'Әрі қарай'}</button></div></aside>}
    {within && <Inside id={within} close={exit} />}</div>;
}
