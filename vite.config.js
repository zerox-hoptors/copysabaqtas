// Search engines and messengers need full addresses. Vercel tells the site's own address during the build; SITE_URL overrides it.
import { defineConfig } from 'vite';

const host = process.env.SITE_URL || process.env.VERCEL_PROJECT_PRODUCTION_URL || '', site = host && new URL(/^https?:/.test(host) ? host : 'https://' + host).origin;
const PAGES = ['', 'privacy.html', 'terms.html', 'refund.html'];
export default defineConfig({
  plugins: [{
    name: 'site-address',
    transformIndexHtml: () => [
      ...(site ? [{ tag: 'link', attrs: { rel: 'canonical', href: site + '/' } }, { tag: 'meta', attrs: { property: 'og:url', content: site + '/' } }] : []),
      ...[['og:image', site + '/og.jpg'], ['og:image:width', '1200'], ['og:image:height', '630']].map(([property, content]) => ({ tag: 'meta', attrs: { property, content } })),
      ...(process.env.GOOGLE_SITE_VERIFICATION ? [{ tag: 'meta', attrs: { name: 'google-site-verification', content: process.env.GOOGLE_SITE_VERIFICATION } }] : []),
    ],
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: `User-agent: *\nDisallow: /api/\n${site ? `Sitemap: ${site}/sitemap.xml\n` : ''}` });
      if (site) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(p => `<url><loc>${site}/${p}</loc></url>`).join('\n')}\n</urlset>\n` });
    },
  }],
});
