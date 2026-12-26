// The two presenters' voices: recorded by themselves as soon as a video is opened, and kept in this browser.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { call } from '../api';
import { decode, whoOf, type Scene } from './film';
import { steady } from './steady';

const SHELF = 'voices', KEEP = 240;
const shelf = async () => { try { return await caches.open(SHELF) } catch { return null } };
async function keyOf(text: string, who: string) { const h = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(who + '|' + text)); return '/voice/' + [...new Uint8Array(h)].map(x => x.toString(16).padStart(2, '0')).join('') }
/** One phrase in one voice. A phrase that was spoken once is not asked for again. */
async function spoken(text: string, who: string, ask: () => Promise<string>) {
  const c = await shelf(), key = c && await keyOf(text, who).catch(() => ''), old = c && key ? await c.match(key).catch(() => undefined) : undefined;
  if (old) { try { return await decode(await old.text()) } catch { await c!.delete(key as string) } }
  const audio = await ask(), b = await decode(audio);
  if (c && key) try { await c.put(key, new Response(audio)); const all = await c.keys(); for (const k of all.slice(0, Math.max(0, all.length - KEEP))) await c.delete(k) } catch { /* the shelf is full: the voice still plays */ }
  return b;
}
export type Voices = { voices: (AudioBuffer | null)[]; left: number; all: number; note: string; bad: string; again: () => void };
export function useVoices(scenes: Scene[], on: boolean): Voices {
  const [voices, setVoices] = useState<(AudioBuffer | null)[]>([]), [left, setLeft] = useState(0), [note, setNote] = useState(''), [bad, setBad] = useState(''), run = useRef(0), key = scenes.map((s, i) => whoOf(scenes, i) + s.say).join('\n'), list = useMemo(() => scenes, [key]);
  const record = useCallback(async (have: (AudioBuffer | null)[]) => {
    const me = ++run.current, live = () => run.current === me, out = list.map((_, i) => have[i] || null), jobs = list.map((_, i) => i).filter(i => !out[i] && list[i].say.trim());
    setBad(''); setNote(''); setLeft(jobs.length); if (!jobs.length) return;
    const work = async () => { for (let i = jobs.shift(); i !== undefined && live(); i = jobs.shift()) { const say = list[i].say, who = whoOf(list, i), b = await spoken(say, who, async () => (await steady(() => call<{ audio: string }>('POST', 'speech', { text: say, voice: who }), s => { if (live()) setNote(s) }, live)).audio); if (!live()) return; out[i] = b; setVoices([...out]); setLeft(n => n - 1) } };
    try { await Promise.all([work(), work(), work()]) } catch (e) { if (live()) { jobs.length = 0; setBad((e as Error).message) } }
    if (live()) { setLeft(0); setNote('') }
  }, [list]);
  useEffect(() => { setVoices([]); if (on) void record([]); return () => { run.current++ } }, [record, on]);
  return { voices, left, all: list.length, note, bad, again: () => void record(voices) };
}
