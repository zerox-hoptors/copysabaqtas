import { SeasonHero } from '../Season';
import { Rate } from './Rate';
import { useMemo, useState } from 'react';
import { ArrowRight, CalendarPlus, ChevronLeft, ChevronRight, Pencil } from 'lucide-react';
import { isoOf, lessonsOn, shift, termAt, weekday, type Table } from '../../shared/table.js';
import { SUBJECTS, useApp } from '../api';
import { art, subjectArt } from '../art';
import { Clock, DAYS, dayName, rowLink, SHORT, termLine, useNow, WeekBoard } from '../board';
import { ART3D, MODES } from '../games/list';
import { title, usePlans, useTable } from '../plans';
import { Note, Spin } from '../ui';
import { TermStrip } from './Term';

const TOOLS = [['Дайын сабақтар', '1–11-сынып, ҚМЖ-сымен', 'lessons', art('plan')], ['ҚТЖ', 'Жылдық жоспар күндерімен', 'year', art('globe')], ['Оқулықтар', 'Министрлік бекіткен тізім', 'books', art('books')], ['Үй жұмысы', 'Кітап тақырыбынан тест, сілтемемен', 'homework', art('home')], ['БЖБ, ТЖБ', 'Кітаптағы бөлім мен тақырыптан', 'chat/exam', art('bzhb')], ['Грамота', 'Есімін жазсаңыз, дайын болады', 'awards', art('award')], ['3D зертхана', 'Қолмен істелетін тәжірибе', 'labs', art('phys')], ['Ойындар', `${MODES.length} ойын, тірі жарыс, 3D квест`, 'games', ART3D.race], ['ҰБТ сынағы', 'Толық нұсқа және талдау', 'ubt', art('exam')], ['Олимпиада', 'Деңгейлік жинақтар', 'olymp', art('test')], ['ЖИ көмекші', 'Дәптер тексеру, БЖБ талдауы', 'chat', art('robot')]];

/** One school day of this teacher, with topics from the year plan. */
function Day({ table }: { table: Table }) {
  const now = useNow(20_000), today = isoOf(now), terms = table.terms || undefined, first = weekday(today) === 6 ? shift(today, 1) : today, [day, setDay] = useState(first), plans = usePlans(table.slots.map(x => x.g));
  const monday = shift(day, -weekday(day)), week = Array.from({ length: 6 }, (_, i) => shift(monday, i)), list = useMemo(() => plans ? lessonsOn(day, table.slots, plans, terms) : null, [plans, day, table]);
  const min = (t: string) => +t.slice(0, 2) * 60 + +t.slice(3), at = now.getHours() * 60 + now.getMinutes(), on = termAt(day, terms)?.on;
  return <section className="flap day" aria-label="Сабақ кестесі"><header><button className="icon" aria-label="Алдыңғы апта" onClick={() => setDay(shift(day, -7))}><ChevronLeft size={22} /></button>
    <div className="week" role="group" aria-label="Күн">{week.map((d, i) => <button key={d} aria-pressed={d === day} aria-label={`${DAYS[i]}, ${dayName(d)}`} onClick={() => setDay(d)}><span>{SHORT[i]}</span><b>{+d.slice(8)}</b>{d === today && <i>бүгін</i>}</button>)}</div>
    <button className="icon" aria-label="Келесі апта" onClick={() => setDay(shift(day, 7))}><ChevronRight size={22} /></button></header>
    <h2>{DAYS[weekday(day)]}, {dayName(day)}<small>{termLine(day, terms)}</small></h2>
    {!list ? <Spin /> : !list.length ? <p className="none">Бұл күні сабағыңыз жоқ.</p> : <ol>{list.map(({ slot: x, row }, i) => { const live = day === today && on && row && at >= min(x.t) && at < min(x.t) + 45, course = plans![x.g]?.find(c => c.s === x.s), body = <><time><b>{x.t}</b>{x.g}{x.l && ` ${x.l}`}</time><img src={subjectArt(SUBJECTS[x.s])} alt="" width="800" height="600" /><span>{row ? row.topic : on ? 'Бұл күн — демалыс не мереке' : 'Демалыс кезі'}<small>{course ? title(course) : SUBJECTS[x.s]}{row?.note && <em>{row.note}</em>}{live && <em className="live2">қазір</em>}</small></span></>; return <li key={i} className={live ? 'now' : ''}>{row ? <a href={rowLink(row)}>{body}<ArrowRight size={20} /></a> : <div>{body}</div>}</li> })}</ol>}
    <footer><a href="#/table"><Pencil size={16} />Кестені өзгерту</a></footer></section>;
}
export function Dashboard() {
  const { user, status } = useApp(), { table, error } = useTable(), today = isoOf(new Date());
  return <><div className="hello"><Clock /><div><h1>Сәлеметсіз бе, {user!.name}!</h1><p>{DAYS[weekday(today)]}, {dayName(today)}. <span className="nb">{termLine(today, table?.terms || undefined)}</span></p></div></div>
    {!status.ai && <Note>ЖИ әлі қосылмаған, сондықтан жаңа сабақ дайындалмайды. {user!.role === 'admin' ? 'Серверге GEMINI_API_KEY не OPENAI_API_KEY енгізіңіз.' : 'Әкімшіге хабарласыңыз.'}</Note>}
    {error ? <Note bad>{error}</Note> : !table ? <Spin /> : table.slots.length ? <Day table={table} /> : <div className="setup1"><SeasonHero /><div><h2>Кестеңізді бір рет енгізіңіз</h2><p>Содан кейін күн сайын қай сыныпқа қай тақырып өтетіні осы жерде дайын тұрады. Тақырып пен оқу мақсаты ресми бағдарламадан алынады.</p><a className="btn gold big" href="#/table"><CalendarPlus size={20} />Кесте құру</a></div><WeekBoard /></div>}
    {(table || error) && <TermStrip terms={table?.terms || undefined} />}
    <h2 className="h">Бөлімдер</h2><ul className="tools8">{TOOLS.map(([n, about, to, pic]) => <li key={to}><a href={'#/' + to}><img src={pic} alt="" width="800" height="600" /><b>{n}</b><span>{about}</span></a></li>)}</ul><Rate kind="site" title="Sabaq-time сізге ұнай ма?" once /></>;
}
