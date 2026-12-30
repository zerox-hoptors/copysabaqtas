import { lazy, Suspense, useEffect, useRef, useState, type ComponentType } from 'react';
import { ArrowLeft, Download, Maximize, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import type { GameSet } from '../bank';
import { type GameProps, Match, Quiz, Teams } from './flat';
import { Million } from './solo';
import { Tug } from './team';
import { Cross } from './words';
import { loadMaps } from '../lang';
import { beep, MODES, sound, store, wordsOf } from './list';

const Race = lazy(() => import('./deep').then(m => ({ default: m.Race }))), ArcadeGame = lazy(() => import('./deep').then(m => ({ default: m.ArcadeGame })));
/** Russian texts of the maps; the rooms inside the buildings get theirs at once. */
const names = async () => { const w = await loadMaps(); if (w) (await import('../three/inside')).rename(w.rooms); return w };
const Kz = lazy(async () => { const [m, info, w] = await Promise.all([import('./Kz'), import('../kz/info'), names()]); if (w) info.rename(w.kz); return m });
const World = lazy(async () => { const [m, info, w] = await Promise.all([import('./World'), import('../world/info'), names()]); if (w) info.rename(w.world); return m });
const FLAT: Record<string, ComponentType<GameProps>> = { match: Match, quiz: Quiz, teams: Teams, tug: Tug, million: Million, cross: Cross };
type Result = { score: number; max: number; text?: string };
export function Player({ set, mode, exit, save }: { set: GameSet; mode: string; exit: () => void; save?: (mode: string) => void }) {
  const [round, setRound] = useState(0), [res, setRes] = useState<Result | null>(null), [snd, setSnd] = useState(sound.on), box = useRef<HTMLDivElement>(null), m = MODES.find(x => x.id === mode)!;
  useEffect(() => { document.body.classList.add('playing'); return () => document.body.classList.remove('playing') }, []);
  const done = (r: Result) => { setRes(r); if (mode !== 'race') beep('win') };
  const lack = m.uses === 'questions' ? set.questions.length < 2 : m.uses === 'words' ? wordsOf(set).length < 3 : set.pairs.length < 3;
  const p = { set, done };
  const game = () => { const G = FLAT[mode]; return G ? <G {...p} key={round} />  : mode === 'map' ? <Kz {...p} key={round} /> : mode === 'world' ? <World {...p} key={round} /> : mode === 'race' ? <Race {...p} key={round} /> : <ArcadeGame {...p} key={round} id={mode} /> };
  const share = res && res.max ? res.score / res.max : 1;
  return <div className={'player' + (m.is3d ? ' is3d' : '')} ref={box}>
    <header><button className="icon" aria-label="Ойыннан шығу" onClick={exit}><ArrowLeft size={20} /></button><div><b>{m.name}</b><span>{set.title}</span></div>{save && <button className="icon" aria-label="Осы ойынды HTML файл қылып жүктеу" title="HTML жүктеу" onClick={() => save(mode)}><Download size={20} /></button>}<button className="icon" aria-label={snd ? 'Дыбысты өшіру' : 'Дыбысты қосу'} onClick={() => { sound.on = !snd; store.set('sound', snd ? '0' : '1'); setSnd(!snd) }}>{snd ? <Volume2 size={20} /> : <VolumeX size={20} />}</button><button className="icon" aria-label="Толық экран" onClick={() => document.fullscreenElement ? document.exitFullscreen() : box.current?.requestFullscreen?.().catch(() => {})}><Maximize size={20} /></button></header>
    <main>{lack ? <div className="setup"><h2>Бұл жинақ сәйкес келмейді</h2><p>{m.uses === 'questions' ? 'Кемінде 2 сұрақ керек.' : m.uses === 'words' ? 'Бұл ойынға бір сөзден тұратын кемінде 3 ұғым керек.' : 'Кемінде 3 жұп керек.'}</p><button className="btn" onClick={exit}>Басқа ойын таңдау</button></div>
      : res ? <div className="setup result"><Trophy size={64} /><h2>{share >= .8 ? 'Өте жақсы!' : share >= .5 ? 'Жақсы нәтиже' : 'Тағы бір рет қайталайық'}</h2>{res.max > 0 && <p className="big">{res.score} / {res.max}</p>}{res.text && <p>{res.text}</p>}<div className="row"><button className="btn" onClick={() => { setRes(null); setRound(round + 1) }}><RotateCcw size={18} />Қайта ойнау</button><button className="btn plain" onClick={exit}>Басқа ойын</button></div></div>
        : <Suspense fallback={<p className="spin" role="status">3D дүние жүктелуде…</p>}>{game()}</Suspense>}</main></div>;
}
