export interface Translator { (text: string, n?: number): string; /** Learns whole sentences; the second meaning of the same key wins. */ add(more: Record<string, string>): void; /** Text of a document: line by line, with **bold** parts. */ rich(text: string): string }
/** Returns the text in the other language, or the same text when the dictionary does not know it. `n` is the number standing before it. */
export function translator(dict: Record<string, string>): Translator;
export function num(s: unknown): number | undefined;
