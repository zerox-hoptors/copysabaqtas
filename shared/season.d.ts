export type Season = 'winter' | 'spring' | 'summer' | 'autumn';
export type Choice = { mode: Season | 'auto' | 'off'; move: boolean };
export const SEASONS: Record<Season, string>;
export const USUAL: Choice;
export function seasonOf(t?: number): Season;
export function seasonNow(s?: Choice | null, t?: number): Season | '';
export function choiceOf(b: unknown): Choice | null;
