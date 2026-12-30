// Asks the server for the Russian words of one file of a lesson and keeps asking while something is still being translated.
import { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import type { Kind } from '../../shared/words.js';
import { call } from '../api';
import { Note } from '../ui';
import { lang, learnWords, loadGrade } from './index';

type Got = { words: Record<string, string>; left: number; why: string };
const kept: Record<string, Got> = {};
/** Afterwards `say` knows the file. Answers how many texts stayed Kazakh. */
export async function learn(id: string, kind: Kind, points?: number, step?: () => void): Promise<Got> {
  const key = `${id}/${kind}/${points ?? ''}`, got = kept[key] ?? { words: {}, left: 1, why: '' };
  await loadGrade(id.split('-')[0]); if (kept[key]) learnWords(got.words);
  // One answer of the server covers about ten thousand letters; the longest test needs three.
  for (let i = 0; i < 6 && got.left; i++) {
    const before = Object.keys(got.words).length, a = await call<Got>('POST', 'ru', { id, kind, points }, 58_000).catch(() => null);
    if (!a) { got.why ||= 'net'; break }
    Object.assign(got.words, a.words); got.left = a.left; got.why = a.why; learnWords(got.words); if (got.left) step?.();
    if (a.why === 'limit' || Object.keys(got.words).length === before) break;
  }
  if (!got.left) kept[key] = got;
  return got;
}
/** `v` grows with every portion of words; `wait` is true until the first one has come. */
export function useRu(id: string, kind: Kind, on = true, points?: number) {
  const key = `${id}/${kind}/${points ?? ''}`, off = lang !== 'ru' || !on || !id, [s, set] = useState({ key: '', v: 0, busy: true, left: 0, why: '' });
  useEffect(() => { if (off) return; let live = true; set(x => ({ key: '', v: x.v, busy: true, left: 0, why: '' })); learn(id, kind, points, () => { if (live) set(x => ({ ...x, key, v: x.v + 1 })) }).then(g => { if (live) set(x => ({ key, v: x.v + 1, busy: false, left: g.left, why: g.why })) }); return () => { live = false } }, [key, off]);
  return off ? { v: 0, wait: false, busy: false, left: 0, why: '' } : { ...s, wait: s.key !== key };
}
export type Turning = ReturnType<typeof useRu>;
/** Tells about the translation: that it goes on, or why a part has stayed in Kazakh. */
export const Turned = ({ r }: { r: Turning }) => r.wait || r.busy && lang === 'ru' ? <p className="spin" role="status"><Loader2 className="turn" size={20} />Орысшаға аударылып жатыр. Алғаш ашқанда бір минутқа дейін созылады…</p>
  : r.left > 0 ? <Note>{r.why === 'limit' ? 'Аударма шегіне жеттіңіз, сондықтан мәтіннің бір бөлігі қазақша қалды. Бір сағаттан кейін қайта ашыңыз.' : 'Мәтіннің бір бөлігі әзірге аударылмай, қазақша қалды. Бетті кейінірек қайта ашыңыз.'}</Note> : null;
