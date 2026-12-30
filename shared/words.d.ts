import type { Core } from './lesson.js';
export type Kind = 'deck' | 'plan' | 'sheet' | 'sheets' | 'exam';
export const KINDS: Kind[];
export function walk<T>(x: T, f: (s: string) => string): T;
export function turned<T>(x: T, say: (s: string) => string): T;
export function textsOf(id: string, kind: Kind, o?: { core?: Core | null; sample?: Core | null; points?: number }): Promise<string[]>;
