import '@fontsource-variable/lora';
import '@fontsource-variable/lora/wght-italic.css';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Download, Image as Pic, Loader2, Share2 } from 'lucide-react';
import { call, useApp } from '../api';
import { draw, fontsReady, LOOKS, namesOf, pdf, placed, png, type Look, type Sheet } from '../award';
import { fileName, save } from '../export';
import type { Handed, Kind } from '../handed';
import { lang } from '../lang';
import { Field } from '../ui';


/** The words of the sheet itself, whole phrases in each language: they are printed and must not come from the dictionary piece by piece. */
const W = lang === 'en' ? {
  title: { gramota: 'Certificate of Merit', diplom: 'Diploma', sert: 'Certificate' }, degree: (n: string) => `${n} degree`, cls: (n: string) => /grade/i.test(n) ? n : 'Grade ' + n, name: 'Aigerim Serikkyzy', cls1: 'Grade 8A',
  texts: {
    gramota: ['for solving the problem correctly', 'for careful homework', 'for excellent study', 'for active work in class', 'for diligence and effort', 'for beautiful handwriting', 'for love of reading', 'for helping classmates'],
    diplom: ['for {p} place in the competition', 'for {p} place in the olympiad', 'for {p} place in the contest'], sert: ['for active participation in the competition', 'for taking part in the olympiad', 'for taking part in the contest', 'for completing the course'],
  }, won: (e: string) => `for {p} place in the competition “${e}”`, part: (e: string) => e ? `for active participation in the competition “${e}”` : 'for active participation',
} : lang === 'ru' ? {
  title: { gramota: 'Грамота', diplom: 'Диплом', sert: 'Сертификат' }, degree: (n: string) => `${n} степени`, cls: (n: string) => /класс/i.test(n) ? n : n + ' класс', name: 'Иванова Айгерим', cls1: '8 «А» класс',
  texts: {
    gramota: ['за правильное решение задачи', 'за аккуратное выполнение домашней работы', 'за отличную учёбу', 'за активную работу на уроке', 'за прилежание и старание', 'за красивый почерк', 'за любовь к чтению', 'за помощь одноклассникам'],
    diplom: ['за {p} место в соревновании', 'за {p} место в олимпиаде', 'за {p} место в конкурсе'], sert: ['за активное участие в соревновании', 'за участие в олимпиаде', 'за участие в конкурсе', 'за успешное завершение курса'],
  }, won: (e: string) => `за {p} место в соревновании «${e}»`, part: (e: string) => e ? `за активное участие в соревновании «${e}»` : 'за активное участие',
} : {
  title: { gramota: 'Грамота', diplom: 'Диплом', sert: 'Сертификат' }, degree: (n: string) => `${n} дәрежелі`, cls: (n: string) => /сынып/i.test(n) ? n : n + ' сынып', name: 'Серікқызы Айгерім', cls1: '8 «А» сынып',
  texts: {
    gramota: ['есепті дұрыс шығарғаны үшін', 'үй тапсырмасын ұқыпты орындағаны үшін', 'үздік оқығаны үшін', 'сабаққа белсенді қатысқаны үшін', 'ынтасы мен еңбекқорлығы үшін', 'әдемі жазуы үшін', 'кітапты көп оқығаны үшін', 'сыныптастарына көмектескені үшін'],
    diplom: ['жарыста {p} орын алғаны үшін', 'олимпиадада {p} орын алғаны үшін', 'байқауда {p} орын алғаны үшін'], sert: ['жарысқа белсенді қатысқаны үшін', 'олимпиадаға қатысқаны үшін', 'байқауға қатысқаны үшін', 'курсты толық аяқтағаны үшін'],
  }, won: (e: string) => `«${e}» жарысында {p} орын алғаны үшін`, part: (e: string) => e ? `«${e}» жарысына белсенді қатысқаны үшін` : 'белсенді қатысқаны үшін',
};
const KINDS: [Kind, string][] = [['gramota', 'Грамота'], ['diplom', 'Диплом'], ['sert', 'Сертификат']];
const LOOK: [Look, string][] = [['simple', 'Қарапайым'], ['gold', 'Алтын'], ['sky', 'Көк толқын'], ['kids', 'Балаларға']];
const PLACES = ['I', 'II', 'III'], MOST = 60;
const MONTHS = lang === 'en' ? ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] : lang === 'ru' ? ['января', 'февраля', 'марта', 'апреля', 'мая', 'июня', 'июля', 'августа', 'сентября', 'октября', 'ноября', 'декабря'] : ['қаңтар', 'ақпан', 'наурыз', 'сәуір', 'мамыр', 'маусым', 'шілде', 'тамыз', 'қыркүйек', 'қазан', 'қараша', 'желтоқсан'];
const today = () => { const d = new Date(); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}` };
const read = <T,>(s: () => Storage, or: T): T => { try { return JSON.parse(s().getItem('award') || 'null') || or } catch { return or } };

function Paper({ sheet, px, label }: { sheet: Sheet; px: number; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null), late = useDeferredValue(sheet);
  useEffect(() => { let on = true; fontsReady(late.name + late.title + late.text).then(() => { if (on && ref.current) draw(ref.current, late, px) }); return () => { on = false } }, [late, px]);
  return <canvas ref={ref} role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : true} style={{ aspectRatio: sheet.tall ? '210/297' : '297/210' }} />;
}
export function AwardPage() {
  const { user, toast } = useApp(), [got] = useState(() => read<Handed | null>(() => sessionStorage, null)), [old] = useState(() => read<Record<string, string>>(() => localStorage, {}));
  const [kind, setKind] = useState<Kind>(got?.kind || 'gramota'), [look, setLook] = useState<Look>(() => old.look in LOOKS ? old.look as Look : 'simple'), [tall, setTall] = useState(old.tall === '1'), [names, setNames] = useState(got?.names.join('\n') || ''), [sub, setSub] = useState(got?.cls ? W.cls(got.cls) : ''), [place, setPlace] = useState(got?.kind === 'diplom' ? 'auto' : 'I'), [pick, setPick] = useState(0), [own, setOwn] = useState<string | null>(null);
  const [who, setWho] = useState(old.who ?? ''), [date, setDate] = useState(today), [at, setAt] = useState(0), [busy, setBusy] = useState(''), [classes, setClasses] = useState<{ id: string; name: string; pupils: { name: string }[] }[]>([]);
  useEffect(() => { try { sessionStorage.removeItem('award') } catch { /* private window */ } if (user) call<{ classes: typeof classes }>('GET', 'classes').then(x => setClasses(x.classes), () => {}) }, []);
  useEffect(() => { try { localStorage.setItem('award', JSON.stringify({ look, tall: tall ? '1' : '', who })) } catch { /* private window */ } }, [look, tall, who]);
  const event = got?.event || '', texts = event && kind === 'diplom' ? [W.won(event), ...W.texts.diplom] : event && kind === 'sert' ? [W.part(event), ...W.texts.sert] : W.texts[kind], first = place === 'auto' ? 'I' : place, chosen = own ?? texts[pick] ?? texts[0];
  const all = useMemo(() => namesOf(names), [names]), list = useMemo(() => all.slice(0, MOST), [all]);
  const sheets = useMemo<Sheet[]>(() => (list.length ? list : [W.name]).map((name, i) => {
    // In a list of results the first three get diplomas and the rest a certificate of participation.
    const auto = kind === 'diplom' && place === 'auto', rest = auto && i > 2, k = rest ? 'sert' : kind, p = auto ? PLACES[i] : place;
    return { look, tall, title: W.title[k], degree: k === 'diplom' ? W.degree(p) : '', name, sub: sub.trim(), text: rest ? W.part(event) : kind === 'diplom' ? placed(chosen, p) : chosen, school: '', who: who.trim(), date: date.trim() };
  }), [list, kind, place, look, tall, sub, chosen, event, who, date]), n = Math.min(at, sheets.length - 1), now = sheets[n];
  const run = async (what: string, f: () => Promise<void>) => { if (busy) return; setBusy(what); try { await fontsReady(sheets.map(s => s.name + s.text).join('') + who + date + sub); await f() } catch (e) { if ((e as Error).name !== 'AbortError') toast((e as Error).message || 'Файл жасалмады. Қайталап көріңіз.', true) } setBusy('') };
  const title = fileName(`${now.title}${sheets.length > 1 ? ` (${sheets.length})` : ' ' + (list[0] || '')}`), one = fileName(`${now.title} ${list[n] || ''}`);
  const canShare = typeof navigator.canShare === 'function' && matchMedia('(pointer: coarse)').matches;
  const picture = async () => { const file = new File([await png(now)], one + '.png', { type: 'image/png' }); if (canShare && navigator.canShare({ files: [file] })) await navigator.share({ files: [file] }); else save(file, file.name) };
  return <><h1>Грамота, диплом, сертификат</h1><p className="sub">Оқушының атын жазып, не үшін берілетінін таңдаңыз. Аттар ешқайда жіберілмейді.</p>
    <div className="award"><section className="awview"><div className={tall ? 'awpaper tall' : 'awpaper'}><Paper sheet={now} px={1400} label={`${now.title}: ${now.name}`} /></div>
      <div className="row awbar">{sheets.length > 1 && <div className="row"><button className="btn plain" disabled={!n} aria-label="Алдыңғысы" onClick={() => setAt(n - 1)}><ChevronLeft size={20} /></button><span aria-live="polite">{n + 1} / {sheets.length}</span><button className="btn plain" disabled={n === sheets.length - 1} aria-label="Келесісі" onClick={() => setAt(n + 1)}><ChevronRight size={20} /></button></div>}
        <button className="btn gold" disabled={!list.length || Boolean(busy)} onClick={() => run('pdf', async () => save(await pdf(sheets, i => setBusy(`${i} / ${sheets.length}`)), title + '.pdf'))}>{busy && busy !== 'png' ? <Loader2 className="turn" size={18} /> : <Download size={18} />}{busy.includes('/') ? busy : 'PDF жүктеу'}</button>
        <button className="btn plain" disabled={!list.length || Boolean(busy)} onClick={() => run('png', picture)}>{canShare ? <><Share2 size={18} />Жіберу</> : <><Pic size={18} />Сурет (PNG)</>}</button></div>
      {!list.length && <p className="sub awhint">Бұл үлгі. Жүктеу үшін оқушының атын жазыңыз.</p>}
      <div className="awlooks" role="group" aria-label="Дизайны">{LOOK.map(([l, name]) => <button key={l} aria-pressed={l === look} onClick={() => setLook(l)}><Paper sheet={{ ...now, look: l, tall: false }} px={360} label="" /><span>{name}</span></button>)}</div></section>
    <section className="awform"><div className="chips" role="group" aria-label="Түрі">{KINDS.map(([k, name]) => <button key={k} className="chip" aria-pressed={k === kind} onClick={() => { setKind(k); setPick(0); setOwn(null) }}>{name}</button>)}</div>
      <Field label="Оқушының аты" hint={all.length > MOST ? 'Бір файлға 60 оқушы сыяды.' : 'Бірнеше оқушы болса, әр атты жаңа жолға жазыңыз. Бәрі бір PDF болып шығады.'}><textarea rows={4} value={names} placeholder={W.name} onChange={e => { setNames(e.target.value); setAt(0) }} /></Field>
      {classes.length > 0 && <Field label="Журналдан алу"><select value="" onChange={e => { const c = classes.find(x => x.id === e.target.value); if (c) { setNames(c.pupils.map(p => p.name).join('\n')); setSub(W.cls(c.name)); setAt(0) } }}><option value="">Сыныпты таңдаңыз</option>{classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}</select></Field>}
      {kind === 'diplom' && <Field label="Алған орны"><select value={place} onChange={e => setPlace(e.target.value)}>{PLACES.map(p => <option key={p} value={p}>{p} орын</option>)}<option value="auto">Тізім бойынша: I, II, III, қалғанына сертификат</option></select></Field>}
      <Field label="Не үшін"><select value={own === null ? pick : ''} onChange={e => { setPick(+e.target.value); setOwn(null) }}>{own !== null && <option value="">Өз сөзіңіз</option>}{texts.map((x, i) => <option key={x} value={i}>{placed(x, first)}</option>)}</select></Field>
      <Field label="Өз сөзіңізбен жазу"><textarea rows={2} maxLength={300} value={placed(chosen, first)} onChange={e => setOwn(e.target.value)} /></Field>
      <div className="aw2"><Field label="Сыныбы"><input value={sub} maxLength={60} placeholder={W.cls1} onChange={e => setSub(e.target.value)} /></Field><Field label="Күні"><input value={date} maxLength={40} onChange={e => setDate(e.target.value)} /></Field></div>
      <Field label="Мұғалімнің аты"><input value={who} maxLength={60} placeholder={user?.name || ''} onChange={e => setWho(e.target.value)} /></Field>
      <div className="chips" role="group" aria-label="Парақ">{([[false, 'Көлденең парақ'], [true, 'Тік парақ']] as const).map(([v, name]) => <button key={name} className="chip" aria-pressed={tall === v} onClick={() => setTall(v)}>{name}</button>)}</div>
    </section></div></>;
}
