import { useMemo, useState } from 'react';
import { area, COUNTRIES, country, flagStyle, PARTS, people, worldQuestion } from '../world/info';
import { worldScene } from '../three/world';
import { Board, Pick, Start, type Geo, type Plan } from './Board';
import type { GameProps } from './flat';

const Flag = ({ id, name }: { id: string; name?: string }) => <i className="flag" role="img" aria-label={name || 'Ту'} style={flagStyle(id)} />;
const KINDS = [['trip', 'Саяхат', 'Бүркітпен елден елге ұшып, сұраққа жауап беріп, елдерді ашасыз.'], ['find', 'Елді тап', 'Аты айтылған елді глобустан көрсетесіз.'], ['look', 'Картаны зерттеу', 'Елді басып, туын, астанасын оқисыз, әйгілі ғимараттардың ішіне кіресіз. Сұрақ жоқ.']] as const;
function geoOf(part: string): Geo {
  const ids = COUNTRIES.filter(c => part === 'all' || c.part === part).map(c => c.id), play = new Set(ids);
  return {
    ids, label: 'Әлемнің 3D глобусы', name: id => country(id).name, ask: worldQuestion, under: .27, make: (c, on) => worldScene(c, on, play, part), parts: part === 'all' ? PARTS : undefined,
    w: { one: 'ел', it: 'Елді', to: 'елге', with: 'Елмен', many: 'елдерді', yours: 'елдеріңіз' },
    show: o => o.startsWith('flag:') ? <Flag id={o.slice(5)} /> : o,
    card(id, short) {
      const c = country(id), near = c.near.map(country).filter(Boolean).map(x => x.name), rows: [string, string][] = [['Астанасы', c.capital], ['Орны', PARTS[c.part]], ['Халқы', people(c.people)], ['Ауданы', area(c.km)], ['Ақшасы', c.money], ['Тілі', c.tongue], ['Көршілері', near.length ? near.join(', ') : 'құрлықта шекарасы жоқ']];
      return <><div className="wtop"><Flag id={id} name={`${c.name} туы`} /><h2>{c.name}</h2></div><dl>{(short ? rows.slice(0, 3) : rows).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><p className="wfact">{c.fact}</p></>;
    },
  };
}
export default function World(p: GameProps) {
  const [plan, setPlan] = useState<Plan | null>(null), [part, setPart] = useState('all'), [f, setF] = useState<Plan>({ kind: 'trip', teams: 1, goal: 12, own: false }), geo = useMemo(() => geoOf(part), [part]), n = geo.ids.length;
  if (plan) return <Board {...p} geo={geo} plan={plan} leave={() => setPlan(null)} />;
  const goals = [6, 12, 20].filter(x => x < n).map(x => [x, String(x)] as [number, string]); goals.push([n, `Бәрі, ${n}`]);
  const goal = goals.some(g => g[0] === f.goal) ? f.goal : n;
  return <Start title="Әлем картасы" f={{ ...f, goal }} put={x => setF({ ...f, goal, ...x })} go={() => setPlan({ ...f, goal })} kinds={KINDS} goals={['Неше ел?', goals]} own={['Елдер туралы', p.set.title]} from="195 ел: БҰҰ-ға мүше 193 ел, Ватикан және Палестина. Шекара: Natural Earth. Жер суреті: NASA Blue Marble. Мәлімет: mledoze/countries (ODbL). Тулар: flag-icons. Сызба оқу үшін жеңілдетілген, халық саны шамамен.">
    <Pick label="Қай жерде?" value={part} set={setPart} items={[['all', 'Бүкіл әлем'], ...Object.entries(PARTS)]} /></Start>;
}
