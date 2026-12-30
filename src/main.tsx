import '@fontsource-variable/golos-text';
import '@fontsource-variable/geologica';
import './style.css';
import './games.css';
import './tex.css';
import './tex';
import { lazy, StrictMode, Suspense, useCallback, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Award, BookOpen, Bot, CalendarDays, ClipboardList, CreditCard, FlaskConical, Gamepad2, GraduationCap, Home, LibraryBig, LogOut, Menu, ShieldCheck, Table2, Trophy, X } from 'lucide-react';
import { App, call, go, next, useRoute, type Status, type User } from './api';
import { loadLang } from './lang';
import { Avatar, LangSwitch, Logo, Note, Spin, Open } from './ui';
import { Forgot, Landing, Login, Register } from './pages/Landing';
import { Dashboard } from './pages/Home';
import { Arena } from './pages/Games';
import { Host, Join } from './pages/Live';
import './media/media.css';
import { Profile } from './pages/Profile';
import './lessons.css';
import './lab.css';
import './site.css';
import './motion.css';
import { startMotion } from './motion';
import { LessonPage, LessonsPage } from './pages/Lessons';
import { TablePage } from './pages/Table';
import { YearPage } from './pages/Year';
import { BooksPage } from './pages/Books';
import { PricePage } from './pages/Price';
import { JournalPage } from './pages/Journal';
import { LettersPage } from './pages/Desk';
import { setTariff } from './pages/Price';
import { NoticeBar } from './ui';
import { LabPage, LabsPage } from './pages/Lab';
import { OlympPage, UbtPage } from './pages/Ubt';
import { Pult, Teach } from './pages/Teach';
import { Helper } from './pages/Chat';

const Quest = lazy(() => import('./pages/Quest').then(m => ({ default: m.QuestHost }))), QuestJoin = lazy(() => import('./pages/Quest').then(m => ({ default: m.QuestJoin })));
const Awards = lazy(() => import('./pages/Award').then(m => ({ default: m.AwardPage })));
const Admin = lazy(() => import('./pages/Admin').then(m => ({ default: m.Admin })));
const NAV = [['app', 'Басты бет', Home], ['table', 'Кестем', CalendarDays], ['lessons', 'Сабақтар', BookOpen], ['year', 'ҚТЖ', Table2], ['books', 'Оқулықтар', LibraryBig], ['journal', 'Журнал', ClipboardList], ['awards', 'Грамота', Award], ['labs', 'Зертхана', FlaskConical], ['games', 'Ойындар', Gamepad2], ['ubt', 'ҰБТ', GraduationCap], ['olymp', 'Олимпиада', Trophy], ['chat', 'ЖИ көмекші', Bot], ['price', 'Жазылым', CreditCard]] as const;
/** The places a teacher opens most, always at the thumb on a phone. */
const DOCK = [['app', 'Басты', Home], ['lessons', 'Сабақтар', BookOpen], ['year', 'ҚТЖ', Table2], ['games', 'Ойындар', Gamepad2]] as const;

