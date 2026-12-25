export type Course = { s: number; h: number; name?: string; sections: [number, string, [string, string][]][] };
export type Lesson = { id: string; topic: string; goals: string };
export type Found = { id: string; grade: number; subject: string; course: string; kind: '' | 'b' | 't'; term: number; no?: number; section: string; topic: string; objective: string; exam?: string };
export const SUBJECTS: string[];
export function hasTests(subject: number): boolean;
export function hasTerm(subject: number): boolean;
export function testsOf(grade: number, course: Course): { id: string; term: number; no: number; name: string; lessons: Lesson[]; last: string }[];
export function lessonsOf(grade: number, course: Course): { term: number; name: string; lessons: Lesson[] }[];
export function find(book: Record<number, Course[]>, id: string): Found | null;
