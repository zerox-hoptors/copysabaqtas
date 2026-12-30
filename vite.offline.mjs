// Builds offline.html: every game, font and picture in one file. The site puts a question set in place of __GAME__.
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

export default defineConfig({
  publicDir: false,
  // The same runtime as on the site: it gives every element its words in the chosen language.
  esbuild: { jsx: 'automatic', jsxImportSource: '@lang' },
  resolve: { alias: [{ find: /^@lang(\/jsx(-dev)?-runtime)?$/, replacement: fileURLToPath(new URL('./src/lang/jsx-runtime.ts', import.meta.url)) }] },
  define: { 'process.env.NODE_ENV': '"production"' },
  build: {
    emptyOutDir: false, assetsInlineLimit: 1e8, cssCodeSplit: false, chunkSizeWarningLimit: 4000,
    lib: { entry: 'src/offline.tsx', formats: ['iife'], name: 'SabaqTime', fileName: () => 'offline.js', cssFileName: 'offline' },
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
  plugins: [{
    // Rooms travel with smaller pictures here, so the file stays easy to send.
    name: 'small-rooms', enforce: 'pre',
    load(id) {
      // The names of topics and the words of documents are not needed in a game.
      if (/\/src\/ru\/(g\d+|doc)\.json/.test(id)) return '{}';
      const m = /^(.*\/assets\/inside)\/(\w+)\.webp\?/.exec(id);
      return m && `export default "data:image/webp;base64,${readFileSync(`${m[1]}/small/${m[2]}.webp`, 'base64')}"`;
    },
  }, {
    name: 'single-file', enforce: 'post',
    generateBundle(_, out) {
      let js = '', css = '';
      for (const [k, f] of Object.entries(out)) { if (f.type === 'chunk') js += f.code; else if (k.endsWith('.css')) css += f.source; else throw Error('Not inlined: ' + k); delete out[k] }
      const source = `<!doctype html>\n<html lang="kk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ойын</title><style>${css}</style></head><body><div id="root"></div><script>window.GAME=__GAME__</script><script>${js.replace(/<\/(script)/gi, '<\\/$1')}</script></body></html>`;
      this.emitFile({ type: 'asset', fileName: 'offline.html', source });
    },
  }],
});
