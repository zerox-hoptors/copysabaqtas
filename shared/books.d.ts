/** title, authors, year, publisher, 1 = leaves the list on 1 January 2027 */
export type Book = [string, string, number, string, number?];
declare const books: Record<number, Book[]>;
export default books;
