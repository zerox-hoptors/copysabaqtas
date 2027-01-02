// The language of the interface. The code keeps its Kazakh text; in Russian every element takes its words from ru.json while it is being created (see jsx-runtime.ts).
// Topics and goals of the programme come from ru/g1.json … g11.json, one file a grade, read when that grade is opened.
import { translator, type Translator } from '../../shared/translate.js';

export type Lang = 'kk' | 'ru';
const known = (x: unknown): Lang => x === 'ru' ? x : 'kk';
/** A downloaded game carries its own language. */
const read = (): Lang => { const g = (window as { GAME?: { lang?: Lang } }).GAME; if (g) return known(g.lang); const asked = /[?&]lang=(ru|kk)\b/.exec(location.search)?.[1]; try { if (asked) { localStorage.setItem('lang', asked); history.replaceState(null, '', location.pathname + location.hash) } return known(localStorage.getItem('lang')) } catch { return 'kk' } };
export const lang = read();
/** The address of a legal page in the chosen language. */
export const legal = (page: string) => `${lang === 'kk' ? '' : '/' + lang}/${page}.html`;
export let t: Translator | null = null;
type Words = Record<string, string>;
// Documents have words of their own («Есеп» is a page of the cabinet, but an exercise in a lesson), so they get a second translator.
let ui: Words = {}, doc: Translator | null = null, opening: Promise<void> | null = null;
export const openDoc = () => opening ??= import('../ru/doc.json').then(x => { const own = x.default as Words; doc = translator({ ...ui, ...own }, k => k in own) }, () => { opening = null });
/** Text of a document, slide or file name in the chosen language. */
export const say = (s: string) => (doc ?? t)?.rich(s) ?? s;
/** Adds the texts of one lesson. */
export const learnWords = (w: Words) => doc?.add(w, true);
/** Which pieces of these texts of a lesson still have no translation. */
export const unknown = (list: string[]) => doc?.missing(list) ?? [];
/** The words of the two map games, or null in Kazakh. */
export const loadMaps = () => !t ? Promise.resolve(null) : import('../ru/maps.json').then(x => x.default as unknown as { world: Record<string, string[]>; kz: Words; rooms: Record<string, string[]> }, () => null);
const GRADES = import.meta.glob<Words>('../ru/g*.json', { import: 'default' }), names: Record<string, Promise<void>> = {};
/** Russian names of the topics and goals of a grade. Without them the page still opens, in Kazakh. */
export const loadGrade = (g: number | string): Promise<void> => !t ? Promise.resolve() : names[g] ??= Promise.all([GRADES[`../ru/g${g}.json`]?.() ?? {}, openDoc()]).then(([x]) => { t!.add(x); doc?.add(x) }, () => { delete names[g] });
/** The same for every lesson id found in an answer of the server. */
export const loadFor = (json: string) => !t ? undefined : Promise.all([...new Set([...json.matchAll(/"(\d{1,2})-\d{1,2}-[bt]?\d{1,3}"/g)].map(m => m[1]))].map(loadGrade));
/** Must finish before the first render. A failed download leaves the site in Kazakh. */
export async function loadLang() {
  if (lang === 'kk') return;
  try { ui = (await import('../ru.json')).default as Words; t = translator(ui) } catch { return }
  const word = t, ask = window.confirm.bind(window), type = window.prompt.bind(window);
  document.documentElement.lang = lang; document.title = 'Sabaq-time: готовые КСП, КТП, СОР, СОЧ, 1–11 классы';
  const line = document.querySelector('#intro .tagline'); if (line) line.textContent = word(line.textContent || '');
  window.confirm = s => ask(word(String(s ?? ''))); window.prompt = (s, d) => type(word(String(s ?? '')), d);
}
export function setLang(l: Lang) { try { localStorage.setItem('lang', l) } catch { /* private window */ } location.reload() }
