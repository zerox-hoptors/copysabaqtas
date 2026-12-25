/** title, authors, year, publisher, 1 = leaves the list on 1 January 2027, 2 = only in earlier editions of the list */
export type Book = [string, string, number, string, number?];
declare const books: Record<number, Book[]>;
export default books;
