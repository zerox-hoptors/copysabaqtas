import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Loader2, Mic, Pause, Play, Video, X } from 'lucide-react';
import { call, useApp } from '../api';
import { save } from '../export';
import { decode, draw, play, timing, videoType, type Reel, type Scene } from '../media/film';
import { steady } from '../media/steady';
import { Note } from '../ui';

const loadPics = (list: (string | undefined)[]) => Promise.all(list.map(p => p ? new Promise<HTMLImageElement | null>(ok => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = p }) : null));
function Screen({ reel, music, name, busy, extra }: { reel: Reel; music?: boolean; name: string; busy?: boolean; extra?: ReactNode }) {
  const { toast } = useApp(), ref = useRef<HTMLCanvasElement>(null), stop = useRef<((c?: boolean) => void) | null>(null), [mode, setMode] = useState<'' | 'play' | 'rec'>(''), [t, setT] = useState(0), times = useMemo(() => timing(reel), [reel]), all = times[times.length - 1].t + times[times.length - 1].d, pos = Math.min(t, all);
  useEffect(() => { if (!mode && ref.current) { const x = ref.current.getContext('2d')!; draw(x, reel, times, Math.max(pos, .9)); void document.fonts?.ready.then(() => { if (!stop.current) draw(x, reel, times, Math.max(pos, .9)) }) } }, [reel, mode]);
  useEffect(() => () => stop.current?.(), []);
  const start = async (record: boolean) => {
    if (record && !videoType()) return toast('Бұл браузер видео жаза алмайды. Компьютердегі Chrome не Edge қолданыңыз.', true);
    setMode(record ? 'rec' : 'play');
    try { stop.current = await play(ref.current!, reel, { from: record || pos > all - .5 ? 0 : pos, record, music, tick: x => setT(x), end: file => { stop.current = null; setMode(''); if (file?.size) { save(file, `${name}.${file.type.includes('mp4') ? 'mp4' : 'webm'}`); toast('Видео жүктелді') } } }) } catch (e) { setMode(''); toast('Видео ашылмады: ' + (e as Error).message, true) }
  };
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  return <div className="screen"><canvas ref={ref} width={1280} height={720} /><div className="sbar"><button className="btn" disabled={mode === 'rec' || busy} onClick={() => mode === 'play' ? stop.current?.() : start(false)}>{mode === 'play' ? <Pause size={18} /> : <Play size={18} />}{mode === 'play' ? 'Тоқтату' : 'Ойнату'}</button><input type="range" aria-label="Уақыты" min={0} max={all} step={.1} value={pos} disabled={Boolean(mode)} onChange={e => { const x = +e.target.value; setT(x); draw(ref.current!.getContext('2d')!, reel, times, x) }} /><span>{clock(pos)} / {clock(all)}</span></div>
    <div className="row">{mode === 'rec' ? <button className="btn plain" onClick={() => stop.current?.()}><X size={18} />Жазуды тоқтату ({Math.round(pos / all * 100)}%)</button> : <button className="btn plain" disabled={Boolean(mode) || busy} onClick={() => start(true)}><Video size={18} />Видео жүктеу</button>}{!mode && extra}</div>{mode === 'rec' && <p className="sub">Видео ойналып тұрып жазылады, {clock(all)} күтіңіз. Бұл бетті жаппаңыз.</p>}</div>;
}
/** Plays a lesson that is already written; `voice` lets a signed-in teacher add the reader. */
export function FilmBox({ d, voice }: { d: { title: string; scenes: Scene[] }; voice: boolean }) {
  const { status, toast } = useApp(), [pics, setPics] = useState<Reel['pictures']>([]), [voices, setVoices] = useState<(AudioBuffer | null)[]>([]), [who, setWho] = useState('woman'), [music, setMusic] = useState(true), [left, setLeft] = useState(0), [wait, setWait] = useState(''), alive = useRef(true), photos = d.scenes.map(s => s.photo).join(), says = d.scenes.map(s => s.say).join('\n');
  useEffect(() => { let on = true; void loadPics(d.scenes.map(s => s.photo)).then(x => { if (on) setPics(x) }); return () => { on = false } }, [photos]);
  useEffect(() => setVoices([]), [says]);
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, []);
  const reel = useMemo<Reel>(() => ({ title: d.title, scenes: d.scenes, pictures: pics, voices }), [d, pics, voices]), have = voices.filter(Boolean).length;
  const speak = async () => {
    const out: (AudioBuffer | null)[] = have === d.scenes.length ? [] : [...voices];
    const jobs = d.scenes.map((_, i) => i).filter(i => !out[i]); setLeft(jobs.length);
    const work = async () => { for (let i = jobs.shift(); i !== undefined; i = jobs.shift()) { const r = await steady(() => call<{ audio: string }>('POST', 'speech', { text: d.scenes[i].say, voice: who }), setWait, () => alive.current); if (!alive.current) return; out[i] = await decode(r.audio); setVoices(Array.from({ length: d.scenes.length }, (_, k) => out[k] || null)); setLeft(n => n - 1) } };
    try { await Promise.all([work(), work(), work()]); if (alive.current) toast('Дауыс дайын') } catch (e) { toast('Дауыс шықпады: ' + (e as Error).message + ' Видео субтитрмен де істейді.', true) }
    setLeft(0);
  };
  return <><Screen reel={reel} music={music} name={d.title} busy={left > 0} extra={<><select aria-label="Диктор" value={who} onChange={e => setWho(e.target.value)}><option value="woman">Әйел дауысы</option><option value="man">Ер дауысы</option></select><button className="btn plain" disabled={left > 0 || !status.ai || !voice} title={!voice ? 'Аккаунтпен кірсеңіз ашылады' : undefined} onClick={speak}>{left ? <Loader2 className="turn" size={18} /> : <Mic size={18} />}{left ? `Дауыс жазылуда, қалғаны ${left}` : have ? 'Дауысын жаңарту' : 'Дауыс қосу'}</button><label className="tick"><input type="checkbox" checked={music} onChange={e => setMusic(e.target.checked)} />Фондық әуен</label></>} />
    {wait && <Note>{wait}</Note>}<p className="sub">Дауыс осы бет ашық тұрғанда сақталады, сондықтан қосқан соң видеоны бірден жүктеп алыңыз.</p><h2 className="libh">Сценарийі</h2><ol className="script">{d.scenes.map((s, i) => <li key={i}><b>{s.title}</b><p>{s.say}</p></li>)}</ol></>;
}
