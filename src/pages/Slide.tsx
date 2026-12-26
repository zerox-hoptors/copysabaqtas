import { STAGES, type Slide } from '../../shared/lesson.js';
import { subjectArt } from '../art';

/** Letters shrink with the length of the text, so nothing falls off the board. */
const fit = (s: string, wide = 1) => { const n = (s.length + (s.split('\n').length - 1) * 34) / wide; return n < 60 ? 4.8 : n < 100 ? 4.2 : n < 170 ? 3.5 : n < 280 ? 2.75 : n < 430 ? 2.2 : n < 620 ? 1.85 : 1.55 };
const MARK: Record<string, string> = { hook: '?', terms: 'Aa', group: '👥', task: '✎', exit: '🎯' };
/** One slide in proportions 16:9. All sizes follow the width of the slide, so the preview and the board look alike. */
export function SlideView({ slide: s, subject, open }: { slide: Slide; subject: string; open?: boolean }) {
  if (s.kind === 'title') return <div className="slide first"><div><h2 style={{ fontSize: s.title.length > 90 ? '3.6cqw' : s.title.length > 45 ? '4.6cqw' : '6cqw' }}>{s.title}</h2><p>{s.text}</p>{s.sub && <small>{s.sub}</small>}</div><img src={subjectArt(subject)} alt="" /></div>;
  const text = s.text || '', tone = s.kind === 'task' ? ' t' + (s.n || 1) : '';
  return <div className={`slide s-${s.kind}${tone}`}><i className="smark" aria-hidden="true">{s.kind === 'point' || s.kind === 'quiz' ? s.n : MARK[s.kind]}</i><header><span>{STAGES[s.stage][0]}{s.level && `, ${s.level}`}</span><h2>{s.title}</h2></header>
    {s.terms ? <dl className={s.terms.some(t => t[1].length > 90) ? 'long' : ''}>{s.terms.map(t => <div key={t[0]}><dt>{t[0]}</dt><dd>{t[1]}</dd></div>)}</dl>
      : s.q ? <div className="sbody"><p style={{ fontSize: fit(s.q.q) + 'cqw' }}><b>{s.q.q}</b></p><ol className={open ? 'open' : ''}>{s.q.options.map((o, i) => <li key={i} className={open && i === s.q!.answer ? 'right' : ''} style={{ fontSize: (o.length > 70 ? 1.7 : o.length > 34 ? 2.2 : 2.7) + 'cqw' }}><b>{'ABCD'[i]}</b><span>{o}</span></li>)}</ol>{open && s.q.why && <p className="sans">{s.q.why}</p>}</div>
        : <div className={'sbody' + (s.ex ? ' withex' : '')}><p style={{ fontSize: fit(text + (open ? s.answer || '' : ''), s.ex ? .62 : 1) + 'cqw' }}>{text}</p>{s.ex && <aside><b>Мысал</b><p style={{ fontSize: Math.min(2.9, fit(s.ex, .45)) + 'cqw' }}>{s.ex}</p></aside>}{s.home && <p className="shome"><b>Үй тапсырмасы.</b> {s.home}</p>}{open && s.answer && <p className="sans">{s.answer}</p>}</div>}</div>;
}
