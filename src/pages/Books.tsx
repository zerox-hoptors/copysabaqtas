import books, { type Book } from '../../shared/books.js';
import { GRADES } from '../../shared/price.js';

const LIST = 'https://adilet.zan.kz/kaz/docs/';
const count = Object.values(books).flat().filter(b => b[2] >= 2026).length;
/** The textbooks a Kazakh-medium school may use, by the minister's order. */
export function BooksPage({ g }: { g?: string }) {
  const kept = Number(localStorage.getItem('grade')), gone = new Date() >= new Date('2027-01-01T00:00'), grade = GRADES.includes(Number(g)) ? Number(g) : GRADES.includes(kept) ? kept : 5, all = books[grade] || [], past = (b: Book) => b[4] === 2 || (gone && b[4] === 1), old = all.filter(past).sort((a, b) => b[2] - a[2]), list = all.filter(b => !past(b)).sort((a, b) => +(b[2] >= 2026) - +(a[2] >= 2026));
  return <><h1>Оқулықтар</h1><p className="sub">Қазақ тілінде оқытатын мектептерге министрлік рұқсат берген оқулықтар. 2026 жылы {count} жаңа оқулық қосылды.</p>
    <nav className="gradebar" aria-label="Сынып">{GRADES.map(x => <a key={x} href={'#/books/' + x} aria-label={`${x}-сынып`} aria-current={x === grade ? 'page' : undefined}>{x}</a>)}<span>сынып</span></nav>
    <ul className="books">{list.map((b, i) => <li key={i} className={b[2] >= 2026 ? 'new' : b[4] ? 'old' : ''}><b>{b[0]}</b><span>{b[1]}</span><small>{b[3]}, {b[2]}</small>{b[2] >= 2026 ? <em>2026 жаңа</em> : b[4] ? <em>2027 жылғы 1 қаңтардан тізімнен шығады</em> : null}</li>)}</ul>
    {old.length > 0 && <><h2>Бұрынғы басылымдар, 2018 жылдан бері</h2><p className="sub">Бұлар ресми тізімнің бұрынғы нұсқаларында болған, қазіргі тізімде жоқ. Қосымша материал ретінде қарауға болады.</p><ul className="books">{old.map((b, i) => <li key={i} className="past"><b>{b[0]}</b><span>{b[1]}</span><small>{b[3]}, {b[2]}</small></li>)}</ul></>}
    <p className="sub">Дереккөзі: <a href={LIST + 'V2000020708'} target="_blank" rel="noreferrer">2020 жылғы 22 мамырдағы №216 бұйрық</a>, 2026 жылғы қарашаға дейінгі өзгерістерімен{old.length > 0 && <>, бұрынғылары осы бұйрықтың 2020–2025 жылғы нұсқалары мен <a href={LIST + 'V1300008890'} target="_blank" rel="noreferrer">2013 жылғы №400 бұйрықтан</a></>}. Оқулық мәтіні авторлық құқықпен қорғалған, сондықтан сайтта тек тізімі бар. Сабақтар оқу бағдарламасы бойынша құрастырылады.</p></>;
}
