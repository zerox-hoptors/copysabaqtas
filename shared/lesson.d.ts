import type { GameSet } from '../src/bank';
export type Core = { goals: string[]; hook: { q: string; a: string }; points: { h: string; t: string; ex: string }[]; terms: [string, string][]; group: { name: string; text: string; answer: string }; tasks: { level: string; text: string; answer: string; steps: string[] }[]; questions: GameSet['questions']; values: string; home: string; exit: string };
export type Slide = { stage: number; kind: 'title' | 'goals' | 'map' | 'cards' | 'hook' | 'point' | 'terms' | 'group' | 'task' | 'quiz' | 'exit'; title: string; n?: number; text?: string; items?: string[]; cards?: { h: string; t: string; ex?: string }[]; flow?: string[]; tiles?: string[]; sub?: string; ex?: string; answer?: string; level?: string; home?: string; terms?: [string, string][]; q?: GameSet['questions'][number] };
export type About = { subject: string; grade: number; topic: string; section?: string; objective?: string; teacher?: string; school?: string; date?: string; minutes?: number };
export const STAGES: [string, number][];
export function normalizeCore(raw: unknown): Core;
export function slidesOf(c: Core, o: About): Slide[];
export function gameOf(c: Core, o: About): GameSet;
