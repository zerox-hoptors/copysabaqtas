import type { Core } from '../lesson.js';
export type Hand = Record<string, unknown>;
export type Topic = { id: string; grade: number; course: string; topic: string; section: string; objective: string };
export function does(goal: string): string | null;
export function handOf(id: string): Promise<Hand | null>;
export function fromSample(c: Core): Hand;
export function qmj(l: Topic, o?: { teacher?: string; school?: string; date?: string; label?: string }, m?: Hand | null): string;
