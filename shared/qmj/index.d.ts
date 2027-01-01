import type { Core } from '../lesson.js';
export type Hand = Record<string, unknown>;
export type Topic = { id: string; grade: number; course: string; topic: string; section: string; objective: string };
/** A piece of text with one look: bold, italic, colour. */
export type Run = { t: string; b?: number; i?: number; c?: 'blue' | 'green' | 'grey'; big?: number };
export type Cell = Block[] | { span: number; blocks: Block[] };
export type Block =
  | { k: 'p'; runs: Run[]; h?: number; center?: number; right?: number; key?: number }
  | { k: 'table'; kind: 'info' | 'course' | 'inner' | 'marks' | 'sheet'; widths: number[]; rows: Cell[][]; head?: number }
  | { k: 'rule'; n: number } | { k: 'qr'; id: string }
  /** Place for the drawing called by these words. */
  | { k: 'art'; subject: number; texts: string[] } | { k: 'page' };
export const MARKS: Record<string, number>;
export function does(goal: string): string | null;
export function handOf(id: string): Promise<Hand | null>;
export function qmj(l: Topic, core: Core, hand?: Hand | null, o?: { teacher?: string; school?: string; date?: string }): Block[];
