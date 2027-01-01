import type { Block } from './index.js';
export function textsOfPlan(blocks: Block[]): string[];
export function planHtml(blocks: Block[], say?: (s: string) => string, qr?: string, draw?: ((b: Extract<Block, { k: 'art' }>) => string) | null): string;
export function planText(blocks: Block[], say?: (s: string) => string): string;