function Root() {
  const [page, id, sub] = useRoute(), [user, setUser] = useState<User | null | undefined>(undefined), [status, setStatus] = useState<Status>({ db: true, ai: false, admin: true }), [msg, setMsg] = useState<{ s: string; bad?: boolean; n: number } | null>(null), [open, setOpen] = useState(false);
  const reload = useCallback(async () => {
    const [m, s] = await Promise.allSettled([call<{ user: User | null }>('GET', 'me'), call<Status>('GET', 'status')]);
    setUser(m.status === 'fulfilled' ? m.value.user : null);
    if (s.status === 'fulfilled') { setTariff(s.value.tariff); setStatus(s.value) }
  }, []);
  const toast = useCallback((s: string, bad?: boolean) => setMsg({ s, bad, n: Date.now() }), []);
  useEffect(() => { reload() }, [reload]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 4500); return () => clearTimeout(t) }, [msg]);
  useEffect(() => setOpen(false), [page, id, sub]);
  const open2 = ['', 'login', 'register', 'forgot', 'arena', 'join', 'q', 'lessons', 'lesson', 'board', 'pult', 'labs', 'lab', 'ubt', 'olymp', 'year', 'books', 'awards'].includes(page);
  useEffect(() => { if (user === null && !open2) go('login'); if (user && (page === 'login' || page === 'register' || page === 'forgot')) go(next()) }, [user, page, open2]);

  let view;
  if (page === 'join') view = <Join key={id} code={id || ''} />;
  else if (page === 'q') view = <Suspense fallback={<Spin />}><QuestJoin key={id} code={id || ''} /></Suspense>;
  else if (page === 'arena') view = <Arena open />;
  else if (page === 'pult') view = <Pult key={id} token={id || ''} />;
  else if (user === undefined) view = <Spin />;
  else if (!page) view = <Landing />;
  else if (page === 'board') view = <Teach key={id} id={id || ''} />;
  else if (!user && page === 'lessons') view = <Open><LessonsPage g={id} s={sub} /></Open>;
  else if (!user && page === 'lesson') view = <Open><LessonPage key={id} id={id || ''} /></Open>;
  else if (!user && ['labs', 'lab', 'ubt', 'olymp'].includes(page)) view = <Open>{page === 'labs' ? <LabsPage key={id} first={id} /> : page === 'lab' ? <LabPage key={id} id={id || ''} /> : page === 'ubt' ? <UbtPage /> : <OlympPage first={id} />}</Open>;
  else if (!user && page === 'year') view = <Open><YearPage g={id} s={sub} /></Open>;
  else if (!user && page === 'awards') view = <Open><Suspense fallback={<Spin />}><Awards /></Suspense></Open>;
  else if (!user && page === 'books') view = <Open><BooksPage g={id} /></Open>;
  else if (!user) view = page === 'register' ? <Register invite={id} /> : page === 'forgot' ? <Forgot /> : <Login />;
  else if (page === 'quest') view = <Suspense fallback={<Spin />}><Quest key={id} id={id} /></Suspense>;
  else if (page === 'live') view = <Host key={id} id={id} />;
  else {
    const body = page === 'lessons' ? <LessonsPage g={id} s={sub} /> : page === 'lesson' ? <LessonPage key={id} id={id || ''} /> : page === 'labs' ? <LabsPage key={id} first={id} /> : page === 'lab' ? <LabPage key={id} id={id || ''} /> : page === 'ubt' ? <UbtPage /> : page === 'olymp' ? <OlympPage first={id} /> : page === 'table' ? <TablePage /> : page === 'year' ? <YearPage g={id} s={sub} /> : page === 'awards' ? <Awards /> : page === 'books' ? <BooksPage g={id} /> : page === 'letters' ? <LettersPage /> : page === 'journal' ? <JournalPage id={id} /> : page === 'price' ? <PricePage first={id} /> : page === 'games' ? <Arena /> : page === 'chat' ? <Helper tab={id} /> : page === 'profile' ? <Profile key={user.photo + user.name} /> : page === 'admin' && user.role === 'admin' ? <Admin /> : <Dashboard />;
    const here = page === 'lesson' ? 'lessons' : page === 'lab' ? 'labs' : page || 'app';
    const item = (p: string, name: string, I: typeof Home) => <li key={p}><a href={'#/' + p} aria-current={here === p ? 'page' : undefined}><I size={22} /><span>{name}</span></a></li>;
    view = <div className="shell"><div className="phonebar"><a href="#/app"><Logo /></a><LangSwitch /><a href="#/profile" aria-label="Профиль"><Avatar name={user.name} photo={user.photo} size={36} /></a></div>
      <nav className={open ? 'rail open' : 'rail'} aria-label="Негізгі мәзір"><a href="#/" className="home" aria-label="Sabaq-time"><img src="/icon.svg?v=3" alt="" width="44" height="44" /></a>
        <ul>{NAV.map(([p, name, I]) => item(p, name, I))}{user.role === 'admin' && item('admin', 'Әкімші', ShieldCheck)}</ul>
        <div className="me"><LangSwitch /><a href="#/profile" aria-current={here === 'profile' ? 'page' : undefined}><Avatar name={user.name} photo={user.photo} size={38} /><span>Профиль</span></a><button aria-label="Шығу" onClick={async () => { await call('POST', 'logout', {}).catch(() => {}); setUser(null); go('') }}><LogOut size={20} /><span>Шығу</span></button></div></nav>
      <main className="work">{status.notice && <NoticeBar n={status.notice} />}<Suspense fallback={<Spin />}>{body}</Suspense></main>
      <nav className="dock" aria-label="Жылдам мәзір">{DOCK.map(([p, name, I]) => <a key={p} href={'#/' + p} aria-current={!open && here === p ? 'page' : undefined}><I size={22} />{name}</a>)}<button aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}Мәзір</button></nav></div>;
  }
  return <App.Provider value={{ user: user ?? null, status, reload, toast }}>{!status.db && <Note bad>Дерекқор қосылмаған. Серверге TURSO_DATABASE_URL мен TURSO_AUTH_TOKEN енгізу керек; оған дейін аккаунтқа кіру мен тіркелу жұмыс істемейді.</Note>}{view}{msg && <div key={msg.n} className={'toast' + (msg.bad ? ' bad' : '')} role={msg.bad ? 'alert' : 'status'}>{msg.s}</div>}</App.Provider>;
}
/** Older Android WebViews report no status-bar inset even when the app draws under it; reserve a usual bar's height there. */
function clearStatusBar() {
  const cap = (window as { Capacitor?: { getPlatform?: () => string } }).Capacitor;
  if (cap?.getPlatform?.() !== 'android') return;
  const root = document.documentElement, probe = document.createElement('div');
  probe.style.cssText = 'position:fixed;visibility:hidden;height:env(safe-area-inset-top,0px)';
  document.body.append(probe);
  const fit = () => { const under = !probe.offsetHeight && innerHeight >= screen.height - 1; if (under) root.style.setProperty('--sat', '36px'); else root.style.removeProperty('--sat') };
  fit(); addEventListener('resize', fit);
}
clearStatusBar();
startMotion();
loadLang().then(() => createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>));
