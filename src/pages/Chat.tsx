import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { call, useApp, useWords } from '../api';
import { Note, Spin } from '../ui';

type Msg = { role: 'user' | 'assistant'; text: string };
const ASK = ['5-сыныпқа сабақты қызықты бастаудың 3 тәсілін ұсын', 'Үлгерімі төмен оқушыға тапсырманы қалай жеңілдетемін?', 'Ата-аналар жиналысына 20 минуттық жоспар құр'];
export function Chat() {
  const { status } = useApp(), [list, setList] = useState<Msg[]>(() => { try { return JSON.parse(sessionStorage.getItem('chat') || '[]') } catch { return [] } }), [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), end = useRef<HTMLDivElement>(null), words = useWords().replace(/\*\*/g, '');
  useEffect(() => { sessionStorage.setItem('chat', JSON.stringify(list)); end.current?.scrollIntoView({ block: 'nearest' }) }, [list, busy, words]);
  const send = async (s: string) => { if (!s.trim() || busy) return; const l: Msg[] = [...list, { role: 'user', text: s.trim() }]; setList(l); setText(''); setBusy(true); setError(''); try { const r = await call<{ text: string }>('POST', 'chat', { messages: l }); setList([...l, { role: 'assistant', text: r.text.replace(/\*\*/g, '') }]) } catch (e) { setError((e as Error).message); setList(list); setText(s) } setBusy(false) };
  return <div className="chat"><div className="head"><h1>ЖИ көмекші</h1>{list.length > 0 && <button className="btn plain" onClick={() => setList([])}>Тазалау</button>}</div>{!status.ai && <Note>ЖИ кілті қосылмаған, сондықтан көмекші әзірге жауап бере алмайды.</Note>}
    <div className="log">{!list.length && <div className="asks">{ASK.map(a => <button key={a} disabled={!status.ai} onClick={() => send(a)}>{a}</button>)}</div>}{list.map((m, i) => <p key={i} className={m.role}>{m.text}</p>)}{busy && (words ? <p className="assistant">{words}</p> : <Spin text="Жауап жазылуда…" />)}{error && <Note bad>{error}</Note>}<div ref={end} /></div>
    <form onSubmit={e => { e.preventDefault(); send(text) }}><textarea rows={2} aria-label="Хабарлама" placeholder="Сабақ, әдіс, оқушы туралы сұраңыз" maxLength={4000} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text) } }} /><button className="btn" disabled={!status.ai || busy || !text.trim()} aria-label="Жіберу"><Send size={18} /></button></form></div>;
}
