// Slides to leaf through. They stand apart from the lesson page, because the opening page shows them too.
import { useEffect, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Maximize2, Minimize2 } from 'lucide-react';
import type { Core, Slide } from '../../shared/lesson.js';
import { useBig } from '../media/big';
import { SlideView } from './Slide';

const FREE = import.meta.glob<Record<string, Core>>('../../shared/samples/g*.js', { import: 'default' });
export const samplesOf = (grade: number) => FREE[`../../shared/samples/g${grade}.js`]?.() ?? Promise.resolve({});

/** Slides one by one with arrows, the way they will look on the board. */
export function Deck({ slides, subject }: { slides: Slide[]; subject: string }) {
  const box = useRef<HTMLDivElement>(null), [big, turn] = useBig(box), [at, setAt] = useState(0), [open, setOpen] = useState(false), s = slides[Math.min(at, slides.length - 1)], move = (n: number) => { setAt(Math.max(0, Math.min(slides.length - 1, n))); setOpen(false) };
  useEffect(() => { setAt(0); setOpen(false) }, [slides]);
  useEffect(() => { if (!big) return; const f = (e: KeyboardEvent) => { if (['ArrowRight', 'PageDown'].includes(e.key)) move(at + 1); else if (['ArrowLeft', 'PageUp'].includes(e.key)) move(at - 1) }; addEventListener('keydown', f); return () => removeEventListener('keydown', f) });
  return <div className={'deckview' + (big ? ' zoomed' : '')} ref={box}><div className="dstage" onDoubleClick={turn}><SlideView key={at} slide={s} subject={subject} open={open} /></div><div className="row deckbar"><button className="btn plain" disabled={!at} aria-label="Алдыңғы слайд" onClick={() => move(at - 1)}><ChevronLeft size={20} /></button><span aria-live="polite">{at + 1} / {slides.length}</span><button className="btn plain" disabled={at === slides.length - 1} aria-label="Келесі слайд" onClick={() => move(at + 1)}><ChevronRight size={20} /></button>{(s.answer || s.q) && <button className="btn plain" onClick={() => setOpen(!open)}>{open ? 'Жауапты жасыру' : 'Жауабын көру'}</button>}<button className="btn plain dbig" onClick={turn}>{big ? <Minimize2 size={18} /> : <Maximize2 size={18} />}{big ? 'Кішірейту' : 'Үлкейту'}</button></div></div>;
}
