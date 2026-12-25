export type Period = 'month' | 'year';
export const PRICES: Record<Period, number>;
export const PERIODS: Record<Period, string>;
export const KASPI: string;
export const GRADES: number[];
export function pickGrades(v: unknown): number[];
export function total(grades: number[], period: Period): number;
