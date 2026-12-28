import type { Core } from '../lesson.js';
export const DECKS: Record<string, () => Promise<Record<string, Core>>>;
export function written(id: string): Promise<Core | null>;
export function gathered(id: string): Promise<Core | null>;
export function lessonDeck(id: string, ready?: Core | null): Promise<{ core: Core; own: boolean; full: boolean } | null>;
