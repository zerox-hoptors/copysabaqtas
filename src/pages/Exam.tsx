// A ready БЖБ, ТЖБ or interim test: built in the browser from hand-written tasks, so it is free and opens at once.
import { useEffect, useState, type ReactNode } from 'react';
import { Download, Loader2, Printer } from 'lucide-react';
import type { ExamOptions } from '../../shared/exam.js';
import { printDoc, saveDocx } from '../export';
import { useApp } from '../api';
import { Note, Spin } from '../ui';

type Doc = NonNullable<Awaited<ReturnType<typeof import('../../shared/exam.js')['examDoc']>>>;
const load = async (id: string, o: ExamOptions) => { const m = await import('../../shared/exam.js'), d = await m.examDoc(id, o); return d && { ...d, range: m.MARKS[d.kind] } };

export function ExamView({ id, paper, tools }: { id: string; paper: (md: string) => ReactNode; tools?: (d: Doc) => ReactNode }) {
  const { toast } = useApp(), [points, setPoints] = useState<number>(), [pupil, setPupil] = useState(false), [d, setD] = useState<(Doc & { range: [number, number] }) | null>(), [error, setError] = useState(''), [saving, setSaving] = useState(false);
  useEffect(() => { let on = true; load(id, { points, pupil }).then(x => { if (on) setD(x) }, () => { if (on) setError('Құжат ашылмады. Интернетті тексеріп, бетті жаңартыңыз.') }); return () => { on = false } }, [id, points, pupil]);
  if (error) return <Note bad>{error}</Note>; if (d === undefined) return <Spin />; if (!d) return <Note>Бұл пәннен мұндай жиынтық жұмыс өткізілмейді.</Note>;
  const [from, to] = d.range, l = d.l, name = `${d.kind}${l.no ? ' №' + l.no : ''}. ${l.course}, ${l.grade}-сынып, ${l.kind === 't' ? l.term + '-тоқсан' : l.section}${pupil ? '. Оқушы парағы' : ''}`;
  return <section className="examview"><div className="examtools">
    <label>Ең жоғары балл<select value={d.max} onChange={e => setPoints(Number(e.target.value))}>{Array.from({ length: to - from + 1 }, (_, i) => from + i).map(n => <option key={n}>{n}</option>)}</select></label>
    <div className="seg" role="group" aria-label="Құжат түрі"><button type="button" aria-pressed={!pupil} onClick={() => setPupil(false)}>Толық құжат</button><button type="button" aria-pressed={pupil} onClick={() => setPupil(true)}>Оқушы парағы</button></div>
    <div className="row"><button className="btn gold" disabled={saving} onClick={async () => { setSaving(true); try { await saveDocx(d.md, name) } catch { toast('Файл жасалмады. Қайталап көріңіз.', true) } setSaving(false) }}>{saving ? <Loader2 className="turn" size={18} /> : <Download size={18} />}Word жүктеу</button><button className="btn plain" onClick={() => { if (!printDoc(d.md, name)) toast('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.', true) }}><Printer size={18} />Басып шығару</button>{tools?.(d)}</div>
    <p>{pupil ? 'Сыныпқа таратылатын парақ: тек тапсырмалар мен жауап жазатын орын.' : 'Мақсаттар, тапсырмалар, дескрипторлар, балл қою кестесі, жауап кілті. Жауап жазатын орын бар.'}</p>
  </div>{paper(d.md)}</section>;
}
