export const STEPS: string[];
export const PLACES: Record<string, [string, RegExp | null]>;
export function placeOf(from: string, referrer: string, host: string): string;
export function known(w: unknown): boolean;
