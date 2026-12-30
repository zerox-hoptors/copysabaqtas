// A ready БЖБ, ТЖБ or interim test: built in the browser from hand-written tasks, so it is free and opens at once.
import { useEffect, useMemo, useState } from 'react';
import type { Exam } from '../../shared/exam.js';
import { examIn, examMd, nameOf } from '../examsheet';
import { Turned, useRu } from '../lang/lesson';
import { Note, Spin } from '../ui';
import { Files } from './After';
import { Paper } from './Lessons';

type Built = { list: Exam[]; range: [number, number] };
const load = async (id: string, points?: number): Promise<Built | null> => {
  const m = await import('../../shared/exam.js'), list = (await Promise.all([1, 2].map(variant => m.examOf(id, { points, variant })))).filter((e): e is Exam => Boolean(e));
  return list.length ? { list, range: m.MARKS[list[0].kind] } : null;
};

export function ExamView({ id }: { id: string }) {
  const [points, setPoints] = useState<number>(), [pupil, setPupil] = useState(false), [raw, setD] = useState<Built | null>(), r = useRu(id, 'exam', Boolean(raw), points), d = useMemo(() => raw && { ...raw, list: raw.list.map(examIn) }, [raw, r.v]), [error, setError] = useState('');
  useEffect(() => { let on = true; load(id, points).then(x => { if (on) setD(x) }, () => { if (on) setError('Құжат ашылмады. Интернетті тексеріп, бетті жаңартыңыз.') }); return () => { on = false } }, [id, points]);
  const md = useMemo(() => d ? examMd(d.list, pupil) : '', [d, pupil]);
  if (error) return <Note bad>{error}</Note>; if (d === undefined) return <Spin />; if (!d) return <Note>Бұл пәннен мұндай жиынтық жұмыс өткізілмейді.</Note>; if (r.wait) return <Turned r={r} />;
  const [from, to] = d.range, max = d.list[0].max;
  return <section className="examview"><div className="examtools">
    <label>Ең жоғары балл<select value={max} onChange={e => setPoints(Number(e.target.value))}>{Array.from({ length: to - from + 1 }, (_, i) => from + i).map(n => <option key={n}>{n}</option>)}</select></label>
    <div className="seg" role="group" aria-label="Құжат түрі"><button type="button" aria-pressed={!pupil} onClick={() => setPupil(false)}>Толық құжат</button><button type="button" aria-pressed={pupil} onClick={() => setPupil(true)}>Оқушы парағы</button></div>
    <Files md={md} name={nameOf(d.list[0])} own />
    <p>{pupil ? 'Сыныпқа таратылатын екі нұсқа: тапсырма және жауап жазатын орын.' : 'Екі нұсқа: сипаттамасы, тапсырмалары, балл қою кестесі және жауаптары.'}</p>
  </div><Turned r={r} /><Paper md={md} own /></section>;
}
