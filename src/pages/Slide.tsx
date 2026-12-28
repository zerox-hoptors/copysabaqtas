import type { CSSProperties } from 'react';
import { STAGES, type Slide } from '../../shared/lesson.js';
import { subjectArt } from '../art';
import { FACES, FOUR, LEVELS, size, themeOf } from '../slides';
import '../slide.css';

const at = (f: number): CSSProperties => ({ fontSize: f + 'cqw' });
/** One slide in proportions 16:9. All sizes follow the width of the slide, so the preview, the board and PowerPoint look alike. */
export function SlideView({ slide: s, subject, open }: { slide: Slide; subject: string; open?: boolean }) {
  const t = themeOf(subject), level = s.level?.[0] || '', side = level ? LEVELS[level] : t.deep, text = s.text || '', art = <img src={subjectArt(subject)} alt="" />;
  const look = { '--deep': '#' + t.deep, '--main': '#' + t.main, '--pale': '#' + t.pale, '--spark': '#' + t.spark, '--side': '#' + side } as CSSProperties, box = (kind: string, body: React.ReactNode) => <div className={'slide s-' + kind} style={look}>{body}</div>;
  if (s.kind === 'title') return box('title', <><div><p>{s.text}</p><h2 style={at(size(s.title, 46, 24, 6))}>{s.title}</h2>{s.sub && <small>{s.sub}</small>}</div>{art}</>);
  if (s.kind === 'hook') return box('hook', <><i aria-hidden="true">?</i><header>{s.title}</header><div><p style={at(size(text, 74, open ? 20 : 30, 5.4))}>{text}</p>{open && s.answer && <p className="sans" style={at(size(s.answer, 68, 10, 2.8))}>{s.answer}</p>}</div></>);
  if (s.kind === 'map') return box('map', <><header>{STAGES[s.stage][0]}</header><h2>{s.title}</h2><ol>{s.items!.map((x, i) => <li key={x}><b>{i + 1}</b><span style={at(size(x, 82 / s.items!.length - 4, 15, 3))}>{x}</span></li>)}</ol></>);
  if (s.kind === 'cards') { const n = s.cards!.length, w = (90 - 2 * (n - 1)) / n - 4.4; return box('cards', <><h2>{s.title}</h2><ol>{s.cards!.map((c, i) => <li key={i}><b>{i + 1}</b><h3 style={at(size(c.h, w, 7.6, 2.9))}>{c.h}</h3><p style={at(size(c.t, w, c.ex ? 13 : 22, 2.7))}>{c.t}</p>{c.ex && <p className="cex" style={at(size(c.ex, w - 1, 7, 2.3))}>{c.ex}</p>}</li>)}</ol></>) }
  if (s.kind === 'terms') return box('terms', <><h2>{s.title}</h2><dl className={s.terms!.length > 4 ? 'three' : ''}>{s.terms!.map(x => { const w = s.terms!.length > 4 ? 25 : 40; return <div key={x[0]}><dt style={at(size(x[0], w, 6, 2.7))}>{x[0]}</dt><dd style={at(size(x[1], w, 9.5, 2.3))}>{x[1]}</dd></div> })}</dl></>);
  if (s.kind === 'quiz') return box('quiz', <><header>{STAGES[s.stage][0]}<b>{s.title}</b></header><p className="qq" style={at(size(s.q!.q, 82, open && s.q!.why ? 9 : 12, 4))}>{s.q!.q}</p><ol className={open ? 'open' : ''}>{s.q!.options.map((o, i) => <li key={i} className={open && i === s.q!.answer ? 'right' : ''} style={{ background: '#' + FOUR[i], ...at(size(o, 34, 8, 3)) }}><b style={{ color: '#' + FOUR[i] }}>{'ABCD'[i]}</b><span>{o}</span></li>)}</ol>{open && s.q!.why && <p className="sans">{s.q!.why}</p>}</>);
  // The other slides have a coloured side with the name and a wide field for the text.
  const shown = open && s.answer, room = (shown ? 23 : 43) - (s.home ? 17 : 0), wide = 57, tall = s.ex ? room - 15 : room;
  return box(s.kind, <><aside>{level ? <b className="big">{level}</b> : s.n ? <b className="num">{s.n}</b> : null}<h2 style={at(size(level ? `${s.title}` : s.title, 23, level ? 8 : 17, 3.9))}>{s.title}</h2><small>{s.level || STAGES[s.stage][0]}</small>{!level && art}</aside>
    <div className="field">{s.items ? <ol className="aims">{s.items.map((x, i) => <li key={i}><b>{i + 1}</b><span style={at(size(x, 50, 38 / s.items!.length, 3))}>{x}</span></li>)}</ol>
      : s.tiles ? <ul className="tiles">{s.tiles.map(x => <li key={x} style={at(size(x, s.tiles!.length > 4 ? 14 : 23, 6, 3))}>{x}</li>)}</ul>
        : s.flow ? <ol className="flow">{s.flow.map((x, i) => <li key={i} style={at(size(x, 54, 5, 2.9))}>{x}</li>)}</ol>
          : <p className="stext" style={at(size(text, wide, tall, s.kind === 'exit' ? 3.4 : 4))}>{text}</p>}
      {s.ex && <p className="sex" style={at(size(s.ex, 50, 9, 2.9))}><b>Мысал</b>{s.ex}</p>}
      {s.kind === 'exit' && <ul className="faces">{FACES.map((f, i) => <li key={f}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" /><path d={['M7 14q5 5 10 0', 'M7 15.5h10', 'M7 17q5-5 10 0'][i]} /><path className="eye" d="M8.5 9.5h0M15.5 9.5h0" /></svg>{f}</li>)}</ul>}
      {s.home && <p className="shome" style={at(size(s.home, 53, 9, 2.5))}><b>Үй тапсырмасы</b>{s.home}</p>}
      {shown && <p className="sans" style={at(size(s.answer!, 53, 15, 2.7))}><b>Жауабы</b>{s.answer}</p>}</div></>);
}
