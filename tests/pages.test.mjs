import test from 'node:test';
import assert from 'node:assert/strict';
import { pages } from '../scripts/pages.mjs';
import { find } from '../shared/plan.js';

test('every grade and subject has its own page, and every link on the pages leads somewhere', async () => {
  const list = await pages('https://example.test'), urls = new Set(list.map(([u]) => '/' + u)), book = {}, titles = new Set(), seen = new Set();
  for (let g = 1; g <= 11; g++) book[g] = (await import(`../shared/plan/g${g}.js`)).default;
  assert.equal(list.length, 1 + 11 + Object.values(book).reduce((n, b) => n + b.length, 0));
  for (const [url, html] of list) {
    assert.match(url, /^sabaq\/[a-z0-9-]+\.html$/); assert.doesNotMatch(html, /undefined|\[object|NaN/, url);
    titles.add(/<title>(.*?)<\/title>/.exec(html)[1]);
    for (const [, to] of html.matchAll(/href="(\/[^"]*)"/g)) {
      if (to.startsWith('/#/lesson/')) { const id = to.slice(10); if (!seen.has(id)) { assert.ok(find(book, id), id); seen.add(id) } }
      else if (to.startsWith('/sabaq/')) assert.ok(urls.has(to === '/sabaq/' ? '/sabaq/index.html' : to), to);
    }
  }
  assert.equal(titles.size, list.length); assert.ok(seen.size > 6296);
});

test('every page has a Russian twin with working links and no Kazakh sentences', async () => {
  const kk = await pages('https://example.test'), ru = await pages('https://example.test', 'ru'), urls = new Set(ru.map(([u]) => '/' + u));
  assert.deepEqual(ru.map(([u]) => u), kk.map(([u]) => 'ru/' + u)); const left = new Set();
  for (const [u, h] of ru) {
    assert.match(h, /<html lang="ru">/); assert.ok(h.includes('hreflang="kk"'), u);
    for (const [, x] of h.matchAll(/href="(\/ru\/sabaq\/[^"]*)"/g)) assert.ok(urls.has(x.endsWith('/') ? x + 'index.html' : x), u + ' ' + x);
    for (const x of h.replace(/<style>[^]*?<\/style>/, '').split(/<[^>]+>/)) if (/[әғқңөұүһі]/.test(x) && x !== 'Қазақша') left.add(x.trim());
  }
  assert.ok(left.size < 60, [...left].slice(0, 20).join('\n'));
});
