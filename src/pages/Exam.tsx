// A ready БЖБ, ТЖБ or interim test: built in the browser from hand-written tasks, so it is free and opens at once.
import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Printer } from 'lucide-react';
import type { Exam } from '../../shared/exam.js';
import { examDocx, examHtml, examIn, printExam } from '../examsheet';
import { Turned, useRu } from '../lang/lesson';
import { useApp } from '../api';
import { Note, Spin } from '../ui';
import '../examsheet.css';

type Built = { list: Exam[]; range: [number, number] };
const load = async (id: string, points?: number): Promise<Built | null> => {
  const m = await import('../../shared/exam.js'), list = (await Promise.all([1, 2].map(variant => m.examOf(id, { points, variant })))).filter((e): e is Exam => Boolean(e));
  return list.length ? { list, range: m.MARKS[list[0].kind] } : null;
};

export function ExamView({ id }: { id: string }) {
  const { toast } = useApp(), [points, setPoints] = useState<number>(), [pupil, setPupil] = useState(false), [raw, setD] = useState<Built | null>(), r = useRu(id, 'exam', Boolean(raw), points), d = useMemo(() => raw && { ...raw, list: raw.list.map(examIn) }, [raw, r.v]), [error, setError] = useState(''), [saving, setSaving] = useState(false);
  useEffect(() => { let on = true; load(id, points).then(x => { if (on) setD(x) }, () => { if (on) setError('Құжат ашылмады. Интернетті тексеріп, бетті жаңартыңыз.') }); return () => { on = false } }, [id, points]);
  const html = useMemo(() => d ? examHtml(d.list, !pupil) : '', [d, pupil]);
  if (error) return <Note bad>{error}</Note>; if (d === undefined) return <Spin />; if (!d) return <Note>Бұл пәннен мұндай жиынтық жұмыс өткізілмейді.</Note>; if (r.wait) return <Turned r={r} />;
  const [from, to] = d.range, max = d.list[0].max;
  return <section className="examview"><div className="examtools">
    <label>Ең жоғары балл<select value={max} onChange={e => setPoints(Number(e.target.value))}>{Array.from({ length: to - from + 1 }, (_, i) => from + i).map(n => <option key={n}>{n}</option>)}</select></label>
    <div className="seg" role="group" aria-label="Құжат түрі"><button type="button" aria-pressed={!pupil} onClick={() => setPupil(false)}>Толық құжат</button><button type="button" aria-pressed={pupil} onClick={() => setPupil(true)}>Оқушы парағы</button></div>
    <div className="row"><button className="btn gold" disabled={saving} onClick={async () => { setSaving(true); try { await examDocx(d.list, !pupil) } catch { toast('Файл жасалмады. Қайталап көріңіз.', true) } setSaving(false) }}>{saving ? <Loader2 className="turn" size={18} /> : <Download size={18} />}Word жүктеу</button><button className="btn plain" onClick={() => { if (!printExam(d.list, !pupil)) toast('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.', true) }}><Printer size={18} />Басып шығару, PDF</button></div>
    <p>{pupil ? 'Сыныпқа таратылатын екі нұсқа: тапсырма, жауап жазатын орын, дескриптор.' : 'Екі нұсқа және мұғалімге көмек парағы: жауаптар, балл, деңгейлер.'}</p>
  </div><Turned r={r} /><div dangerouslySetInnerHTML={{ __html: html }} /></section>;
}
