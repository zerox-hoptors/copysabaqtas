import type { GameSet } from '../bank';
import { lang } from '../lang';

/** Downloads one HTML file with this question set; `mode` opens a game at once, '' shows the menu. */
export async function saveHtml(set: GameSet, mode = '') {
  const r = await fetch('/offline.html').catch(() => null), page = r?.ok ? await r.text() : '', [a, b] = page.split('__GAME__');
  if (!b) throw Error('Ойын үлгісі жүктелмеді. Бетті жаңартып, қайталап көріңіз.');
  const data = JSON.stringify({ set, mode, lang }).replace(/</g, '\\u003c').replace(/\u2028|\u2029/g, ' '), url = URL.createObjectURL(new Blob([a, data, b], { type: 'text/html' })), l = document.createElement('a');
  l.href = url; l.download = (set.title.replace(/[\\/:*?"<>|\n]+/g, ' ').trim().slice(0, 80) || 'Ойын') + '.html'; l.click();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
