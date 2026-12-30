// The worksheet of a lesson: free for everyone and ready without the AI.
import { useEffect, useMemo, useState } from 'react';
import { Download, Loader2, Printer } from 'lucide-react';
import type { Core } from '../../shared/lesson.js';
import type { Sheet } from '../../shared/sheet.js';
import { nameOf, printSheet, sheetDocx, sheetHtml, sheetIn } from '../sheet';
import { Turned, useRu } from '../lang/lesson';
import { useApp } from '../api';
import { Note, Spin } from '../ui';
import '../sheet.css';

export function SheetView({ id, core = null }: { id: string; core?: Core | null }) {
  const { toast } = useApp(), [raw, setD] = useState<Sheet | null>(), r = useRu(id, 'sheet', Boolean(raw)), d = useMemo(() => raw && sheetIn(raw), [raw, r.v]), [bad, setBad] = useState(false), [key, setKey] = useState(true), [busy, setBusy] = useState(false);
  useEffect(() => { let on = true; setD(undefined); setBad(false); import('../../shared/sheet.js').then(m => m.sheet(id, core)).then(x => { if (on) setD(x) }, () => { if (on) setBad(true) }); return () => { on = false } }, [id, core]);
  const html = useMemo(() => d ? sheetHtml(d, key) : '', [d, key]);
  if (bad) return <Note bad>Жұмыс парағы ашылмады. Интернетті тексеріп, бетті жаңартыңыз.</Note>; if (d === undefined) return <Spin />; if (!d) return <Note>Бұл сабаққа жұмыс парағы әзірге жоқ.</Note>; if (r.wait) return <Turned r={r} />;
  return <section><div className="row tools"><button className="btn gold" onClick={() => { if (!printSheet(d, key)) toast('Браузер жаңа терезені бөгеді. Рұқсат беріп, қайталаңыз.', true) }}><Printer size={18} />Басып шығару, PDF</button><button className="btn plain" disabled={busy} onClick={async () => { setBusy(true); try { await sheetDocx([d], nameOf(d), key) } catch { toast('Файл жасалмады. Қайталап көріңіз.', true) } setBusy(false) }}>{busy ? <Loader2 className="turn" size={18} /> : <Download size={18} />}Word жүктеу</button><label className="wskey"><input type="checkbox" checked={key} onChange={e => setKey(e.target.checked)} />Мұғалімге жауап парағымен</label></div>
    <Turned r={r} /><div className="wsbox" dangerouslySetInnerHTML={{ __html: html }} /></section>;
}
