import { Rate } from './Rate';
import { useEffect, useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { call, useApp, useWords } from '../api';
import { t } from '../lang';
import { Note, Spin } from '../ui';
import { BookExam } from './BookExam';
import { AnalysisPage, CheckPage, Left } from './After';

type Msg = { role: 'user' | 'assistant'; text: string; id?: string };
const ASK = ['5-сыныпқа сабақты қызықты бастаудың 3 тәсілін ұсын', 'Үлгерімі төмен оқушыға тапсырманы қалай жеңілдетемін?', 'Ата-аналар жиналысына 20 минуттық жоспар құр'];
const TABS = [['', 'Сұрақ қою'], ['exam', 'БЖБ, ТЖБ жасау'], ['check', 'Дәптер тексеру'], ['analysis', 'БЖБ, ТЖБ талдауы']] as const;
/** Everything the AI does for a teacher besides the ready lessons. */
export const Helper = ({ tab = '' }: { tab?: string }) => <><h1>ЖИ көмекші</h1><nav className="tabs aitabs" aria-label="ЖИ құралдары">{TABS.map(([k, n]) => <a key={k} href={'#/chat' + (k && '/' + k)} aria-current={k === tab ? 'page' : undefined}>{n}</a>)}</nav>{tab === 'exam' ? <BookExam /> : tab === 'check' ? <CheckPage /> : tab === 'analysis' ? <AnalysisPage /> : <Chat />}</>;
function Chat() {
  const { status } = useApp(), [list, setList] = useState<Msg[]>(() => { try { return JSON.parse(sessionStorage.getItem('chat') || '[]') } catch { return [] } }), [text, setText] = useState(''), [busy, setBusy] = useState(false), [error, setError] = useState(''), [n, setN] = useState(0), end = useRef<HTMLDivElement>(null), words = useWords().replace(/\*\*/g, '');
  useEffect(() => { sessionStorage.setItem('chat', JSON.stringify(list)); end.current?.scrollIntoView({ block: 'nearest' }) }, [list, busy, words]);
  const send = async (s: string) => { if (!s.trim() || busy) return; const l: Msg[] = [...list, { role: 'user', text: s.trim() }]; setList(l); setText(''); setBusy(true); setError(''); try { const r = await call<{ text: string }>('POST', 'chat', { messages: l }); setList([...l, { role: 'assistant', text: r.text.replace(/\*\*/g, ''), id: crypto.randomUUID() }]) } catch (e) { setError((e as Error).message); setList(list); setText(s) } setBusy(false); setN(x => x + 1) };
  return <div className="chat"><div className="head"><Left n={n} />{list.length > 0 && <button className="btn plain" onClick={() => setList([])}>Тазалау</button>}</div>{!status.ai && <Note>ЖИ кілті қосылмаған, сондықтан көмекші әзірге жауап бере алмайды.</Note>}
    <div className="log">{!list.length && <div className="asks">{ASK.map(a => <button key={a} disabled={!status.ai} onClick={() => send(t ? t(a) : a)}>{a}</button>)}</div>}{list.map((m, i) => <p key={i} className={m.role}>{m.text}</p>)}{!busy && list.at(-1)?.id && <Rate kind="chat" id={list.at(-1)!.id} title="ЖИ жауабын бағалаңыз" />}{busy && (words ? <p className="assistant">{words}</p> : <Spin text="Жауап жазылуда…" />)}{error && <Note bad>{error}</Note>}<div ref={end} /></div>
    <form onSubmit={e => { e.preventDefault(); send(text) }}><textarea rows={2} aria-label="Хабарлама" placeholder="Сабақ, әдіс, оқушы туралы сұраңыз" maxLength={4000} value={text} onChange={e => setText(e.target.value)} onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text) } }} /><button className="btn" disabled={!status.ai || busy || !text.trim()} aria-label="Жіберу"><Send size={18} /></button></form></div>;
}
