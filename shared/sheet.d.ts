import type { Core } from './lesson.js';
import type { Words } from './sheettext.js';
export type Part = { i: number; level: string; text: string; table?: string[]; bank?: string[]; room?: 'lines' | 'grid' | 'box'; n?: number };
export type Sheet = { id: string; no: number; topic: string; course: string; subject: string; grade: number; term: number; lang: string; w: Words; parts: Part[]; test: { q: string; options: string[]; answer: number }[]; key: [string, string][] };
export function sheet(id: string, core?: Core | null): Promise<Sheet | null>;
export function sheets(grade: number, subject: number, term: number): Promise<Sheet[]>;
