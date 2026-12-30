export type Words = Record<'sheet' | 'name' | 'cls' | 'day' | 'more' | 'test' | 'circle' | 'left' | 'right' | 'bank' | 'reflect' | 'key', string> & { grade(g: number): string; level(x: string): string; skill: string[]; faces: string[] };
export const T: Record<'kk' | 'ru' | 'en', Words>;
