import { ART3D, MODES } from './list';

const ART: Record<string, string> = {
  match: 'M12 20h30M12 44h30M70 20h18M70 44h18M42 20l28 24M42 44l28-24', quiz: 'M50 8a24 24 0 1 0 .1 0M50 18v15l10 6', teams: 'M12 54V34h22v20M39 54V12h22v42M66 54V24h22v30', tug: 'M4 32h92M50 24v16M50 40l-6 8M50 40l6 8M20 22l-8 20M80 22l8 20', million: 'M10 56h18V44h18V32h18V20h18V8h10', cross: 'M10 24h80v16H10zM30 8h16v48H30zM62 24v32h16V24M46 24v16' };
const Card = ({ id, name, text, is3d, pick }: { id: string; name: string; text: string; is3d?: boolean; pick: (id: string) => void }) => <button className={is3d ? 'big3' : ''} onClick={() => pick(id)}>{is3d ? <img src={ART3D[id]} alt="" loading="lazy" width="800" height="500" /> : <svg viewBox="0 0 100 64" aria-hidden="true"><path d={ART[id]} /></svg>}<b>{name}</b><span>{text}</span></button>;
/** The menu of games: 3D first, then the flat ones. */
export const Modes = ({ pick }: { pick: (id: string) => void }) => <>{([['3D ойындар', true], ['2D ойындар', false]] as const).map(([title, deep]) => <section key={title} className="modeset"><h3>{title}</h3><div className="modes">{MODES.filter(m => m.is3d === deep).map(m => <Card key={m.id} {...m} pick={pick} />)}</div></section>)}</>;
