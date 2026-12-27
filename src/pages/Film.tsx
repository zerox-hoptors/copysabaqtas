import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Loader2, Maximize2, Minimize2, Pause, Play, Video, X } from 'lucide-react';
import { useApp } from '../api';
import { save } from '../export';
import { draw, play, timing, videoTypes, whoOf, type Reel, type Scene } from '../media/film';
import { useBig } from '../media/big';
import { useVoices } from '../media/voice';
import { Note } from '../ui';

const loadPics = (list: (string | undefined)[]) => Promise.all(list.map(p => p ? new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = p }) : null));
function Screen({ reel, music, name, busy, extra, waiting, live }: { reel: Reel; music?: boolean; name: string; busy?: boolean; extra?: ReactNode; /** voices are still being recorded */ waiting?: boolean; live?: () => (AudioBuffer | null)[] }) {
  const { toast } = useApp(), box = useRef<HTMLDivElement>(null), [big, turn] = useBig(box), ref = useRef<HTMLCanvasElement>(null), stop = useRef<((c?: boolean) => void) | null>(null), gone = useRef(false), [mode, setMode] = useState<'' | 'play' | 'rec'>(''), [ready, setReady] = useState(false), [queue, setQueue] = useState(false), [t, setT] = useState(0), [now, setNow] = useState(0), times = useMemo(() => timing(reel), [reel]), full = times[times.length - 1].t + times[times.length - 1].d, all = mode && now ? now : full, pos = Math.min(t, all);
  useEffect(() => { if (!mode && ref.current) { const x = ref.current.getContext('2d')!; draw(x, reel, times, Math.max(pos, .9)); void document.fonts?.ready.then(() => { if (!stop.current) draw(x, reel, times, Math.max(pos, .9)) }) } }, [reel, mode]);
  useEffect(() => { gone.current = false; return () => { gone.current = true; stop.current?.() } }, []);
  /** Records with the first format the browser can really write: some phones promise MP4 and then give nothing. */
  const start = async (record: boolean, kind = 0) => {
    const types = videoTypes();
    if (record && !types.length) return toast('Бұл браузер видео жаза алмайды. Chrome не Edge қолданыңыз.', true);
    const failed = () => { if (kind + 1 < types.length) void start(true, kind + 1); else toast('Видео жазылмады. Chrome-ды жаңартып не компьютерден көріңіз.', true) };
    setQueue(false); setNow(0); setReady(false); setMode(record ? 'rec' : 'play');
    try {
      const off = await play(ref.current!, reel, { from: record || pos > all - .5 ? 0 : pos, record, music, live, type: types[kind], tick: (x, n) => { setT(x); setNow(n) }, end: (file, broken) => { stop.current = null; if (gone.current) return; setMode(''); if (broken) failed(); else if (file) { save(file, `${name}.${file.type.includes('mp4') ? 'mp4' : 'webm'}`); toast('Видео жүктелді') } } });
      if (gone.current) off(); else { stop.current = off; setReady(true) }
    } catch (e) { setMode(''); if (record) failed(); else toast('Видео ашылмады: ' + (e as Error).message, true) }
  };
  // A download asked for before the voices were ready begins by itself.
  useEffect(() => { if (queue && !waiting && !mode) void start(true) }, [queue, waiting, mode]);
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return <div className={'screen' + (big ? ' zoomed' : '')} ref={box}><canvas ref={ref} width={1280} height={720} onDoubleClick={turn} /><div className="sbar"><button className="btn" disabled={mode === 'rec' || busy || (mode === 'play' && !ready)} onClick={() => mode === 'play' ? stop.current?.() : start(false)}>{mode === 'play' ? <Pause size={18} /> : <Play size={18} />}{mode === 'play' ? 'Тоқтату' : 'Ойнату'}</button><input type="range" aria-label="Уақыты" min={0} max={all} step={.1} value={pos} disabled={Boolean(mode)} onChange={e => { const x = +e.target.value; setT(x); draw(ref.current!.getContext('2d')!, reel, times, x) }} /><span>{clock(pos)} / {clock(all)}</span><button className="btn plain" onClick={turn}>{big ? <Minimize2 size={18} /> : <Maximize2 size={18} />}{big ? 'Кішірейту' : 'Үлкейту'}</button></div>
    <div className="row">{mode === 'rec' ? <button className="btn plain" onClick={() => stop.current?.()}><X size={18} />Жазуды тоқтату ({Math.round(pos / all * 100)}%)</button> : <button className="btn plain" disabled={Boolean(mode) || busy || queue} onClick={() => waiting ? setQueue(true) : start(true)}><Video size={18} />Видео жүктеу</button>}{queue && <button className="btn plain" onClick={() => { stop.current?.(); setTimeout(() => void start(true), 300) }}>Дауысты күтпей жүктеу</button>}{!mode && extra}</div>{queue && <p className="sub" role="status">Екі дауыс жазылып болған соң видео өзі жүктеле бастайды. Бұл бетті жаппаңыз.</p>}{mode === 'rec' && <p className="sub">Видео ойналып тұрып жазылады, {clock(all)} күтіңіз. Экранды өшірмеңіз, бұл бетті жаппаңыз.</p>}</div>;
}
/** Plays a lesson that is already written. The voices of the two presenters are recorded by themselves for a signed-in teacher. */
export function FilmBox({ d, voice }: { d: { title: string; scenes: Scene[] }; voice: boolean }) {
  const { status } = useApp(), [pics, setPics] = useState<Reel['pictures']>([]), [music, setMusic] = useState(true), v = useVoices(d.scenes, voice && status.ai), photos = d.scenes.map(s => s.photo).join(), done = v.all - v.left;
  useEffect(() => { let on = true; void loadPics(d.scenes.map(s => s.photo)).then(x => { if (on) setPics(x) }); return () => { on = false } }, [photos]);
  const reel = useMemo<Reel>(() => ({ title: d.title, scenes: d.scenes, pictures: pics, voices: v.voices }), [d, pics, v.voices]), said = useRef(v.voices); said.current = v.voices; const live = useCallback(() => said.current, []);
  return <><Screen reel={reel} music={music} name={d.title} waiting={v.left > 0} live={live} extra={<label className="tick"><input type="checkbox" checked={music} onChange={e => setMusic(e.target.checked)} />Фондық әуен</label>} />
    {v.left > 0 ? <div className="voicing" role="status"><p><Loader2 className="turn" size={18} />Екі диктордың дауысы жазылып жатыр: {done} / {v.all}</p><progress value={done} max={v.all} /><small>Күтпей-ақ ойната беріңіз: дайын болған дауыстар өзі қосылады, қалғаны субтитрмен шығады.</small></div> : null}
    {v.note && <Note>{v.note}</Note>}{v.bad && <Note bad>Дауыс толық жазылмады: {v.bad} Видео субтитрмен де істейді. <button className="btn plain sm" onClick={v.again}>Дауысты қайта жазу</button></Note>}
    <p className="sub">{!voice ? 'Аккаунтпен кірсеңіз, әйел мен ер адамның дауысы өзі қосылады.' : status.ai ? 'Дауыс видеомен бірге жүктеледі. Оны ЖИ оқиды.' : 'Дауыс қызметі қосылмаған, видео субтитрмен ойналады.'}</p><h2 className="libh">Сценарийі</h2><ol className="script">{d.scenes.map((s, i) => <li key={i}><b>{s.title}</b> <small>{whoOf(d.scenes, i) === 'man' ? 'Ер диктор' : 'Әйел диктор'}</small><p>{s.say}</p></li>)}</ol></>;
}
