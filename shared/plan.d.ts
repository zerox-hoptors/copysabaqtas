export type Course = { s: number; h: number; name?: string; sections: [number, string, [string, string][]][] };
export type Lesson = { id: string; topic: string; goals: string };
export type Found = { id: string; grade: number; subject: string; course: string; kind: '' | 'b' | 't'; term: number; section: string; topic: string; objective: string; exam?: string };
export const SUBJECTS: string[];
export function hasTests(subject: number): boolean;
export function lessonsOf(grade: number, course: Course): { term: number; name: string; key: string; lessons: Lesson[] }[];
export function find(book: Record<number, Course[]>, id: string): Found | null;
