import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { PRODUCT_PAGES } from './src/pages.ts';

/** Starts downloading the 3D code and main font with the page, not after its script has run. */
const preload3d = (): Plugin => ({
  name: 'preload-3d',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle, path }) {
      const home = path === '/index.html';
      const root = home ? './' : '../';
      const link = (attrs: Record<string, string>): HtmlTagDescriptor => ({
        tag: 'link', attrs: { ...attrs, crossorigin: '' }, injectTo: 'head-prepend',
      });
      return Object.values(bundle ?? {}).flatMap((file) => {
        if (home && file.type === 'chunk' && file.name === 'scene') return [link({ rel: 'modulepreload', href: `${root}${file.fileName}` })];
        if (/anek-latin-latin-wdth/.test(file.fileName)) return [link({ rel: 'preload', as: 'font', type: 'font/woff2', href: `${root}${file.fileName}` })];
        return [];
      });
    },
  },
});

// Relative paths let the same build run at a domain root or in a sub-folder.
export default defineConfig({
  base: './',
  plugins: [preload3d()],
  build: {
    rollupOptions: {
      input: Object.fromEntries([['index', 'index.html'], ...PRODUCT_PAGES.map((p) => [p.slug, `${p.slug}/index.html`])]),
    },
  },
});
