// Gets the Russian or English words of one file of a lesson and keeps asking while something is still being translated.
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { leftOf, textsOf, turned, type Kind, type Whole } from '../../shared/words.js';
import { call } from '../api';
import { Note } from '../ui';
import { lang, learnWords, loadGrade, openDoc, t, unknown } from './index';

type Got = { words: Record<string, string>; left: number; why: string };
const kept: Record<string, Got> = {};
const books: Record<string, Promise<void>> = {};
/** The ready translations of a whole course: public/words/<grade>-<subject>.json, Kazakh → [Russian, English]. */
const openBook = (id: string) => { const c = id.split('-').slice(0, 2).join('-'); return books[c] ??= fetch(`/words/${c}.json`).then(async r => { if (!r.ok) throw Error(); const i = lang === 'en' ? 1 : 0, w: Got['words'] = {}; for (const [k, v] of Object.entries(await r.json() as Record<string, [string, string]>)) w[k] = v[i]; learnWords(w) }).catch(() => { delete books[c] }) };
/** Afterwards `say` knows the file. Answers how many texts stayed Kazakh. `core` is a lesson written earlier by the AI or a sample. */
export async function learn(id: string, kind: Kind, points?: number, step?: () => void, core?: object | null): Promise<Got> {
  await Promise.all([loadGrade(id.split('-')[0]), openBook(id)]);
  // Nearly every lesson is whole by now; the server is asked only for what the ready files lack.
  const need = await textsOf(id, kind, { core, points }).then(x => leftOf(id, unknown(x)), () => null);
  if (need && !need.length) return { words: {}, left: 0, why: '' };
  return ask(id, kind, points, learnWords, step);
}
async function ask(id: string, kind: Kind | Whole, points: number | undefined, take: (w: Got['words']) => void, step?: () => void): Promise<Got> {
  const key = `${id}/${kind}/${points ?? ''}`, got = kept[key] ?? { words: {}, left: 1, why: '' }; got.why = '';
  if (kept[key]) take(got.words);
  // One answer of the server covers about ten thousand letters; the longest test needs three.
  for (let i = 0; i < 6 && got.left; i++) {
    const before = Object.keys(got.words).length, post = () => call<Got>('POST', 'ru', { id, kind, points }, 58_000).catch(() => null);
    // A lost connection is often over in a few seconds.
    const a = await post() ?? await new Promise(r => setTimeout(r, 4000)).then(post);
    if (!a) { got.why ||= 'net'; break }
    Object.assign(got.words, a.words); got.left = a.left; got.why = a.why; take(got.words); if (got.left) step?.();
    if (a.why === 'limit' || Object.keys(got.words).length === before) break;
  }
  if (!got.left) kept[key] = got;
  return got;
}
/** `v` grows with every portion of words; `wait` is true until the first one has come. */
export function useRu(id: string, kind: Kind, on = true, points?: number, core?: object | null) {
  const key = `${id}/${kind}/${points ?? ''}`, off = lang === 'kk' || !on || !id, [s, set] = useState({ key: '', v: 0, busy: true, left: 0, why: '' });
  useEffect(() => { if (off) return; let live = true; set(x => ({ key: '', v: x.v, busy: true, left: 0, why: '' })); learn(id, kind, points, () => { if (live) set(x => ({ ...x, key, v: x.v + 1 })) }, core).then(g => { if (live) set(x => ({ key, v: x.v + 1, busy: false, left: g.left, why: g.why })) }); return () => { live = false } }, [key, off]);
  return off ? { v: 0, wait: false, busy: false, left: 0, why: '' } : { ...s, wait: s.key !== key };
}
/** Something made whole outside the lessons (a trial test, the questions of the games), in the language of the site. */
export async function whole<X>(kind: Whole, id: string, x: X): Promise<{ x: X; left: number; why: string }> {
  if (lang === 'kk') return { x, left: 0, why: '' };
  let words: Got['words'] = {}; if (kind === 'lab') await openDoc(); const g = await ask(id, kind, undefined, w => { words = w });
  return { x: turned(x, s => words[s] ?? t?.(s) ?? s), left: g.left, why: g.why };
}
/** The same for a page: `d` is null until the words have come. */
export function useWhole<X>(kind: Whole, id: string, x: X | null | undefined) {
  const [s, set] = useState<{ from: X; x: X; left: number; why: string } | null>(null);
  useEffect(() => { if (!x || lang === 'kk') return; let live = true; whole(kind, id, x).then(g => { if (live) set({ from: x, ...g }) }); return () => { live = false } }, [x, id]);
  const here = lang === 'kk' ? null : s && s.from === x ? s : null, wait = lang !== 'kk' && Boolean(x) && !here;
  return { d: lang === 'kk' ? x ?? null : here?.x ?? null, r: { v: 0, wait, busy: wait, left: here?.left ?? 0, why: here?.why ?? '' } };
}
export type Turning = ReturnType<typeof useRu>;
/** Tells about the translation: that it goes on, or why a part has stayed in Kazakh. */
export const Turned = ({ r }: { r: Turning }) => r.wait || r.busy && lang !== 'kk' ? <p className="spin" role="status"><Loader2 className="turn" size={20} />Аударылып жатыр. Алғаш ашқанда бір минутқа дейін созылады…</p>
  : r.left > 0 ? <Note>{r.why === 'limit' ? 'Аударма шегіне жеттіңіз, сондықтан мәтіннің бір бөлігі қазақша қалды. Бір сағаттан кейін қайта ашыңыз.' : 'Мәтіннің бір бөлігі әзірге аударылмай, қазақша қалды. Бетті кейінірек қайта ашыңыз.'}</Note> : null;
