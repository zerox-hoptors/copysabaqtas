// What is counted about visitors: only sums for a day, never who they were.
/** Steps of a newcomer; each browser reports a step once. */
export const STEPS = ['new', 'lesson', 'file', 'form'];
/** Where a newcomer came from: name, and a pattern for the address of that site. Links with «?from=…» name the place themselves. */
export const PLACES = {
  google: ['Google', /(^|\.)google\./], yandex: ['Яндекс', /(^|\.)(yandex|ya)\./], search: ['Басқа іздеу жүйесі', /(^|\.)(bing\.com|duckduckgo\.com|mail\.ru|yahoo\.com)$/],
  tiktok: ['TikTok', /(^|\.)tiktok\.com$/], instagram: ['Instagram', /(^|\.)instagram\.com$/], whatsapp: ['WhatsApp', /(^|\.)(whatsapp\.com|wa\.me)$/], telegram: ['Telegram', /(^|\.)(t\.me|telegram\.org)$/], youtube: ['YouTube', /(^|\.)(youtube\.com|youtu\.be)$/], facebook: ['Facebook', /(^|\.)facebook\.com$/],
  ai: ['ЖИ: ChatGPT, Gemini, Claude', /(^|\.)(chatgpt\.com|openai\.com|perplexity\.ai|claude\.ai|gemini\.google\.com|copilot\.microsoft\.com)$/],
  list: ['Сайттың ашық тізім беттері', null], other: ['Басқа сайт', null], direct: ['Тікелей не белгісіз', null],
};
/** The place by the «from» word of the link, else by the page the person came from. */
export function placeOf(from, referrer, host) {
  if (Object.hasOwn(PLACES, from)) return from;
  if (!referrer || !URL.canParse(referrer)) return 'direct';
  const u = new URL(referrer); if (u.protocol === 'android-app:') return /telegram/.test(u.host) ? 'telegram' : /google/.test(u.host) ? 'google' : 'other';
  if (u.host === host) return 'list';
  if (PLACES.ai[1].test(u.hostname)) return 'ai';
  return Object.keys(PLACES).find(k => PLACES[k][1]?.test(u.hostname)) || 'other';
}
export const known = w => typeof w === 'string' && (w === 'day' || STEPS.includes(w) || (w.startsWith('from:') && Object.hasOwn(PLACES, w.slice(5))));
