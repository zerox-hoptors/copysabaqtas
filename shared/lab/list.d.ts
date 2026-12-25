export type Lab = { id: string; grade: number; subject: string; name: string; ask: string; free: boolean };
export const LABS: Lab[];
export function labOf(id: string): Lab | null;
