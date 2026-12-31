import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { PRODUCT_PAGES } from './src/pages.ts';

/** Starts downloading the main font with the page, not after its styles have been read. */
const preloadFont = (): Plugin => ({
  name: 'preload-font',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle, path }) {
      const root = path === '/index.html' ? './' : '../';
      const link = (attrs: Record<string, string>): HtmlTagDescriptor => ({
        tag: 'link', attrs: { ...attrs, crossorigin: '' }, injectTo: 'head-prepend',
      });
      return Object.values(bundle ?? {}).flatMap((file) => {
        if (/anek-latin-latin-wdth/.test(file.fileName)) return [link({ rel: 'preload', as: 'font', type: 'font/woff2', href: `${root}${file.fileName}` })];
        return [];
      });
    },
  },
});

// Relative paths let the same build run at a domain root or in a sub-folder.
export default defineConfig({
  base: './',
  plugins: [preloadFont()],
  worker: { format: 'es' },
  build: {
    rollupOptions: {
      input: Object.fromEntries([['index', 'index.html'], ...PRODUCT_PAGES.map((p) => [p.slug, `${p.slug}/index.html`])]),
    },
  },
});
