import { useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUp, DoorOpen } from 'lucide-react';
import { createInside, roomOf, type Inside as Scene } from '../three/inside';
import { beep } from './list';

/** What was already seen in every room, while the page is open. */
const SEEN = new Map<string, Set<number>>();
const KEYS: Record<string, ['on' | 'turn' | 'side', number]> = { ArrowUp: ['on', 1], KeyW: ['on', 1], ArrowDown: ['on', -1], KeyS: ['on', -1], ArrowLeft: ['turn', -1], ArrowRight: ['turn', 1], KeyA: ['side', -1], KeyD: ['side', 1] };
const PAD = [['on', 1, 'Алға жүру', ArrowUp], ['turn', -1, 'Солға бұрылу', ArrowLeft], ['on', -1, 'Артқа жүру', ArrowDown], ['turn', 1, 'Оңға бұрылу', ArrowRight]] as const;

/** A walk inside a building of the map. */
export function Inside({ id, close }: { id: string; close: () => void }) {
  const room = roomOf(id)!, canvas = useRef<HTMLCanvasElement>(null), box = useRef<HTMLElement>(null), scene = useRef<Scene>(undefined), [state, setState] = useState<'wait' | 'on' | 'bad'>('wait'), [at, setAt] = useState(-1), [seen, setSeen] = useState(() => new Set(SEEN.get(id)));
  const pick = (i: number) => { setAt(i); scene.current?.look(i); if (i < 0) return; setSeen(s => { if (s.has(i)) return s; beep('good'); const n = new Set(s).add(i); SEEN.set(id, n); return n }) };
  const ref = useRef(pick); ref.current = pick; const out = useRef(close); out.current = close;
  useEffect(() => {
    // Nothing behind the room takes the keyboard
    const me = box.current!, behind = [...me.parentElement!.children].filter(x => x !== me) as HTMLElement[]; behind.forEach(x => { x.inert = true }); me.focus();
    const wake = () => behind.forEach(x => { x.inert = false });
    let s: Scene; try { s = scene.current = createInside(canvas.current!, id, { pick: i => ref.current(i), ready: () => setState('on'), bad: () => setState('bad') }) } catch (e) { console.error(e); setState('bad'); return wake }
    const down = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); out.current(); return }
      const k = KEYS[e.code]; if (!k || e.ctrlKey || e.metaKey || e.altKey || (e.target as HTMLElement).tagName === 'SELECT') return; e.preventDefault(); s.hold(...k);
    }, up = (e: KeyboardEvent) => { const k = KEYS[e.code]; if (k) s.hold(k[0], 0) }, stop = () => { s.hold('on', 0); s.hold('turn', 0); s.hold('side', 0) };
    addEventListener('keydown', down, true); addEventListener('keyup', up); addEventListener('blur', stop);
    return () => { removeEventListener('keydown', down, true); removeEventListener('keyup', up); removeEventListener('blur', stop); s.dispose(); wake() };
  }, []);
  useEffect(() => { scene.current?.found(seen) }, [seen, at]);
  const n = room.items.length, all = seen.size === n, thing = room.items[at];
  return <section className="inside" ref={box} tabIndex={-1} role="dialog" aria-label={room.title}><canvas ref={canvas} aria-label={`${room.title}, ішкі көрінісі`} />
    <header><div><h2>{room.title}</h2><p role="status">{all ? `Бәрі табылды: ${n} зат` : `${seen.size} / ${n} зат табылды`}</p></div><button className="btn gold" onClick={close}><DoorOpen size={20} />Шығу</button></header>
    {state === 'wait' && <p className="inwait" role="status">Есік ашылып жатыр...</p>}
    {state === 'bad' && <p className="inwait" role="alert">Бөлме жүктелмеді. Интернетті тексеріп, қайта кіріп көріңіз.</p>}
    {state === 'on' && <><div className="inpad">{PAD.map(([k, v, t, Icon]) => { const off = () => scene.current?.hold(k, 0); return <button key={t} aria-label={t} onPointerDown={e => { e.currentTarget.setPointerCapture(e.pointerId); scene.current?.hold(k, v) }} onPointerUp={off} onPointerCancel={off} onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); scene.current?.hold(k, v) } }} onKeyUp={off} onBlur={off} onContextMenu={e => e.preventDefault()}><Icon size={24} /></button> })}</div>
      {thing ? <aside className="incard" role="status"><h3>{thing.n}</h3><p>{thing.t}</p><button className="btn" onClick={() => pick(-1)}>Әрі қарай қарау</button></aside>
        : <div className="inlow"><p>Экранды сырғытып айналаға қараңыз. Еденді бассаңыз, солай жүресіз.</p><select aria-label="Затты тізімнен таңдау" value="" onChange={e => pick(+e.target.value)}><option value="">Заттар тізімі</option>{room.items.map((t, i) => <option key={t.n} value={i}>{seen.has(i) ? '✓ ' : ''}{t.n}</option>)}</select></div>}</>}
  </section>;
}
