import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
/** The game is one big page. What a visitor looks at while it comes down the line has to be at the top of it, so the code goes to the very end. */
const lastly = (): Plugin => ({ name: 'code-last', enforce: 'post', generateBundle: { order: 'post', handler(_, bundle) { for (const f of Object.values(bundle)) if (f.type === 'asset' && f.fileName === 'index.html') { const parts: string[] = [], page = String(f.source).replace(/<(style rel="stylesheet"|script type="module")[^>]*>[\s\S]*?<\/(style|script)>/g, t => { parts.push(t); return ''; }), at = page.lastIndexOf('</body>'); if (parts.length !== 2 || at < 0) throw new Error('The built page is not laid out as expected: ' + parts.map(t => t.slice(0, 40) + t.length) + at); parts.sort((a, b) => +a.startsWith('<script') - +b.startsWith('<script')); f.source = page.slice(0, at) + parts.join('\n') + page.slice(at); } } } });
export default defineConfig(({ command }) => ({
  base: './', plugins: command === 'build' ? [viteSingleFile(), lastly()] : [],
  build: { target: ['es2020', 'safari15'], assetsInlineLimit: 1e9, chunkSizeWarningLimit: 1e6 },
  test: { testTimeout: 240000 /* only there to catch a match that never ends: a busy computer can take three times as long */ },
}));
