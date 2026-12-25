import { art, subjectArt } from '../art';
import { ART3D, MODES } from '../games/list';
import { useApp } from '../api';
import lensPic from '../assets/lab/ohm.webp';
import { GRADES } from '../../shared/price.js';
import questArt from '../assets/quest.webp';
import { Note } from '../ui';

const START: [string, string, string, string][] = [['Дайын сабақтар', 'Презентация, ҚМЖ, тест, бейне', 'lessons', art('books')], ['3D зертхана', 'Тәжірибе, өлшеу, есеп', 'labs', lensPic], ['ҰБТ сынағы', '120 тапсырма, 140 балл', 'ubt', art('exam')], ['Олимпиада', '1–11-сынып жинақтары', 'olymp', subjectArt('Математика')],
  ['Ойындар', `${MODES.length} ойын, тақтада ойналады`, 'games', ART3D.race], ['Тірі жарыс', 'Оқушылар телефоннан кіреді', 'games/live', ART3D.space], ['3D квест', 'Топтар бөлмеден қашып шығады', 'games/quest', questArt], ['ЖИ көмекші', 'Сұрағыңызға бірден жауап', 'chat', subjectArt('Информатика')]];
export function Dashboard() {
  const { user, status } = useApp();
  return <><h1>Қайырлы күн, {user!.name}!</h1>
    <div className="gradebar" role="group" aria-label="Сынып сабақтары"><span>Сабақтар:</span>{GRADES.map(g => <a key={g} href={'#/lessons/' + g} aria-label={`${g}-сынып сабақтары`}>{g}</a>)}</div>
    <div className="quick">{START.map(([n, about, to, pic]) => <a key={n} href={'#/' + to} className="pic"><img src={pic} alt="" width="800" height="600" /><b>{n}</b><span>{about}</span></a>)}</div>
    {!status.ai && <Note>ЖИ әлі қосылмаған, сондықтан жаңа сабақ дайындалмайды. {user!.role === 'admin' ? 'Серверге GEMINI_API_KEY не OPENAI_API_KEY енгізіңіз.' : 'Әкімшіге хабарласыңыз.'}</Note>}</>;
}
