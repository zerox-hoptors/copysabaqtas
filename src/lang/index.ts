// The language of the interface. The code keeps its Kazakh text; in Russian every element takes its words from ru.json while it is being created (see jsx-runtime.ts).
// Lessons, topics and documents follow the programme of Kazakh schools and stay in Kazakh.
import { translator } from '../../shared/translate.js';

export type Lang = 'kk' | 'ru';
const read = (): Lang => { try { return localStorage.getItem('lang') === 'ru' ? 'ru' : 'kk' } catch { return 'kk' } };
export const lang = read();
export let t: ((s: string, n?: number) => string) | null = null;
/** Must finish before the first render. A failed download leaves the site in Kazakh. */
export async function loadLang() {
  if (lang !== 'ru') return;
  try { t = translator((await import('../ru.json')).default as Record<string, string>) } catch { return }
  const say = t, ask = window.confirm.bind(window), type = window.prompt.bind(window);
  document.documentElement.lang = 'ru'; document.title = 'Sabaq-time: готовые КСП, КТП, СОР, СОЧ, 1–11 классы';
  const line = document.querySelector('#intro .tagline'); if (line) line.textContent = say(line.textContent || '');
  window.confirm = s => ask(say(String(s ?? ''))); window.prompt = (s, d) => type(say(String(s ?? '')), d);
}
export function setLang(l: Lang) { try { localStorage.setItem('lang', l) } catch { /* private window */ } location.reload() }
