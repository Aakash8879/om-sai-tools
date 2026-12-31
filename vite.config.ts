import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';

/** Starts downloading the 3D code and main font with the page, not after its script has run. */
const preload3d = (): Plugin => ({
  name: 'preload-3d',
  transformIndexHtml: {
    order: 'post',
    handler(_html, { bundle }) {
      const link = (attrs: Record<string, string>): HtmlTagDescriptor => ({
        tag: 'link', attrs: { ...attrs, crossorigin: '' }, injectTo: 'head-prepend',
      });
      return Object.values(bundle ?? {}).flatMap((file) => {
        if (file.type === 'chunk' && file.name === 'scene') return [link({ rel: 'modulepreload', href: `./${file.fileName}` })];
        if (/anek-latin-latin-wdth/.test(file.fileName)) return [link({ rel: 'preload', as: 'font', type: 'font/woff2', href: `./${file.fileName}` })];
        return [];
      });
    },
  },
});

// Relative paths let the same build run at a domain root or in a sub-folder.
export default defineConfig({ base: './', plugins: [preload3d()] });
