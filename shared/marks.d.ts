export type Task = { goal: string; max: number };
export type Row = { name: string; points: number[] };
export type Pupil = Row & { sum: number; pct: number; level: 'low' | 'mid' | 'high'; mark: number };
export type Counted = { max: number; count: number; average: number; quality: number; passed: number; pupils: Pupil[]; goals: (Task & { pct: number; full: number; weak: string[] })[]; low: Pupil[]; mid: Pupil[]; high: Pupil[] };
export type Words = { reasons: string[]; plan: string[]; tasks: string[] };
export function readRows(text: string, tasks: Task[]): { rows: Row[]; bad: number[] };
export function levelOf(pct: number): 'low' | 'mid' | 'high';
export function countMarks(tasks: Task[], rows: Row[]): Counted;
export function reportOf(b: { kind: string; subject: string; grade: number; topic: string }, c: Counted, words: Words | null): string;
