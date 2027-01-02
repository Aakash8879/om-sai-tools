/**
 * Keeps only the Hindi and Gujarati letters the site uses. Run with `npm run assets` after changing
 * their text. Each script has a small file (names and the language choice, for pages in the other
 * languages; the Hindi one also has the emblem) and a full one for its own pages.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import subsetFont from 'subset-font';

const packages = 'node_modules/@fontsource-variable';
const SCRIPTS = [
  { font: 'anek-devanagari/files/anek-devanagari-devanagari-wdth-normal.woff2', others: /[^\u0900-\u097F\u200C\u200D]/g, small: ['devanagari', 'ॐ ओम साई टूल्स हिन्दी अपनी भाषा चुनें'], full: 'hindi', code: 'hi' },
  { font: 'anek-gujarati/files/anek-gujarati-gujarati-wdth-normal.woff2', others: /[^\u0A80-\u0AFF\u200C\u200D]/g, small: ['gujarati-small', 'ગુજરાતી તમારી ભાષા પસંદ કરો'], full: 'gujarati-full', code: 'gu' },
];

for (const { font, others, small, full, code } of SCRIPTS) {
  const source = readFileSync(`${packages}/${font}`);
  const used = ['src/words.ts', 'src/language.ts', `src/home-${code}.ts`, `src/pages-${code}.ts`, 'index.html']
    .map((file) => readFileSync(file, 'utf8').replace(others, '')).join('');
  for (const [name, text] of [small, [full, `${[...new Set(used)].join('')} `]]) {
    const kept = await subsetFont(source, text, {
      targetFormat: 'woff2', variationAxes: { wdth: 100, wght: { min: 400, max: 700 } },
    });
    writeFileSync(`src/generated/${name}.woff2`, kept);
    console.log(`${name}.woff2:`, (kept.length / 1024).toFixed(1), 'KB');
  }
}
