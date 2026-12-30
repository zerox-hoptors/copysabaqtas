import type { Found } from './plan.js';
export type ExamOptions = { points?: number; variant?: number; pupil?: boolean };
export type Exam = { kind: 'БЖБ' | 'ТЖБ' | 'Аралық бағалау'; max: number; lang: string; l: Found; objectives: string[]; tasks: { topic?: string; text: string; type: string; typeNo: number; source?: string; objective: string; criterion: string; work: boolean; space?: string; level: string; answer: string; points: number; descriptors: { text: string; points: number }[] }[] };
/** The range of marks offered for a kind of test. */
export const MARKS: Record<Exam['kind'], [number, number]>;
export function examOf(id: string, o?: ExamOptions): Promise<Exam | null>;
export function examDoc(id: string, o?: ExamOptions): Promise<{ md: string; kind: Exam['kind']; max: number; l: Found } | null>;
