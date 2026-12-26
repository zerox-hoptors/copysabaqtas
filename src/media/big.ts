// «Үлкейту»: the whole screen for slides and videos. Phones that cannot do it get a layer over the page.
import { useCallback, useEffect, useState, type RefObject } from 'react';
export function useBig(box: RefObject<HTMLElement | null>): [boolean, () => void] {
  const [big, setBig] = useState(false);
  const turn = useCallback(() => {
    if (big) { setBig(false); if (document.fullscreenElement) void document.exitFullscreen().catch(() => {}); return }
    setBig(true); void box.current?.requestFullscreen?.().catch(() => {});
  }, [big]);
  useEffect(() => {
    if (!big) return;
    const left = () => { if (!document.fullscreenElement) setBig(false) }, key = (e: KeyboardEvent) => { if (e.key === 'Escape') setBig(false) }, old = document.body.style.overflow;
    document.body.style.overflow = 'hidden'; document.addEventListener('fullscreenchange', left); addEventListener('keydown', key);
    return () => { document.body.style.overflow = old; document.removeEventListener('fullscreenchange', left); removeEventListener('keydown', key) };
  }, [big]);
  return [big, turn];
}
