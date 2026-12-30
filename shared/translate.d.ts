/** Returns the text in the other language, or the same text when the dictionary does not know it. `n` is the number standing before it. */
export function translator(dict: Record<string, string>): (text: string, n?: number) => string;
export function num(s: unknown): number | undefined;
