import type { Core } from './lesson.js';
export type Kind = 'deck' | 'film' | 'plan' | 'sheet' | 'sheets' | 'exam';
/** Files that are translated whole, without the dictionaries. */
export type Whole = 'lab' | 'bank' | 'ubt';
export const KINDS: Kind[], WHOLE: Whole[];
type LabFull = { slide: unknown[]; read: unknown[]; goals: unknown[]; tell: string[][]; quiz: string[][] };
type LabText = { slide: [string, string | string[]][]; read: string[][]; goals: string[]; tell: string[][]; quiz: { q: string; options: string[] }[] };
export function labText<T extends LabFull>(f: T): LabText;
export function labBack<T extends LabFull>(f: T, t: LabText): T;
export function stringsOf(x: unknown): string[];
export function walk<T>(x: T, f: (s: string) => string): T;
export function turned<T>(x: T, say: (s: string) => string): T;
/** What of these untranslated texts of the lesson must be translated. */
export function leftOf(id: string, list: string[]): string[];
export function textsOf(id: string, kind: Kind, o?: { core?: object | null; points?: number }): Promise<string[]>;
import type { Core } from './lesson.js';
export function filmText(c: Core): Pick<Core, 'hook' | 'points' | 'terms' | 'questions' | 'exit'>;
