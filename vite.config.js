// Search engines and messengers need full addresses. Vercel tells the site's own address during the build; SITE_URL overrides it.
import { fileURLToPath } from 'node:url';
import { build } from 'esbuild';
import { defineConfig } from 'vite';
import { llms, opening, pages, russianHome } from './scripts/pages.mjs';

const host = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || '', site = host && new URL(/^https?:/.test(host) ? host : 'https://' + host).origin;
const PAGES = ['', 'privacy.html', 'terms.html', 'refund.html', 'ru/privacy.html', 'ru/terms.html', 'ru/refund.html', 'en/privacy.html', 'en/terms.html', 'en/refund.html'];
const runtime = fileURLToPath(new URL('./src/lang/jsx-runtime.ts', import.meta.url));
export default defineConfig({
  // Elements are created through src/lang, which shows the interface in the chosen language.
  esbuild: { jsx: 'automatic', jsxImportSource: '@lang' },
  resolve: { alias: [{ find: /^@lang(\/jsx(-dev)?-runtime)?$/, replacement: runtime }] },
  plugins: [{
    name: 'site-address',
    // The words of the opening page stand in the file itself, so search engines and AI read them without running the site; React puts the real page in their place.
    transformIndexHtml: async html => { const o = await opening(site); return { html: html.replace('<div id="root"></div>', () => `<div id="root"><div data-static>${o.body}</div></div>`), tags: [
      ...(site ? [{ tag: 'link', attrs: { rel: 'alternate', hreflang: 'kk', href: site + '/' } }, { tag: 'link', attrs: { rel: 'alternate', hreflang: 'ru', href: site + '/ru/' } }, { tag: 'script', attrs: { type: 'application/ld+json' }, children: o.ld.replace(/<\/?script[^>]*>/g, '') }] : []),
      ...(site ? [{ tag: 'link', attrs: { rel: 'canonical', href: site + '/' } }, { tag: 'meta', attrs: { property: 'og:url', content: site + '/' } }] : []),
      ...[['og:image', site + '/og.jpg'], ['og:image:width', '1200'], ['og:image:height', '630']].map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
    ] } },
    configureServer(server) {
      server.middlewares.use(async (req, res, next) => { const url = decodeURI((req.url || '').split('?')[0]).slice(1).replace(/^(ru\/)?sabaq\/?$/, '$1sabaq/index.html'), page = url === 'ru/' ? await russianHome('') : url === 'llms.txt' ? [url, await llms('')] : /^(ru\/)?sabaq\//.test(url) && (await pages('', url.startsWith('ru/') ? 'ru' : 'kk')).find(([u]) => u === url); if (!page) return next(); res.setHeader('Content-Type', 'text/html; charset=utf-8'); res.end(page[1]) });
    },
    async generateBundle() {
      const list = [await russianHome(site), ...await pages(site), ...await pages(site, 'ru')];
      for (const [fileName, source] of list) this.emitFile({ type: 'asset', fileName, source });
      // The plain pages have no other script; this one adds a visit to the sums of the day.
      const seen = await build({ stdin: { contents: "import { counting } from './src/seen'; counting(true)", resolveDir: fileURLToPath(new URL('.', import.meta.url)) }, bundle: true, minify: true, format: 'esm', write: false });
      this.emitFile({ type: 'asset', fileName: 'seen.js', source: seen.outputFiles[0].text });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `# Іздеу жүйелері мен ЖИ боттарының бәріне ашық. ЖИ-ға арналған нұсқаулық: /llms.txt\nUser-agent: *\nAllow: /api/mcp\nDisallow: /api/\n\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}` });
      if (site) this.emitFile({ type: 'asset', fileName: 'llms.txt', source: await llms(site) });
      if (site) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${[...PAGES, ...list.map(([u]) => u.replace(/index\.html$/, ''))].map(p => `<url><loc>${site}/${p}</loc></url>`).join('\n')}\n</urlset>\n` });
    },
  }],
});
