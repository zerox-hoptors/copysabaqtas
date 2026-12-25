export type Vals = Record<string, number>;
export type Read = Record<string, number | string>;
export const CALC: Record<string, (v: any) => Read>;
export const G: number[], FLUID: number[], WORK: number[], ELEMENTS: string[][];
export const MOLS: { f: string; angle: number; shape: string; polar: string }[];
export function shells(z: number): number[];
export function strand(n: number, gc: number): string[];
