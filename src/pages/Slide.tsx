/** @jsxImportSource react */
// A slide arrives in the language of the site; only the few words written here are translated on the spot.
import type { CSSProperties, ReactNode } from 'react';
import { STAGES, type Slide } from '../../shared/lesson.js';
import { FACES, FOUR, LEVELS, size, themeOf } from '../slides';
import { say } from '../lang';
import '../slide.css';

const at = (f: number): CSSProperties => ({ fontSize: f + 'cqw' });
/** The drawing beside the text. It is our own SVG: words inside it are escaped where they are drawn. */
const Art = ({ svg }: { svg?: string }) => <svg className="art" viewBox="0 0 560 560" preserveAspectRatio="xMidYMid slice" aria-hidden="true" dangerouslySetInnerHTML={{ __html: svg || '' }} />;
/** One slide in proportions 16:9: a white sheet, a drawing on one side and few words in large letters. All sizes follow the width of the slide, so the preview, the board and PowerPoint look alike. */
export function SlideView({ slide: s, subject, open }: { slide: Slide; subject: string; open?: boolean }) {
  const t = themeOf(subject), level = s.level?.[0] || '', text = s.text || '', stage = say(STAGES[s.stage][0]), shown = open && s.answer ? s.answer : '';
  const look = { '--deep': '#' + t.deep, '--main': '#' + t.main, '--pale': '#' + t.pale, '--spark': '#' + t.spark } as CSSProperties, box = (kind: string, body: ReactNode) => <div className={'slide s-' + kind} style={look}>{body}</div>;
  // The drawing stands on the right; every second idea has it on the left, so that the pages do not look the same.
  const pair = (body: ReactNode) => box(s.kind + (s.kind === 'goals' || (s.kind === 'point' && s.n! % 2) ? ' turned' : ''), <><div className="words">{body}</div><Art svg={s.art} /></>);
  const right = shown && <p className="sans" style={at(size(shown, s.kind === 'task' && !s.art ? 80 : 38, s.kind === 'task' && !s.art ? 11 : 16, 2.7))}><b>{say('Жауабы')}</b>{shown}</p>;
  if (s.kind === 'title') return pair(<><small className="lab">{s.text}{s.sub && ' · ' + s.sub}</small><h2 style={at(size(s.title, 40, 32, 6.2))}>{s.title}</h2></>);
  if (s.kind === 'goals') return pair(<><small className="lab">{stage}</small><h2 style={at(4.4)}>{s.title}</h2><ul className="dots">{s.items!.map((x, i) => <li key={i} style={at(size(x, 36, 32 / s.items!.length, 2.7))}>{x}</li>)}</ul></>);
  if (s.kind === 'hook') return pair(<><small className="lab">{s.title}</small><h2 style={at(size(text, 40, shown ? 20 : 38, 4.8))}>{text}</h2>{right}</>);
  if (s.kind === 'group') return pair(<><small className="lab">{stage}</small>{s.title !== stage && <h2 style={at(size(s.title, 39, 9, 4))}>{s.title}</h2>}<p className="say" style={at(size(text, 40, shown ? 18 : 33, 2.8, 1.5))}>{text}</p>{right}</>);
  if (s.kind === 'point') {
    const more = (s.ex ? 13 : 0) + (s.pill ? 7 : 0);
    return pair(<><small className="lab">{stage}</small><h2 style={at(size(s.title, 39, 15, 4.8))}>{s.title}</h2><p className="say" style={at(size(text, 40, 30 - more, 2.7))}>{text}</p>{s.pill && <b className="pill">{s.pill}</b>}{s.ex && <p className="sex" style={at(size(s.ex, 36, 9, 2.2))}><b>{say('Мысал')}</b>{s.ex}</p>}</>);
  }
  if (s.kind === 'exit') return pair(<><small className="lab">{stage}</small><h2 style={at(size(text, 40, 17, 3.6))}>{text}</h2><ul className="faces">{FACES.map((f, i) => <li key={f}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" /><path d={['M7 14q5 5 10 0', 'M7 15.5h10', 'M7 17q5-5 10 0'][i]} /><path className="eye" d="M8.5 9.5h0M15.5 9.5h0" /></svg>{say(f)}</li>)}</ul>{s.home && <p className="sex" style={at(size(s.home, 37, 15, 2.3))}><b>{say('Үй тапсырмасы')}</b>{s.home}</p>}</>);
  const head = <><small className="lab">{stage}</small><h2>{s.title}</h2></>;
  if (s.kind === 'map') return box('map', <>{head}<ol>{s.items!.map((x, i) => <li key={x}><b>{i + 1}</b><span style={at(size(x, 82 / s.items!.length - 4, 18, 3.6))}>{x}</span></li>)}</ol></>);
  if (s.kind === 'terms') return box('terms', <>{head}<dl className={s.terms!.length > 4 ? 'three' : ''}>{s.terms!.map(x => { const w = s.terms!.length > 4 ? 25 : 40; return <div key={x[0]}><dt style={at(size(x[0], w, 5, 3.2))}>{x[0]}</dt><dd style={at(size(x[1], w, 9, 2.8))}>{x[1]}</dd></div> })}</dl></>);
  if (s.kind === 'quiz') return box('quiz', <><small className="lab spark">{s.title}</small><h2 style={at(size(s.q!.q, 86, open && s.q!.why ? 9 : 11, 3.9))}>{s.q!.q}</h2><ol className={open ? 'open' : ''}>{s.q!.options.map((o, i) => <li key={i} className={open && i === s.q!.answer ? 'right' : ''} style={at(size(o, 33, 8, 2.9))}><b style={{ background: '#' + FOUR[i] }}>{'ABCD'[i]}</b><span>{o}</span></li>)}</ol>{open && s.q!.why && <p className="sans">{s.q!.why}</p>}</>);
  const mark = <small className="lab level" style={{ background: '#' + LEVELS[level] }}><b>{level}</b>{s.level!.slice(2)} · {s.title}</small>;
  // A long task takes the whole sheet, a short one leaves room for a drawing.
  return s.art ? pair(<>{mark}<h2 style={at(size(text, 40, shown ? 24 : 38, 4, 1.5))}>{text}</h2>{right}</>) : box('task wide', <>{mark}<h2 style={at(size(text, 86, shown ? 23 : 38, 4.4, 1.5))}>{text}</h2>{right}</>);
}
