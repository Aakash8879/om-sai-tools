/** Keeps only the Hindi letters used on the page (705 KB down to a few KB). Run with `npm run assets`. */
import { readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';

const source = 'node_modules/@fontsource-variable/anek-devanagari/files/anek-devanagari-devanagari-wdth-normal.woff2';
const font = await subsetFont(readFileSync(source), 'ॐ ओम साई टूल्स', {
  targetFormat: 'woff2', variationAxes: { wdth: 100, wght: { min: 400, max: 700 } },
});
writeFileSync('src/generated/devanagari.woff2', font);
console.log('devanagari.woff2:', (font.length / 1024).toFixed(1), 'KB');
