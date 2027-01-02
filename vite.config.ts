import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { PRODUCT_PAGES } from './src/pages.ts';

/** The way back from a page to the site's root, whatever folder it is in. */
const rootOf = (path: string) => '../'.repeat(path.split('/').length - 2) || './';

/** Starts downloading the main font with the page, not after its styles have been read. */
const preloadFont = (): Plugin => ({
  name: 'preload-font',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle, path }) {
      if (path === '/404.html') return []; // these would come before its <base>
      const root = rootOf(path);
      const link = (attrs: Record<string, string>): HtmlTagDescriptor => ({
        tag: 'link', attrs: { ...attrs, crossorigin: '' }, injectTo: 'head-prepend',
      });
      return Object.values(bundle ?? {}).flatMap((file) => {
        const needed = /anek-latin-latin-wdth/.test(file.fileName) || (path.startsWith('/hi/') && /hindi-.*woff2/.test(file.fileName))
          || (path.startsWith('/gu/') && /gujarati-full-.*woff2/.test(file.fileName));
        if (needed) return [link({ rel: 'preload', as: 'font', type: 'font/woff2', href: `${root}${file.fileName}` })];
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
      const root = rootOf(path);
      return html.replace(/<link rel="stylesheet"[^>]*href="[^"]*?(assets\/[^"]+\.css)"[^>]*>/g, (tag, name: string) => {
        const file = bundle?.[name];
        if (file?.type !== 'asset') return tag;
        const css = typeof file.source === 'string' ? file.source : new TextDecoder().decode(file.source);
        return `<style>${css.replace(/url\((['"]?)\.\//g, `url($1${root}assets/`)}</style>`;
      });
    },
  },
});

/** The 404 page needs to know where the site lives; every other page uses relative paths. */
const siteRoot = (): Plugin => ({
  name: 'site-root',
  transformIndexHtml: (html) => html.replace('<base href="/">', `<base href="${process.env.SITE_ROOT ?? '/'}">`),
});

// Relative paths let the same build run at a domain root or in a sub-folder.
export default defineConfig({
  base: './',
  plugins: [preloadFont(), inlineStyles(), siteRoot()],
  worker: { format: 'es' },
  build: {
    rollupOptions: {
      input: Object.fromEntries([
        ['index', 'index.html'],
        ['404', '404.html'],
        ['hi', 'hi/index.html'],
        ['gu', 'gu/index.html'],
        ...PRODUCT_PAGES.flatMap((p) => ['', 'hi/', 'gu/'].map((folder) => [`${folder.replace('/', '-')}${p.slug}`, `${folder}${p.slug}/index.html`])),
      ]),
    },
  },
});
