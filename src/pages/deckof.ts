import { useEffect, useState } from 'react';
import type { Core } from '../../shared/lesson.js';

export type Ready = { core: Core; own: boolean; full: boolean };
/** The slides of a lesson. They come from the site itself, so there is nothing to wait for. */
export function useDeck(id: string, ready: Core | null, on: boolean) {
  const [d, setD] = useState<Ready | null>(null);
  useEffect(() => { if (!on || !id) return; let live = true; setD(null); import('../../shared/deck/index.js').then(m => m.lessonDeck(id, ready)).catch(() => ready && { core: ready, own: false, full: true }).then(x => { if (live) setD(x) }); return () => { live = false } }, [id, ready, on]);
  return d;
}
