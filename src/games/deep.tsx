import { useEffect, useMemo, useRef, useState } from 'react';
import { shuffle, type Question } from '../bank';
import { archeryScene, asykScene, eagleScene, LETTERS, raceScene, TRACK, type Arcade } from '../three/games';
import { balloonScene, basketScene, bridgeScene, chestScene, penaltyScene, spaceScene, towerScene } from '../three/more';
import type { GameProps } from './flat';
import { beep } from './list';

const NoGl = () => <p className="note bad nogl">Бұл құрылғыда 3D графика (WebGL) қосылмаған. Браузерді жаңартыңыз немесе 2D ойындарды таңдаңыз.</p>;
function useKeys(f: (i: number) => void) {
  const ref = useRef(f); ref.current = f;
  useEffect(() => { const k = (e: KeyboardEvent) => { const i = ['1', '2', '3', '4'].indexOf(e.key); if (i >= 0) ref.current(i) }; addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, []);
}
const Options = ({ q, picked, choose }: { q: Question; picked: number | null; choose: (i: number) => void }) => <div className="answers">{q.options.map((o, i) => <button key={o} disabled={picked !== null && i !== q.answer && i !== picked} className={'a' + i + (picked === null ? '' : i === q.answer ? ' right' : i === picked ? ' wrong' : ' dim')} onClick={() => choose(i)}><b>{LETTERS[i]}</b>{o}</button>)}</div>;

const HINT: Record<string, string> = {
  eagle: 'Тінтуірмен не саусақпен бағыттаңыз. 1–4 пернесі керекті шеңберге бірден апарады.',
  asyk: 'Асықты көздеп, жіберіңіз. 1–4 пернесі де атады.',
  archery: 'Жамбыны көздеп, басыңыз. 1–4 пернесі де атады.',
  penalty: 'Доп баратын бұрышты түртіңіз не жауапты басыңыз.', basket: 'Себетті түртіңіз не жауапты басыңыз.', space: 'Астероидты түртіңіз не жауапты басыңыз.',
  balloon: 'Дұрыс шарды түртіңіз не жауапты басыңыз.', bridge: 'Секіретін тасты түртіңіз не жауапты басыңыз.', chest: 'Сандықты түртіңіз не жауапты басыңыз.', tower: 'Кірпішті түртіңіз не жауапты басыңыз.' };
const SCENES = { eagle: eagleScene, asyk: asykScene, archery: archeryScene, penalty: penaltyScene, basket: basketScene, space: spaceScene, balloon: balloonScene, bridge: bridgeScene, chest: chestScene, tower: towerScene };
export function ArcadeGame({ set, done, id }: GameProps & { id: string }) {
  const list = useMemo(() => shuffle(set.questions).slice(0, 12), [set]), canvas = useRef<HTMLCanvasElement>(null), scene = useRef<Arcade>(undefined);
  const [n, setN] = useState(0), [picked, setPicked] = useState<number | null>(null), [bad, setBad] = useState(false), hits = useRef(0), q = list[n];
  const pickRef = useRef<(i: number) => void>(() => {});
  pickRef.current = i => { if (picked !== null) return; setPicked(i); const ok = i === q.answer; if (ok) hits.current++; beep(ok ? 'good' : 'bad'); scene.current?.result(i, q.answer) };
  useEffect(() => {
    try { scene.current = SCENES[id as keyof typeof SCENES](canvas.current!, i => pickRef.current(i)) } catch (e) { console.error(e); setBad(true); return }
    return () => scene.current?.dispose();
  }, [id]);
  useEffect(() => { scene.current?.next() }, [n]);
  const choose = (i: number) => { if (picked === null) scene.current?.choose(i) };
  useKeys(choose);
  if (bad) return <NoGl />;
  return <div className="deep"><canvas ref={canvas} key={id} aria-label="3D ойын алаңы" /><div className="hud top"><p>{n + 1} / {list.length} · Дұрыс: {hits.current}</p><h2>{q.q}</h2></div>
    <div className="hud low"><Options q={q} picked={picked} choose={choose} />{picked === null ? <p className="hint">{HINT[id]}</p> : <div className="why" role="status"><p><b>{picked === q.answer ? 'Дұрыс!' : 'Қате.'}</b> {q.why}</p><button className="btn" autoFocus onClick={() => { if (n + 1 === list.length) done({ score: hits.current, max: list.length }); else { setN(n + 1); setPicked(null) } }}>{n + 1 === list.length ? 'Нәтиже' : 'Келесі'}</button></div>}</div></div>;
}

const NAMES = ['Қызыл', 'Көк', 'Жасыл', 'Сары'];
export function Race({ set, done }: GameProps) {
  const [teams, setTeams] = useState(0); // 0 = not chosen, 1 = against the computer
  if (!teams) return <div className="setup"><h2>Кім жарысады?</h2><p>Жалғыз ойнасаңыз, үш қарсылас өздігінен шабады. Топпен ойнасаңыз, сұраққа кезекпен жауап бересіздер.</p><div className="row">{[1, 2, 3, 4].map(i => <button key={i} className={'btn' + (i > 1 ? ' plain' : '')} onClick={() => setTeams(i)}>{i === 1 ? 'Жалғыз' : `${i} топ`}</button>)}</div></div>;
  return <Track set={set} done={done} teams={teams} />;
}
function Track({ set, done, teams }: GameProps & { teams: number }) {
  const solo = teams === 1, count = solo ? 4 : teams, STEPS = solo ? Math.min(8, Math.max(5, set.questions.length)) : 5;
  const [deck, setDeck] = useState(() => shuffle(set.questions)), [n, setN] = useState(0), [turn, setTurn] = useState(0), [picked, setPicked] = useState<number | null>(null), [bad, setBad] = useState(false);
  const [pos, setPos] = useState<number[]>(() => Array(count).fill(0)), canvas = useRef<HTMLCanvasElement>(null), scene = useRef<ReturnType<typeof raceScene>>(undefined), hits = useRef(0), asked = useRef(0), over = useRef(false), q = deck[n];
  useEffect(() => { try { scene.current = raceScene(canvas.current!, count) } catch (e) { console.error(e); setBad(true); return } return () => scene.current?.dispose() }, [count]);
  useEffect(() => {
    pos.forEach((p, i) => scene.current?.move(i, Math.min(1, p) * TRACK + (p >= 1 ? 6 : 0)));
    const w = pos.findIndex(p => p >= 1);
    if (w >= 0 && !over.current) {
      over.current = true;
      setTimeout(() => beep('win'), 2200);
      setTimeout(() => done({ score: hits.current, max: asked.current, text: solo ? (w === 0 ? 'Сіздің атыңыз мәреге бірінші жетті!' : `${NAMES[w]} ат озып кетті. Қайта жарысып көріңіз.`) : `Жеңімпаз: ${NAMES[w]} топ` }), 4200);
    }
  }, [pos]);
  // Rivals keep moving at their own pace while you think.
  useEffect(() => {
    if (!solo) return;
    const pace = shuffle([.0088, .0074, .006]);
    const t = setInterval(() => { if (!over.current) setPos(p => p.map((x, i) => i ? x + pace[i - 1] * (.4 + Math.random() * 1.2) : x)) }, 900);
    return () => clearInterval(t);
  }, [solo]);
  useEffect(() => { scene.current?.watch(solo ? 0 : turn) }, [turn]);
  const choose = (i: number) => {
    if (picked !== null || over.current) return;
    setPicked(i); asked.current++;
    const ok = i === q.answer; beep(ok ? 'good' : 'bad');
    if (ok) { hits.current++; setPos(p => p.map((x, k) => k === (solo ? 0 : turn) ? x + 1 / STEPS + 1e-6 : x)) }
  };
  const next = () => { setPicked(null); if (!solo) setTurn((turn + 1) % count); if (n + 1 === deck.length) { setDeck(shuffle(deck)); setN(0) } else setN(n + 1) };
  useKeys(choose);
  if (bad) return <NoGl />;
  const finished = pos.some(p => p >= 1);
  return <div className="deep"><canvas ref={canvas} aria-label="3D ат жарысы" /><div className="hud top"><div className="lanes">{pos.map((p, i) => <div key={i} className={!solo && i === turn ? 'on' : ''}><span>{solo && i === 0 ? 'Сіз' : NAMES[i]}</span><i><u className={'r' + i} style={{ width: Math.min(1, p) * 100 + '%' }} /></i></div>)}</div>{!finished && <h2>{!solo && <em>{NAMES[turn]} топ: </em>}{q.q}</h2>}</div>
    {!finished && <div className="hud low"><Options q={q} picked={picked} choose={choose} />{picked !== null && <div className="why" role="status"><p><b>{picked === q.answer ? 'Дұрыс, шаптық!' : 'Қате, ат орнында қалды.'}</b> {q.why}</p><button className="btn" autoFocus onClick={next}>Келесі</button></div>}</div>}</div>;
}
