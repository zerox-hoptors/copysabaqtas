import type { Choice } from '../shared/season.js';
import { SUBJECTS } from '../shared/plan.js';
import { lang, loadFor } from './lang';
import { watchRoute } from './motion';
import { splitSubjects } from '../shared/subjects.js';
import type { Tariff } from '../shared/price.js';
import { createContext, useContext, useEffect, useState, useSyncExternalStore } from 'react';

export type User = { id: string; email: string; name: string; role: 'admin' | 'teacher' | 'student'; school: string; subject: string; photo: string; ask?: boolean };
export type Notice = { id: string; title: string; text: string; until: number };
export type Status = { db: boolean; ai: boolean; admin: boolean; mail?: boolean; google?: boolean; telegram?: boolean; tariff?: Tariff; free?: number; notice?: Notice | null; season?: Choice };

/** What the AI has written so far, shown while the teacher waits. */
let words = ''; const readers = new Set<() => void>();
const write = (s: string) => { words = s; readers.forEach(f => f()) };
export const useWords = () => useSyncExternalStore(f => { readers.add(f); return () => { readers.delete(f) } }, () => words);
const LIVE = ['quest-story', 'chat', 'lesson', 'ubt', 'check', 'analysis', 'book-quiz', 'book-exam', 'homework-more'], LINES = 'application/x-ndjson';
/** Reads an answer that arrives line by line. */
async function follow(r: Response) {
  const from = r.body!.getReader(), dec = new TextDecoder(); let rest = '', text = '';
  for (;;) {
    const { value, done } = await from.read(); rest += done ? dec.decode() + '\n' : dec.decode(value, { stream: true });
    const lines = rest.split('\n'); rest = lines.pop()!; let changed = false;
    for (const l of lines) if (l) { const x = JSON.parse(l) as { t?: string; r?: 1; status?: number; data?: unknown }; if (x.status) return { ok: x.status < 400, status: x.status, data: x.data as { error?: string } }; if (x.r) text = ''; if (x.t) text += x.t; changed = true }
    if (changed) write(text);
    if (done) return { ok: false, status: 504, data: null };
  }
}
/** Letters and answers of the AI come in the language of the site. */
const TONGUE: Record<string, string> = lang === 'kk' ? {} : { 'X-Lang': lang };
export async function call<T = { ok: true }>(method: string, path: string, body?: unknown, limit = 0): Promise<T> {
  if (method === 'POST' && LIVE.includes(path)) {
    write('');
    try {
      const r = await fetch('/api/' + path, { method, headers: { ...TONGUE, 'Content-Type': 'application/json', Accept: LINES }, body: JSON.stringify(body) }).catch(() => { throw Error('Интернет байланысы жоқ. Қосылымды тексеріңіз.') });
      const a = r.headers.get('content-type')?.includes(LINES) ? await follow(r).catch(() => ({ ok: false, status: 504, data: null })) : { ok: r.ok, status: r.status, data: await r.json().catch(() => null) };
      if (!a.ok) throw Error(a.data?.error || (a.status === 504 ? 'ЖИ жауабы тым ұзаққа созылды. Қайталап көріңіз.' : 'Сервер жауап бермеді. Қайталап көріңіз.'));
      return a.data as T;
    } finally { write('') }
  }
  let r: Response;
  try { r = await fetch('/api/' + path, { method, headers: body ? { ...TONGUE, 'Content-Type': 'application/json' } : TONGUE, body: body ? JSON.stringify(body) : undefined, signal: limit ? AbortSignal.timeout(limit) : undefined }) }
  catch { throw Error('Интернет байланысы жоқ. Қосылымды тексеріңіз.') }
  const text = await r.text().catch(() => ''), d = json(text);
  if (!r.ok) throw Error(d?.error || (r.status === 504 ? 'ЖИ жауабы тым ұзаққа созылды. Қайталап көріңіз.' : 'Сервер жауап бермеді. Қайталап көріңіз.'));
  await loadFor(text);
  return d as T;
}
const json = (s: string) => { try { return JSON.parse(s) } catch { return null } };
export { SUBJECTS };
const MONTHS = ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
// Browsers often ship without Kazakh month names, so they are listed here.
export const date = (t: number) => { const d = new Date(Number(t)); return `${d.getFullYear()} ж. ${d.getDate()} ${MONTHS[d.getMonth()]}` };

export const App = createContext<{ user: User | null; status: Status; reload: () => Promise<void>; toast: (s: string, bad?: boolean) => void }>(null!);
export const useApp = () => useContext(App);
/** The subjects from the profile that the site knows. */
export const ownSubjects = (user?: User | null) => splitSubjects(user?.subject).filter(s => SUBJECTS.includes(s));
/** Where a person goes after signing in: to the grades chosen on the front page, else home. */
export const next = () => sessionStorage.getItem('want') || 'app';
export const go = (p: string) => { location.hash = '#/' + p };
export function useRoute() {
  const read = () => location.hash.replace(/^#\/?/, '').split('/');
  const [r, set] = useState(read);
  useEffect(() => watchRoute(set), []);
  return r;
}
/** Loads data; `reload` refetches. */
export function useLoad<T>(path: string) {
  const [data, set] = useState<T | null>(null), [error, fail] = useState(''), [n, again] = useState(0);
  useEffect(() => { let on = true; call<T>('GET', path).then(d => { if (on) { set(d); fail('') } }, e => { if (on) fail(e.message) }); return () => { on = false } }, [path, n]);
  return { data, error, reload: () => again(x => x + 1) };
}
/** Scales a photo down in the browser before it is sent. */
export async function shrink(file: Blob, max: number, quality = .85) {
  let img: ImageBitmap | HTMLImageElement;
  // Browsers cannot make a bitmap straight from a vector picture.
  try { if (/svg/.test(file.type)) { const url = URL.createObjectURL(file); img = new Image(); img.src = url; await img.decode().finally(() => URL.revokeObjectURL(url)) } else img = await createImageBitmap(file) } catch { throw Error('Бұл файл фото емес не пішімі қолдау таппады.') }
  const k = Math.min(1, max / Math.max(img.width, img.height)), c = document.createElement('canvas');
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  const x = c.getContext('2d')!;
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(img, 0, 0, c.width, c.height);
  return c.toDataURL('image/jpeg', quality);
}
