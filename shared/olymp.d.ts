export const SETS: number;
export function olympOf(grade: number): Record<string, string>;
export function olympId(grade: number, s: string, v: number): string;
export function olympSet(id: string): { id: string; grade: number; v: number; name: string; part: 'one' } | null;
