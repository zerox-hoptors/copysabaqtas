import { useState } from 'react';
import { DatabaseBackup } from 'lucide-react';
import { call, date, useApp } from '../api';
import { save } from '../export';

type Part = { rows: unknown[]; next: number };
/** The whole database in one file, put together here from small parts. */
export function BackupBox() {
  const { toast } = useApp(), [done, setDone] = useState(''), [last, setLast] = useState(() => Number(localStorage.getItem('backup')) || 0), old = Date.now() - last > 7 * 86_400_000;
  const run = async () => {
    setDone('Басталды…');
    try {
      const { tables } = await call<{ tables: string[] }>('GET', 'desk/backup'), all: string[] = [];
      for (const [i, t] of tables.entries()) {
        const rows: string[] = []; let after = 0;
        do { setDone(`${i + 1} / ${tables.length}`); const p: Part = await call<Part>('GET', `desk/backup?table=${t}&after=${after}`); for (const r of p.rows) rows.push(JSON.stringify(r)); after = p.next } while (after);
        all.push(`${JSON.stringify(t)}:[${rows.join(',\n')}]`);
      }
      const now = Date.now(), day = new Date(now + 5 * 3_600_000).toISOString().slice(0, 10);
      save(new Blob([`{"site":"Sabaq-time","made":${now},"tables":{${all.join(',\n')}}}`], { type: 'application/json' }), `sabaq-time-koshirme-${day}.json`);
      localStorage.setItem('backup', String(now)); setLast(now); toast('Көшірме жүктелді');
    } catch (e) { toast((e as Error).message, true) }
    setDone('');
  };
  return <section className="tgbox"><DatabaseBackup size={22} /><div><b>Дерек көшірмесі</b><span>Аккаунттар, төлемдер, жазылымдар, журналдар мен материалдар бір файлға жиналады. Құпиясөздер кірмейді. Файлда адамдардың жеке дерегі бар, ешкімге жібермеңіз.</span><span>{last ? `Осы құрылғыда соңғы рет ${date(last)} алынған.${old ? ' Жаңасын алатын уақыт болды.' : ''}` : 'Аптасына бір рет алып тұрған дұрыс.'}</span></div>
    <div className="row"><button className={old ? 'btn' : 'btn plain'} disabled={Boolean(done)} onClick={run}>{done ? `Жиналуда: ${done}` : 'Көшірмені жүктеу'}</button></div></section>;
}
