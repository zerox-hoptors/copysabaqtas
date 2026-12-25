import { useState } from 'react';
import { localQuestion, place, PLACES } from '../kz/info';
import { kzScene } from '../three/kz';
import { Board, Start, type Geo, type Plan } from './Board';
import type { GameProps } from './flat';

const GEO: Geo = {
  ids: PLACES.map(x => x.id), label: 'Қазақстанның 3D картасы', name: id => place(id).name, ask: localQuestion, make: kzScene, under: .17,
  w: { one: 'өңір', it: 'Өңірді', to: 'өңірге', with: 'Өңірмен', many: 'өңірлерді', yours: 'өңірлеріңіз' },
  card(id, short) { const info = place(id); return <><h2>{info.name}</h2><dl>{info.centre && <div><dt>Орталығы</dt><dd>{info.centre}</dd></div>}<div><dt>Көрікті жері</dt><dd>{info.sight}</dd></div></dl><ul>{(short ? info.facts.slice(0, 1) : info.facts).map(x => <li key={x}>{x}</li>)}</ul></> },
};
const KINDS = [['trip', 'Саяхат', 'Бүркітпен ұшып, сұраққа жауап беріп, өңірлерді ашасыз.'], ['find', 'Өңірді тап', 'Аты айтылған облысты картадан көрсетесіз.'], ['look', 'Картаны зерттеу', 'Өңірді басып, мәліметін оқисыз, ғимараттардың ішіне кіресіз. Сұрақ жоқ.']] as const;
export default function Kz(p: GameProps) {
  const [plan, setPlan] = useState<Plan | null>(null), [f, setF] = useState<Plan>({ kind: 'trip', teams: 1, goal: 12, own: false });
  if (plan) return <Board {...p} geo={GEO} plan={plan} leave={() => setPlan(null)} />;
  return <Start title="Қазақстан картасы" f={f} put={x => setF({ ...f, ...x })} go={() => setPlan(f)} kinds={KINDS} goals={['Неше өңір?', [[6, '6'], [12, '12'], [20, 'Бәрі, 20']]]} own={['Өлке туралы', p.set.title]} from="Карта: © OpenStreetMap қатысушылары, Overture Maps. Су: Natural Earth. Жер бедері: Mapzen. Сызба оқу үшін жеңілдетілген." />;
}
