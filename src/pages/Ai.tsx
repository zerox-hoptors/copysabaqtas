import { useEffect, useRef, useState } from 'react';
import { Download, Loader2, Send, Sparkles, Trash2, Upload } from 'lucide-react';
import { call, shrink, useApp, useLoad, useWords } from '../api';
import { photoUrl } from '../export';
import { Field, Note, Spin } from '../ui';

const STYLES = [['photo', 'Фото'], ['illustration', 'Оқулық суреті'], ['cartoon', 'Мультфильм'], ['poster', 'Плакат'], ['diagram', 'Ғылыми сызба']];
export function Photos() {
  const { status, toast } = useApp(), { data, error, reload } = useLoad<{ photos: { id: string; name: string }[] }>('photos'), [topic, setTopic] = useState(''), [style, setStyle] = useState('photo'), [busy, setBusy] = useState('');
  const add = async (blob: Blob, name: string) => { let d = await shrink(blob, 1600); if (d.length > 2_900_000) d = await shrink(blob, 1200, .7); await call('POST', 'photos', { data: d, name }) };
  const run = async (k: string, f: () => Promise<void>) => { setBusy(k); try { await f() } catch (e) { toast((e as Error).message, true) } setBusy(''); reload() };
  return <><h1>Фото</h1><p className="sub">Фотоларыңызды құжат пен презентацияға қосасыз. Оларды тек өзіңіз көресіз.</p>
    <div className="aibox"><Field label="ЖИ-ге сурет салдыру"><input maxLength={500} value={topic} placeholder="Мысалы: таңғы даладағы киіктер" onChange={e => setTopic(e.target.value)} /></Field><Field label="Стилі"><select value={style} onChange={e => setStyle(e.target.value)}>{STYLES.map(([v, n]) => <option key={v} value={v}>{n}</option>)}</select></Field>
      <button className="btn" disabled={!status.ai || Boolean(busy) || !topic.trim()} onClick={() => run('ai', async () => { const r = await call<{ image: string }>('POST', 'image', { topic, style }); await add(await (await fetch(r.image)).blob(), topic) })}>{busy === 'ai' ? <Loader2 className="turn" size={18} /> : <Sparkles size={18} />}{busy === 'ai' ? 'Салынуда…' : 'Салу'}</button>{!status.ai && <small>ЖИ кілті қосылмаған. Өз фотоңызды жүктей аласыз.</small>}</div>
    <label className="btn plain upload"><Upload size={18} />{busy === 'up' ? 'Жүктелуде…' : 'Фото жүктеу'}<input type="file" accept="image/png,image/jpeg,image/webp" multiple disabled={Boolean(busy)} onChange={e => { const files = [...e.target.files!]; e.target.value = ''; run('up', async () => { for (const x of files) await add(x, x.name.replace(/\.\w+$/, '')) }) }} /></label>
    {error ? <Note bad>{error}</Note> : !data ? <Spin /> : data.photos.length ? <div className="gallery">{data.photos.map(p => <figure key={p.id}><img src={photoUrl(p.id)} alt={p.name} loading="lazy" /><figcaption>{p.name}</figcaption><span><a className="icon" aria-label={`Жүктеп алу: ${p.name}`} href={photoUrl(p.id)} download={p.name + '.jpg'}><Download size={18} /></a><button className="icon" aria-label={`Өшіру: ${p.name}`} onClick={() => { if (confirm('Фото өшірілсін бе? Ол қосылған құжаттан да жоғалады.')) run('del', async () => { await call('DELETE', 'photos', { id: p.id }) }) }}><Trash2 size={18} /></button></span></figure>)}</div> : <p className="empty">Фото әлі жоқ.</p>}</>;
}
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
