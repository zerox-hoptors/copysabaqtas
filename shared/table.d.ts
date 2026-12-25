import type { Course } from './plan.js';
import type { YearRow } from './year.js';
/** d: weekday from Monday, t: time, g: grade, l: letter of the class, s: subject number */
export type Slot = { d: number; t: string; g: number; l: string; s: number };
export type Terms = [string, string][];
export type Table = { slots: Slot[]; terms: Terms | null };
export function keyOf(x: Pick<Slot, 'g' | 'l' | 's'>): string;
export function cleanTable(b: unknown): Table | null;
export function goodTerms(t: unknown): boolean;
export function weekFor(slots: Slot[], key: string): number[];
export function isoOf(d: Date): string;
export function weekday(iso: string): number;
export function shift(iso: string, n: number): string;
export function termAt(iso: string, terms?: Terms): { term: number; on: boolean; from: string; to: string; week: number; weeks: number } | null;
export function byDate(grade: number, course: Course, week: number[], terms?: Terms): { date: string; term: number; row: YearRow }[];
export function lessonsOn(iso: string, slots: Slot[], plans: Record<number, Course[]>, terms?: Terms): { slot: Slot; row: YearRow | null }[];
