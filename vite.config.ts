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

/** Puts the styles in the page itself, so the first paint does not wait for a second download. */
const inlineStyles = (): Plugin => ({
  name: 'inline-styles',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler(html, { bundle, path }) {
      const root = path === '/index.html' ? './' : '../';
      return html.replace(/<link rel="stylesheet"[^>]*href="[^"]*?(assets\/[^"]+\.css)"[^>]*>/g, (tag, name: string) => {
        const file = bundle?.[name];
        if (file?.type !== 'asset') return tag;
        const css = typeof file.source === 'string' ? file.source : new TextDecoder().decode(file.source);
        return `<style>${css.replace(/url\((['"]?)\.\//g, `url($1${root}assets/`)}</style>`;
      });
    },
  },
});

// Relative paths let the same build run at a domain root or in a sub-folder.
export default defineConfig({
  base: './',
  plugins: [preloadFont(), inlineStyles()],
  worker: { format: 'es' },
  build: {
    rollupOptions: {
      input: Object.fromEntries([['index', 'index.html'], ...PRODUCT_PAGES.map((p) => [p.slug, `${p.slug}/index.html`])]),
    },
  },
});
