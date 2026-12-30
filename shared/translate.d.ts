export interface Translator {
  (text: string, n?: number): string;
  /** Learns whole sentences; the second meaning of the same key wins. `plain`: they are not goals of the programme. */
  add(more: Record<string, string>, plain?: boolean): void;
  /** Text of a document: line by line, with **bold** parts. */
  rich(text: string): string;
  /** The smallest pieces of these texts that have no translation yet. */
  missing(texts: string[]): string[];
}
/** Returns the text in the other language, or the same text when the dictionary does not know it. `n` is the number standing before it. */
export function translator(dict: Record<string, string>, loose?: (key: string) => boolean): Translator;
export function num(s: unknown): number | undefined;
