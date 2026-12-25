import books from '../../shared/books.js';
import { GRADES } from '../../shared/price.js';

const count = Object.values(books).flat().filter(b => b[2] >= 2026).length;
/** The textbooks a Kazakh-medium school may use, by the minister's order. */
export function BooksPage({ g }: { g?: string }) {
  const kept = Number(localStorage.getItem('grade')), grade = GRADES.includes(Number(g)) ? Number(g) : GRADES.includes(kept) ? kept : 5, list = [...(books[grade] || [])].sort((a, b) => +(b[2] >= 2026) - +(a[2] >= 2026)), gone = new Date() >= new Date('2027-01-01T00:00');
  return <><h1>Оқулықтар</h1><p className="sub">Қазақ тілінде оқытатын мектептерге министрлік рұқсат берген оқулықтар. 2026 жылы {count} жаңа оқулық қосылды.</p>
    <nav className="gradebar" aria-label="Сынып">{GRADES.map(x => <a key={x} href={'#/books/' + x} aria-label={`${x}-сынып`} aria-current={x === grade ? 'page' : undefined}>{x}</a>)}<span>сынып</span></nav>
    <ul className="books">{list.filter(b => !(gone && b[4])).map((b, i) => <li key={i} className={b[2] >= 2026 ? 'new' : b[4] ? 'old' : ''}><b>{b[0]}</b><span>{b[1]}</span><small>{b[3]}, {b[2]}</small>{b[2] >= 2026 ? <em>2026 жаңа</em> : b[4] ? <em>2027 жылғы 1 қаңтардан тізімнен шығады</em> : null}</li>)}</ul>
    <p className="sub">Дереккөзі: <a href="https://adilet.zan.kz/kaz/docs/V2000020708" target="_blank" rel="noreferrer">2020 жылғы 22 мамырдағы №216 бұйрық</a>, 2026 жылғы қарашаға дейінгі өзгерістерімен. Оқулық мәтіні авторлық құқықпен қорғалған, сондықтан сайтта тек тізімі бар. Сабақтар оқу бағдарламасы бойынша құрастырылады.</p></>;
}
