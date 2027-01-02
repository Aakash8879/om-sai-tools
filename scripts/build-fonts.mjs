/**
 * Keeps only the Hindi letters the site uses (705 KB down to a fraction). Run with `npm run assets`
 * after changing Hindi text. devanagari.woff2 has the emblem, shop name and language choice for the
 * English pages; hindi.woff2 has the letters of the whole Hindi version.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';

const source = readFileSync('node_modules/@fontsource-variable/anek-devanagari/files/anek-devanagari-devanagari-wdth-normal.woff2');
const hindi = ['src/words.ts', 'src/language.ts', 'src/home-hi.ts', 'src/pages-hi.ts', 'scripts/build-pages.ts', 'index.html']
  .map((file) => readFileSync(file, 'utf8').replace(/[^\u0900-\u097F\u200C\u200D]/g, '')).join('');

for (const [name, text] of [['devanagari', 'ॐ ओम साई टूल्स हिन्दी अपनी भाषा चुनें'], ['hindi', `${[...new Set(hindi)].join('')} `]]) {
  const font = await subsetFont(source, text, {
    targetFormat: 'woff2', variationAxes: { wdth: 100, wght: { min: 400, max: 700 } },
  });
  writeFileSync(`src/generated/${name}.woff2`, font);
  console.log(`${name}.woff2:`, (font.length / 1024).toFixed(1), 'KB');
}
