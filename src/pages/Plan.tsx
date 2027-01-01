// The ready ҚМЖ of a lesson: the page itself, Word and print.
import { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Printer } from 'lucide-react';
import type { Block } from '../../shared/qmj/index.js';
import { useApp } from '../api';
import { lang } from '../lang';
import { learn } from '../lang/lesson';
import { Spin } from '../ui';

export function PlanView({ id, plan, topic, turn }: { id: string; plan: Block[]; topic: string; /** grows when new words have come */ turn: number }) {
  const { toast, user } = useApp(), [page, setPage] = useState(''), [saving, setSaving] = useState(false), [tool, setTool] = useState<typeof import('../plan') | null>(null), name = 'ҚМЖ. ' + topic;
  useEffect(() => { let on = true; import('../plan').then(async m => { const x = await m.planPage(plan, id); if (on) { setTool(m); setPage(x) } }).catch(() => { if (on) toast('Файл жасалмады. Қайталап көріңіз.', true) }); return () => { on = false } }, [id, plan, turn]);
  // A Russian or English file is not given with Kazakh left in it, unless the teacher presses once more.
  const warned = useRef(false), whole = async () => { if (lang === 'kk') return true; const g = await learn(id, 'plan'); if (!g.left || warned.current) return true; warned.current = true; toast('Мәтін толық аударылмады. Сәл күтіп, қайта басыңыз: сонда файл бар күйінде беріледі.', true); return false };
  const word = async () => { setSaving(true); try { if (await whole()) await tool!.savePlans([{ id, plan }], name) } catch { toast('Файл жасалмады. Қайталап көріңіз.', true) } setSaving(false) };
  const print = async () => { if (!await whole()) return; if (!await tool!.printPlan(plan, id, name)) toast('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.', true) };
  return <section className="qmjbox"><div className="qmjhead"><div><h2>Қысқа мерзімді жоспар</h2><p>{user && user.role !== 'admin' ? 'Дайын, тегін. Жүктеп алып, күнін жазыңыз.' : 'Дайын, тегін. Жүктеп алып, аты-жөніңіз бен күнін жазыңыз.'}</p></div><div className="row"><button className="btn gold big" disabled={saving || !tool} onClick={word}>{saving ? <Loader2 className="turn" size={20} /> : <Download size={20} />}Word жүктеу</button><button className="btn plain" disabled={!tool} onClick={print}><Printer size={18} />Басып шығару</button></div></div>
    {page ? <div className="scroll sheetbox"><div className="paper ready plans" dangerouslySetInnerHTML={{ __html: page }} /></div> : <Spin />}</section>;
}
