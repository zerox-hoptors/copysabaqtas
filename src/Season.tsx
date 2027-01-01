import { useLayoutEffect, useState, type CSSProperties } from 'react';
import { call, useApp, type Status } from './api';
import { choiceOf, seasonNow, SEASONS, USUAL, type Choice, type Season as Name } from '../shared/season.js';
import './season.css';

/** What was chosen last time, so that the page opens in its season at once. */
export const keptSeason = (): Choice => { try { return choiceOf(JSON.parse(localStorage.getItem('season') || 'null')) || USUAL } catch { return USUAL } };
export const keepSeason = (s: Status) => { try { if (s.season) localStorage.setItem('season', JSON.stringify(s.season)) } catch { /* private window */ } };
/** Lessons, tests, laboratories, games and the pages of pupils stay as they are: nothing should move beside the work. */
const CALM = new Set(['login', 'register', 'forgot', 'join', 'q', 'h', 'arena', 'board', 'pult', 'code', 'pass', 'signed', 'quest', 'live', 'lesson', 'lab', 'ubt', 'olymp', 'chat']);
export const useSeason = () => seasonNow(useApp().status.season);

const some = (n: number) => Array.from({ length: n }, (_, i) => {
  const r = (k: number) => { const x = Math.sin((i + 1) * 127.1 + k * 311.7) * 43758.5; return x - Math.floor(x) };
  return { '--x': ((i + r(1)) / n * 100).toFixed(1) + '%', '--s': (.65 + r(2) * .6).toFixed(2), '--t': (13 + r(3) * 11).toFixed(1) + 's', '--d': (-24 * r(4)).toFixed(1) + 's', '--a': (r(5) * 90 - 45).toFixed(0) + 'px', '--b': (r(6) * 120 - 60).toFixed(0) + 'px', '--r': (r(7) * 720 - 360).toFixed(0) + 'deg' } as CSSProperties;
});
const weak = () => ((navigator as { deviceMemory?: number }).deviceMemory ?? 8) <= 2;
/** Falling things, the ground and what stands on it. Everything lies under the words and takes no clicks. */
function Scenery({ land }: { land?: boolean }) {
  const { move } = useApp().status.season || USUAL, [parts] = useState(() => some((innerWidth < 821 ? 18 : 36) / (weak() ? 2 : 1)));
  return <><span className={`season top${land ? ' land' : ''}${move ? '' : ' still'}`} aria-hidden="true"><i className="sky" /></span>
    <span className={`season${land ? ' land' : ''}${move ? '' : ' still'}`} aria-hidden="true">{parts.map((p, i) => <b key={i} className={'k' + i % 3} style={p} />)}<i className="fly" /><span className="pile"><i className="prop" /><i className="ground" /></span></span></>;
}
/** Inside the first screen of the site. */
export const SeasonHero = () => useSeason() ? <Scenery land /> : null;
/** Behind the pages of the cabinet. */
export function Season({ page }: { page: string }) {
  const name = useSeason(), on = Boolean(name) && !CALM.has(page);
  useLayoutEffect(() => { const d = document.documentElement.dataset; if (on) { d.season = name; d.place = page ? 'in' : 'land' } else { delete d.season; delete d.place } }, [on, name, page]);
  return on && page ? <Scenery /> : null;
}

const SHOTS = import.meta.glob<string>('./assets/season/*-shot.webp', { eager: true, query: '?url', import: 'default' });
/** The administrator's choice. */
export function SeasonBox() {
  const { status, reload, toast } = useApp(), s = status.season || USUAL, now = seasonNow(s), [busy, setBusy] = useState(false);
  const pick = async (c: Partial<Choice>) => { setBusy(true); try { await call('POST', 'desk/season', { ...s, ...c }); await reload(); toast('Маусым сақталды.') } catch (x) { toast((x as Error).message, true) } setBusy(false) };
  return <section className="seasons"><h2>Сайттың маусымы</h2><p className="sub">Таңдағаныңызды бәрі сайтты келесі ашқанда көреді.</p>
    <div className="row"><button className="chip" aria-pressed={s.mode === 'auto'} disabled={busy} onClick={() => pick({ mode: 'auto' })}>Күнтізбемен өзі ауысады</button><button className="chip" aria-pressed={s.mode === 'off'} disabled={busy} onClick={() => pick({ mode: 'off' })}>Маусымсыз, жай түрі</button></div>
    <ul>{(Object.keys(SEASONS) as Name[]).map(k => <li key={k}><button aria-pressed={s.mode === k} disabled={busy} onClick={() => pick({ mode: k })}><img src={SHOTS[`./assets/season/${k}-shot.webp`]} alt="" width="480" height="300" loading="lazy" /><b>{SEASONS[k]}</b>{now === k && <span>қазір тұр</span>}</button></li>)}</ul>
    <label className="check"><input type="checkbox" checked={s.move} disabled={busy} onChange={e => pick({ move: e.target.checked })} />Қар, жапырақ, гүл қозғалып тұрсын</label></section>;
}
