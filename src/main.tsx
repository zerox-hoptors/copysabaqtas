import '@fontsource-variable/golos-text';
import '@fontsource-variable/geologica';
import './style.css';
import './games.css';
import './tex.css';
import './tex';
import './slide.css';
import './sheet.css';
import './lab.css';
import { Component, lazy, StrictMode, Suspense, useCallback, useEffect, useState, type ComponentType, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import { Award, BookOpen, Bot, CalendarDays, ClipboardList, CreditCard, FlaskConical, Gamepad2, GraduationCap, Home, LibraryBig, LogOut, Menu, NotebookPen, ShieldCheck, Table2, Trophy, X } from 'lucide-react';
import { App, call, go, next, useRoute, type Status, type User } from './api';
import { loadLang } from './lang';
import { Avatar, LangSwitch, Logo, Note, Spin, Open } from './ui';
import { counting, saw } from './seen';
import { Forgot, Landing, Login, Register } from './pages/Landing';
import './media/media.css';
import './lessons.css';
import './site.css';
import './motion.css';
import { GetApp, NewApp } from './pages/GetApp';
import { CodePage, Pass, Signed, ToApp } from './pages/Social';
import { startMotion } from './motion';
import { startAgents } from './webmcp';
import { setTariff } from './pages/Price';
import { keepSeason, keptSeason, Season } from './Season';
import { NoticeBar } from './ui';

// Every page is a file of its own: a visitor reads only the one that is open.
const FILES = {
  home: () => import('./pages/Home'), games: () => import('./pages/Games'), live: () => import('./pages/Live'), profile: () => import('./pages/Profile'), lessons: () => import('./pages/Lessons'), table: () => import('./pages/Table'),
  year: () => import('./pages/Year'), books: () => import('./pages/Books'), price: () => import('./pages/Price'), journal: () => import('./pages/Journal'), desk: () => import('./pages/Desk'), labs: () => import('./pages/Lab'),
  homework: () => import('./pages/Homework'), ubt: () => import('./pages/Ubt'), teach: () => import('./pages/Teach'), chat: () => import('./pages/Chat'), quest: () => import('./pages/Quest'), awards: () => import('./pages/Award'), admin: () => import('./pages/Admin'),
};
/** After an update of the site the old files are gone, so a page that did not come is asked for once more by reading the site anew. */
const renew = () => { try { if (!navigator.onLine || Date.now() - Number(sessionStorage.getItem('renewed')) < 60_000) return; sessionStorage.setItem('renewed', String(Date.now())); location.reload() } catch { /* private window */ } };
/** A tab left open for days still shows the old site. When it comes back and nothing has been typed yet, it is read anew. */
let looked = Date.now();
const fresh = async () => {
  if (import.meta.env.DEV || Date.now() - looked < 300_000 || !['', 'login', 'register'].includes(location.hash.split('/')[1] || '')) return; looked = Date.now();
  const own = document.querySelector<HTMLScriptElement>('script[type=module][src*="/assets/"]')?.src.split('/').pop(), now = await fetch('/', { cache: 'no-store' }).then(r => r.ok ? r.text() : '').catch(() => '');
  if (own && now.includes('/assets/') && !now.includes(own) && ![...document.querySelectorAll('input')].some(i => i.value)) renew();
};
const here = new Map<unknown, unknown>(), take = <M,>(load: () => Promise<M>) => load().then(m => { here.set(load, m); return m });
/** A page whose file has already come is drawn at once, without a turn of the waiting sign. */
const late = <M, P extends object>(load: () => Promise<M>, pick: (m: M) => ComponentType<P>) => {
  const Later = lazy(() => take(load).then(m => ({ default: pick(m) }), e => { renew(); throw e })) as unknown as ComponentType<P>;
  return function Page(p: P) { const [Now] = useState<ComponentType<P>>(() => here.has(load) ? pick(here.get(load) as M) : Later); return <Now {...p} /> };
};
const Dashboard = late(FILES.home, m => m.Dashboard), Arena = late(FILES.games, m => m.Arena), Host = late(FILES.live, m => m.Host), Join = late(FILES.live, m => m.Join);
const Profile = late(FILES.profile, m => m.Profile), LessonsPage = late(FILES.lessons, m => m.LessonsPage), LessonPage = late(FILES.lessons, m => m.LessonPage), TablePage = late(FILES.table, m => m.TablePage);
const YearPage = late(FILES.year, m => m.YearPage), BooksPage = late(FILES.books, m => m.BooksPage), PricePage = late(FILES.price, m => m.PricePage), JournalPage = late(FILES.journal, m => m.JournalPage);
const LettersPage = late(FILES.desk, m => m.LettersPage), LabPage = late(FILES.labs, m => m.LabPage), LabsPage = late(FILES.labs, m => m.LabsPage), UbtPage = late(FILES.ubt, m => m.UbtPage), OlympPage = late(FILES.ubt, m => m.OlympPage);
const Pult = late(FILES.teach, m => m.Pult), Teach = late(FILES.teach, m => m.Teach), Helper = late(FILES.chat, m => m.Helper), Quest = late(FILES.quest, m => m.QuestHost), QuestJoin = late(FILES.quest, m => m.QuestJoin);
const HomeworkPage = late(FILES.homework, m => m.HomeworkPage), Solve = late(FILES.homework, m => m.Solve);
const Awards = late(FILES.awards, m => m.AwardPage), Admin = late(FILES.admin, m => m.Admin);
/** The file behind an address. It starts coming when a finger or a mouse is on the link, before the click itself. */
const fileOf = (page: string) => FILES[({ app: 'home', h: 'homework', lesson: 'lessons', arena: 'games', join: 'live', q: 'quest', board: 'teach', pult: 'teach', letters: 'desk', lab: 'labs', olymp: 'ubt' } as Record<string, keyof typeof FILES>)[page] ?? page as keyof typeof FILES];
const early = (e: Event) => { const a = (e.target as Element).closest?.('a[href^="#/"]'), f = a && fileOf(a.getAttribute('href')!.slice(2).split('/')[0]); if (f && !here.has(f)) take(f as () => Promise<unknown>).catch(() => {}) };
for (const name of ['pointerover', 'touchstart', 'focusin']) addEventListener(name, early, { passive: true });
const NAV = [['app', 'Басты бет', Home], ['table', 'Кестем', CalendarDays], ['lessons', 'Сабақтар', BookOpen], ['year', 'ҚТЖ', Table2], ['books', 'Оқулықтар', LibraryBig], ['homework', 'Үй жұмысы', NotebookPen], ['journal', 'Журнал', ClipboardList], ['awards', 'Грамота', Award], ['labs', 'Зертхана', FlaskConical], ['games', 'Ойындар', Gamepad2], ['ubt', 'ҰБТ', GraduationCap], ['olymp', 'Олимпиада', Trophy], ['chat', 'ЖИ көмекші', Bot], ['price', 'Жазылым', CreditCard]] as const;
/** The places a teacher opens most, always at the thumb on a phone. */
const DOCK = [['app', 'Басты', Home], ['lessons', 'Сабақтар', BookOpen], ['year', 'ҚТЖ', Table2], ['games', 'Ойындар', Gamepad2]] as const;

/** Without the internet a page may fail to come; the rest of the site stays. */
class Net extends Component<{ children: ReactNode }, { bad: boolean }> {
  state = { bad: false };
  static getDerivedStateFromError() { return { bad: true } }
  render() { return this.state.bad ? <div className="arena"><main className="work"><Note bad>Бет ашылмады. Интернетті тексеріп, қайталап көріңіз.</Note><p><button className="btn" onClick={() => location.reload()}>Қайталау</button></p></main></div> : this.props.children }
}

function Root() {
  const [page, id, sub, more] = useRoute(), [user, setUser] = useState<User | null | undefined>(undefined), [status, setStatus] = useState<Status>(() => ({ db: true, ai: false, admin: true, season: keptSeason() })), [msg, setMsg] = useState<{ s: string; bad?: boolean; n: number } | null>(null), [open, setOpen] = useState(false);
  const reload = useCallback(async () => {
    const [m, s] = await Promise.allSettled([call<{ user: User | null }>('GET', 'me'), call<Status>('GET', 'status')]);
    setUser(m.status === 'fulfilled' ? m.value.user : null);
    if (s.status === 'fulfilled') { setTariff(s.value.tariff); setStatus(s.value); keepSeason(s.value) }
  }, []);
  const toast = useCallback((s: string, bad?: boolean) => setMsg({ s, bad, n: Date.now() }), []);
  useEffect(() => { reload() }, [reload]);
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 4500); return () => clearTimeout(t) }, [msg]);
  useEffect(() => setOpen(false), [page, id, sub]);
  const open2 = ['', 'login', 'register', 'forgot', 'arena', 'join', 'q', 'h', 'lessons', 'lesson', 'board', 'pult', 'labs', 'lab', 'ubt', 'olymp', 'year', 'books', 'awards', 'code', 'pass', 'signed'].includes(page);
  useEffect(() => { if (user === null && !open2) go('login'); if (user && (page === 'login' || page === 'register' || page === 'forgot')) go(next()) }, [user, page, open2]);

  // The site and the app share one account, so each looks again when it comes back to the screen.
  const id0 = user?.id, known = user !== undefined;
  useEffect(() => {
    if (!known) return;
    let last = Date.now();
    const look = async () => {
      if (document.hidden || Date.now() - last < 5000) return; last = Date.now(); void fresh();
      const m = await call<{ user: User | null }>('GET', 'me').catch(() => null); if (!m || m.user?.id === id0) return;
      setUser(m.user); if (!m.user) { toast('Аккаунттан шықтыңыз.'); go('login') }
    };
    const every = setInterval(() => { if (id0) void look() }, 120_000);
    document.addEventListener('visibilitychange', look); return () => { clearInterval(every); document.removeEventListener('visibilitychange', look) };
  }, [id0, known]);

  const pupil = ['join', 'q', 'h', 'pult'].includes(page);
  useEffect(() => { if (user !== undefined) counting(!pupil && user?.role !== 'admin') }, [user, pupil]);
  useEffect(() => { if (page === 'lesson' || page === 'board') saw('lesson'); if (page === 'register') saw('form') }, [page]);

  let view;
  if (page === 'join') view = <Join key={id} code={id || ''} />;
  else if (page === 'q') view = <QuestJoin key={id} code={id || ''} />;
  else if (page === 'h') view = <Solve key={id} code={id || ''} />;
  else if (page === 'arena') view = <Arena open />;
  else if (page === 'code') view = <CodePage code={id} />;
  else if (page === 'pult') view = <Pult key={id} token={id || ''} />;
  else if (user === undefined) view = <Spin />;
  else if (page === 'signed') view = <Signed code={id || ''} />;
  else if (page === 'pass') view = <Pass word={id || ''} />;
  else if (!page) view = <Landing />;
  else if (page === 'board') view = <Teach key={id} id={id || ''} />;
  else if (!user && page === 'lessons') view = <Open><LessonsPage g={id} s={sub} t={more} /></Open>;
  else if (!user && page === 'lesson') view = <Open><LessonPage key={id} id={id || ''} /></Open>;
  else if (!user && ['labs', 'lab', 'ubt', 'olymp'].includes(page)) view = <Open>{page === 'labs' ? <LabsPage key={id} first={id} /> : page === 'lab' ? <LabPage key={id} id={id || ''} /> : page === 'ubt' ? <UbtPage /> : <OlympPage first={id} />}</Open>;
  else if (!user && page === 'year') view = <Open><YearPage g={id} s={sub} /></Open>;
  else if (!user && page === 'awards') view = <Open><Awards /></Open>;
  else if (!user && page === 'books') view = <Open><BooksPage g={id} /></Open>;
  else if (!user) view = page === 'register' ? <Register invite={id} /> : page === 'forgot' ? <Forgot /> : <Login note={id} />;
  else if (page === 'quest') view = <Quest key={id} id={id} />;
  else if (page === 'live') view = <Host key={id} id={id} />;
  else {
    const body = page === 'lessons' ? <LessonsPage g={id} s={sub} t={more} /> : page === 'lesson' ? <LessonPage key={id} id={id || ''} /> : page === 'labs' ? <LabsPage key={id} first={id} /> : page === 'lab' ? <LabPage key={id} id={id || ''} /> : page === 'ubt' ? <UbtPage /> : page === 'olymp' ? <OlympPage first={id} /> : page === 'table' ? <TablePage /> : page === 'year' ? <YearPage g={id} s={sub} /> : page === 'awards' ? <Awards /> : page === 'books' ? <BooksPage g={id} /> : page === 'letters' ? <LettersPage /> : page === 'homework' ? <HomeworkPage id={id} /> : page === 'journal' ? <JournalPage id={id} /> : page === 'price' ? <PricePage first={id} /> : page === 'games' ? <Arena /> : page === 'chat' ? <Helper tab={id} /> : page === 'profile' ? <><Profile key={user.photo + user.name} note={id} /><GetApp plain /></> : page === 'admin' && user.role === 'admin' ? <Admin /> : <Dashboard />;
    const here = page === 'lesson' ? 'lessons' : page === 'lab' ? 'labs' : page || 'app';
    const item = (p: string, name: string, I: typeof Home) => <li key={p}><a href={'#/' + p} aria-current={here === p ? 'page' : undefined}><I size={22} /><span>{name}</span></a></li>;
    view = <div className="shell"><div className="phonebar"><a href="#/app"><Logo /></a><LangSwitch /><a href="#/profile" aria-label="Профиль"><Avatar name={user.name} photo={user.photo} size={36} /></a></div>
      <nav className={open ? 'rail open' : 'rail'} aria-label="Негізгі мәзір"><a href="#/" className="home" aria-label="Sabaq-time"><img src="/icon.svg?v=3" alt="" width="44" height="44" /></a>
        <ul>{NAV.map(([p, name, I]) => item(p, name, I))}{user.role === 'admin' && item('admin', 'Әкімші', ShieldCheck)}</ul>
        <div className="me"><LangSwitch /><a href="#/profile" aria-current={here === 'profile' ? 'page' : undefined}><Avatar name={user.name} photo={user.photo} size={38} /><span>Профиль</span></a><button aria-label="Шығу" onClick={async () => { await call('POST', 'logout', {}).catch(() => {}); setUser(null); go('') }}><LogOut size={20} /><span>Шығу</span></button></div></nav>
      <main className="work">{status.notice && <NoticeBar n={status.notice} />}<Suspense fallback={<Spin />}>{body}</Suspense></main>
      <nav className="dock" aria-label="Жылдам мәзір">{DOCK.map(([p, name, I]) => <a key={p} href={'#/' + p} aria-current={!open && here === p ? 'page' : undefined}><I size={22} />{name}</a>)}<button aria-expanded={open} onClick={() => setOpen(!open)}>{open ? <X size={22} /> : <Menu size={22} />}Мәзір</button></nav></div>;
  }
  return <App.Provider value={{ user: user ?? null, status, reload, toast }}>{!status.db && <Note bad>Дерекқор қосылмаған. Серверге TURSO_DATABASE_URL мен TURSO_AUTH_TOKEN енгізу керек; оған дейін аккаунтқа кіру мен тіркелу жұмыс істемейді.</Note>}<Net key={page}><Suspense fallback={<Spin />}>{view}</Suspense></Net>{user !== undefined && <ToApp />}{user && !pupil && page !== 'board' && <NewApp />}{msg && <div key={msg.n} className={'toast' + (msg.bad ? ' bad' : '')} role={msg.bad ? 'alert' : 'status'}>{msg.s}</div>}<Season page={page} /></App.Provider>;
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
startAgents().catch(() => {});
loadLang().then(() => createRoot(document.getElementById('root')!).render(<StrictMode><Root /></StrictMode>));
