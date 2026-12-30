// Entry of the single-file HTML game that teachers download. Works without the internet.
import './offline.css';
import './style.css';
import './games.css';
import './tex.css';
import './tex';
import { useState } from 'react';
import { createRoot } from 'react-dom/client';
import type { GameSet } from './bank';
import { loadLang } from './lang';
import { Modes } from './games/Modes';
import { Player } from './games/Player';

const { set, mode: first } = (window as unknown as { GAME: { set: GameSet; mode: string } }).GAME;
function Offline() {
  const [mode, setMode] = useState(first);
  return mode ? <Player set={set} mode={mode} exit={() => setMode('')} /> : <main className="work solo"><h1>{set.title}</h1><p className="sub">{set.subject}. Ойынды таңдаңыз.</p><Modes pick={setMode} /></main>;
}
void loadLang().then(() => { document.title = set.title; createRoot(document.getElementById('root')!).render(<Offline />) });
