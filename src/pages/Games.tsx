import { lazy, Suspense, useEffect, useMemo, useState } from 'react';
import { Download, DoorOpen, Loader2, Radio } from 'lucide-react';
import { bankSet, type GameSet } from '../bank';
import { t } from '../lang';
import { Turned, useWhole } from '../lang/lesson';
import { go, SUBJECTS, ownSubjects, useApp, useRoute } from '../api';
import { ART3D, MODES } from '../games/list';
import { Modes } from '../games/Modes';
import { Player } from '../games/Player';
import { saveHtml } from '../games/save';
import { Field, Subjects, TopBar } from '../ui';
import { LiveList, LiveStart } from './Live';

function useHtml() {
  const { toast } = useApp(), [busy, setBusy] = useState(false);
  return { busy, save: async (set: GameSet, mode = '') => { setBusy(true); try { await saveHtml(set, mode); toast('HTML файл жүктелді. Ол интернетсіз де ашылады.') } catch (e) { toast((e as Error).message, true) } setBusy(false) } };
}
/** Starts a game on the board that pupils join by QR or code. */
export function LiveButton({ set, className = 'btn', text = 'Тірі жарыс' }: { set: () => GameSet; className?: string; text?: string }) { const [s, setS] = useState<GameSet | null>(null); return <><button className={className} onClick={() => setS(set())}><Radio size={18} />{text}</button>{s && <LiveStart set={s} close={() => setS(null)} />}</> }
const QuestStart = lazy(() => import('./Quest').then(m => ({ default: m.QuestStart }))), QuestList = lazy(() => import('./Quest').then(m => ({ default: m.QuestList })));
/** Teams escape from 3D rooms by answering the same questions. */
export function QuestButton({ set, className = 'btn', text = '3D квест' }: { set: () => GameSet; className?: string; text?: string }) { const [s, setS] = useState<GameSet | null>(null); return <><button className={className} onClick={() => setS(set())}><DoorOpen size={18} />{text}</button>{s && <Suspense fallback={null}><QuestStart set={s} close={() => setS(null)} /></Suspense>}</> }
export const Html = ({ set, plain }: { set: GameSet; plain?: boolean }) => { const h = useHtml(); return <button className={'btn' + (plain ? ' plain' : '')} disabled={h.busy} onClick={() => h.save(set)}>{h.busy ? <Loader2 className="turn" size={18} /> : <Download size={18} />}HTML жүктеу</button> };
export function Arena({ open }: { open?: boolean }) {
  const [, m = '', sub] = useRoute(), { user } = useApp(), name = decodeURIComponent(sub || ''), [mode, setMode] = useState(open && MODES.some(x => x.id === m) ? m : ''), [subject, setSubject] = useState(SUBJECTS.includes(name) ? name : ownSubjects(user)[0] || 'Қазақ тілі');
  const own = useMemo(() => { const { questions, pairs } = bankSet(subject); return { questions, terms: pairs } }, [subject]), { d, r } = useWhole('bank', subject, own), html = useHtml(), set = useMemo<GameSet>(() => ({ title: t ? t(subject) : subject, subject, questions: (d || own).questions, pairs: (d || own).terms }), [d, own]);
  useEffect(() => { if (open && MODES.some(x => x.id === m)) setMode(m); if (!open && m === 'play' && MODES.some(x => x.id === sub)) { setMode(sub); return () => setMode('') } }, [m, sub]);
  if (mode && r.wait) return <Turned r={r} />;
  if (mode) return <Player set={set} mode={mode} save={m => html.save(set, m)} exit={() => { setMode(''); if (open) go('arena//' + encodeURIComponent(subject)); else if (m === 'play') go('games') }} />;
  const what = m === 'live' ? 'Тірі жарыс' : m === 'quest' ? '3D квест' : '';
  const source = <div className="source"><Field label="Қай пәннің сұрақтары?"><Subjects value={subject} set={setSubject} /></Field><p>{set.questions.length} сұрақ, {set.pairs.length} жұп. Тақырып бойынша ойын әр сабақтың «Тест пен ойын» бөлімінде.</p>{r.wait ? <Turned r={r} /> : <Html set={set} plain />}</div>;
  const live = <section className="way wlive" style={{ backgroundImage: `url(${ART3D.space})` }}><div><h2>Тірі жарыс</h2><p>Тақтаға QR шығады, оқушылар телефоннан кіріп, бірге жауап береді.</p>{!r.wait && <LiveButton set={() => set} className="btn gold big" text="Жарысты бастау" />}</div></section>, quest = <section className="way wquest"><div><h2>3D квест</h2><p>Топтар төрт 3D бөлмеден сұрақ шешіп, кодты тауып қашып шығады.</p>{!r.wait && <QuestButton set={() => set} className="btn gold big" text="Квестті бастау" />}</div></section>;
  const body = open ? <><div className="head"><h1>Ойындар</h1><Subjects value={subject} set={setSubject} /></div><Modes pick={setMode} /></>
    : what ? <><h1>{what}</h1>{source}<div className="ways one">{m === 'live' ? live : quest}</div>{m === 'live' ? <LiveList /> : <Suspense fallback={null}><QuestList /></Suspense>}</>
    : <><h1>Ойындар</h1>{source}<div className="ways">{live}{quest}</div><h2 className="onboard">Тақтада не компьютерде ойнау</h2><Modes pick={setMode} /></>;
  return open ? <div className="arena"><TopBar /><main className="work">{body}</main></div> : body;
}
