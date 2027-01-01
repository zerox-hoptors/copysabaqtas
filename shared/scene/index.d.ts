import type { Slide } from '../lesson.js';
export function dress(slides: Slide[], subject: number, colours: { deep: string; main: string; pale: string; spark: string }, say?: ((s: string) => string) | null): Slide[];
export function formulaOf(s: string): string;
export function drawing(subject: number, texts: string[], say?: ((s: string) => string) | null): string;
