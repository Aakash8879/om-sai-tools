/** Writes the product pages, the Hindi version and the sitemap. Runs before dev and build; the output is not committed. */
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { business } from '../src/business.ts';
import { HOME_HI, SAME } from '../src/home-hi.ts';
import { PRODUCT_PAGES, SITE, type ProductPage } from '../src/pages.ts';
import { PRODUCT_PAGES_HI } from '../src/pages-hi.ts';
import { drawingText } from '../src/tool-spec.ts';
import { WORDS, type Lang } from '../src/words.ts';

const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const digits = business.phoneE164.replace('+', '');
const PAGES: Record<Lang, readonly ProductPage[]> = { en: PRODUCT_PAGES, hi: PRODUCT_PAGES_HI };
const folder: Record<Lang, string> = { en: '', hi: 'hi/' };

/** Headings and links around the product text, which are not on the home page. */
const FRAME_HI: Record<string, string> = {
  Home: 'होम',
  '3D illustration, not a photograph.': '3D चित्र, फ़ोटो नहीं।',
  'At a glance': 'एक नज़र में',
  'What to send for a quote': 'कोटेशन के लिए क्या भेजें',
  'Send the message first, then attach your drawing or photo in the chat.': 'पहले संदेश भेजें, फिर चैट में अपनी ड्रॉइंग या फ़ोटो जोड़ें।',
  'Common questions': 'आम सवाल',
  'Ask the workshop': 'वर्कशॉप से पूछें',
  'Vasari Hill Road, Prem Nagar, Goregaon West, Mumbai, Maharashtra 400104, India. Monday to Saturday, 10 AM to 1 PM and 3 PM to 8 PM, India time.': 'वसारी हिल रोड, प्रेम नगर, गोरेगाँव पश्चिम, मुंबई, महाराष्ट्र 400104। सोमवार से शनिवार, सुबह 10 से दोपहर 1 बजे और दोपहर 3 से रात 8 बजे तक।',
  '© Om Sai Tools.': '© Om Sai Tools.',
};
const hindi = (text: string) => {
  const found = HOME_HI[text] ?? FRAME_HI[text];
  if (found === undefined) throw new Error(`No Hindi for "${text}". Add it to src/home-hi.ts.`);
  return found;
};

const html = (p: ProductPage, lang: Lang) => {
  const t = (text: string) => (lang === 'hi' ? hindi(text) : text);
  const root = lang === 'hi' ? '../../' : '../'; // the site's own root; ../ is the home page in this language
  const url = `${SITE}${folder[lang]}${p.slug}/`;
  const other: Lang = lang === 'hi' ? 'en' : 'hi';
  const swap = `<a class="lang" href="${root}${folder[other]}${p.slug}/" lang="${other}" hreflang="${other}">${other === 'hi' ? 'हिन्दी' : 'English'}</a>`;
  const image = `${SITE}images/${p.slug}.webp`;
  const quote = `../?${new URLSearchParams({ product: p.product, job: p.job })}#enquire`;
  const chat = `https://wa.me/${digits}?text=${encodeURIComponent(WORDS[lang].quoteMessage(p.name))}`;
  const drawing = `https://wa.me/${digits}?text=${encodeURIComponent(drawingText(p.drawingFor, lang))}`;
  const data = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Service', '@id': `${url}#service`, name: p.name, serviceType: p.name, description: p.description, url, image,
        provider: { '@type': 'LocalBusiness', '@id': `${SITE}#business`, name: 'Om Sai Tools', url: SITE, telephone: business.phoneE164 },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Om Sai Tools', item: SITE + folder[lang] },
          { '@type': 'ListItem', position: 2, name: p.name, item: url },
        ],
      },
    ],
  };
  const others = PAGES[lang].filter((o) => o !== p).map((o) => `<li><a href="../${o.slug}/">${esc(o.name)}</a></li>`).join('');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#ffffff">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="en" href="${SITE}${p.slug}/">
<link rel="alternate" hreflang="hi" href="${SITE}hi/${p.slug}/">
<link rel="alternate" hreflang="x-default" href="${SITE}${p.slug}/">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Om Sai Tools">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}link-preview.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${root}favicon.svg" type="image/svg+xml">
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
</head>
<body class="page">
<a class="skip" href="#main">${t('Skip to content')}</a>
<header data-on="white">
  <a class="brand" href="../">Om Sai Tools</a>
  <button id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="${t('Menu')}"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="bars" d="M3 7h18M3 12h18M3 17h18"/><path class="cross" d="M5 5l14 14M19 5L5 19"/></svg></button>
  <nav id="nav" aria-label="${t('Main')}">
    <a href="../#anatomy">${t('Construction')}</a>
    <a href="../#products">${t('Products')}</a>
    <a href="../#overseas">${t('Overseas orders')}</a>
    <a href="../#visit">${t('Contact')}</a>
    ${swap}
    <a class="nav-quote" href="${esc(quote)}">${t('Request a quote')}</a>
  </nav>
  <a class="call" href="${esc(quote)}">${t('Request a quote')}</a>
</header>
<main id="main">
  <section class="white">
    <div class="wrap intro">
      <div>
        <p class="crumbs"><a href="../">${t('Home')}</a> / <a href="../#products">${t('Products')}</a> / ${esc(p.name)}</p>
        <h1>${esc(p.heading)}</h1>
        <p class="lead">${esc(p.lead)}</p>
        <p class="actions"><a class="button" href="${esc(quote)}">${t('Request a quote')}</a><a class="button line" href="${esc(chat)}" target="_blank" rel="noopener">${t('Message on WhatsApp')}</a></p>
      </div>
      <figure><img src="${root}images/${p.slug}.webp" width="1200" height="900" alt="${esc(p.alt)}" fetchpriority="high"><figcaption>${t('3D illustration, not a photograph.')}</figcaption></figure>
    </div>
  </section>
  <section class="steel">
    <div class="wrap detail">
      <div>${p.sections.map(([h, ...text]) => `
        <h2>${esc(h)}</h2>${text.map((t) => `<p>${esc(t)}</p>`).join('')}`).join('')}
      </div>
      <aside>
        <h2>${t('At a glance')}</h2>
        <dl class="facts">${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <h2>${t('What to send for a quote')}</h2>
        <ul>${p.send.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        <p class="actions"><a class="button line" href="${esc(drawing)}" target="_blank" rel="noopener">${t('Send your drawing on WhatsApp')}</a></p>
        <p>${t('Send the message first, then attach your drawing or photo in the chat.')}</p>
      </aside>
    </div>
  </section>
  <section class="white">
    <div class="wrap questions">
      <h2>${t('Common questions')}</h2>
      <dl>${p.questions.map(([q, a]) => `<div><dt>${esc(q)}</dt><dd>${esc(a)}</dd></div>`).join('')}</dl>
    </div>
  </section>
  <section class="oxide">
    <div class="wrap closing">
      <h2>${t('Ask the workshop')}</h2>
      <a class="phone" href="tel:${business.phoneE164}">${business.phoneDisplay}</a>
      <p class="actions"><a class="button" href="${chat}" target="_blank" rel="noopener">${t('Message on WhatsApp')}</a></p>
      <p>${t('Vasari Hill Road, Prem Nagar, Goregaon West, Mumbai, Maharashtra 400104, India. Monday to Saturday, 10 AM to 1 PM and 3 PM to 8 PM, India time.')}</p>
    </div>
    <footer>
      <div><b>Om Sai Tools</b><p>${t('Custom PCD diamond tools for jewellery production. Established in Mumbai, 2006.')}</p></div>
      <ul>${others}<li>${swap}</li></ul>
      <p class="fine">${t('© Om Sai Tools.')}</p>
      <p class="fine credit">${t('Made by')} <a href="https://aakashh.in" target="_blank" rel="noopener">Aakash Solutions</a></p>
    </footer>
  </section>
</main>
<a id="chat" class="small" href="${chat}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3a9 9 0 0 0-7.7 13.6L3 21l4.5-1.2A9 9 0 1 0 12 3z"/><path class="solid" d="M8.9 7.6c.3 0 .6.1.7.4l.7 1.6c.1.3 0 .6-.2.8l-.6.7c.7 1.4 1.8 2.4 3.3 3.1l.7-.8c.2-.2.5-.3.8-.2l1.6.7c.3.1.5.4.4.7-.1 1.300-1.200 2-2.300 1.900-3.500-.3-6.700-3.400-7-6.800C6.900 8.600 7.700 7.600 8.900 7.600z"/></svg><span>WhatsApp</span></a>
<script type="module" src="/src/page.ts"></script>
</body>
</html>
`;
};

/** The Hindi home page: index.html with every piece of text looked up, and its paths moved one folder down. */
const hindiHome = (source: string) => {
  const translate = (raw: string) => {
    const text = raw.trim();
    return !text || SAME.has(text) ? raw : raw.replace(text, () => hindi(text));
  };
  const [head, rest] = source.split('<body>');
  const end = rest.indexOf('<script type="module"');
  const body = rest.slice(0, end)
    .replaceAll(/<option>([^<]+)</g, '<option value="$1">$1<') // the form keeps working with the English names
    .replaceAll(/<a class="lang"[^>]*>[^<]*</g, '<a class="lang" href="../" lang="en" hreflang="en">English<')
    .replaceAll(/>([^<]+)</g, (whole, text: string) => (text === 'English' ? whole : `>${translate(text)}<`))
    .replaceAll(/(aria-label|placeholder)="([^"]+)"/g, (_, name: string, text: string) => `${name}="${hindi(text)}"`);
  const top = head
    .replace('<html lang="en">', '<html lang="hi">')
    .replace(/<script>try[^\n]*\n/, '') // only the English page sends Hindi readers on
    .replace(/<title>([^<]+)</, (_, text: string) => `<title>${hindi(text)}<`)
    .replaceAll(/(name="description"|property="og:(?:title|description|image:alt)") content="([^"]+)"/g, (_, name: string, text: string) => `${name} content="${hindi(text)}"`)
    .replaceAll(/(rel="canonical" href|property="og:url" content)="([^"]+)"/g, '$1="$2hi/"');
  return `${top}<body>${body}${rest.slice(end)}`.replaceAll(/(src|srcset|href)="\.\/(images|favicon)/g, '$1="../$2');
};

const write = (path: string, text: string) => {
  mkdirSync(path, { recursive: true });
  writeFileSync(`${path}index.html`, text);
};
for (const lang of ['en', 'hi'] as const) for (const p of PAGES[lang]) write(`${folder[lang]}${p.slug}/`, html(p, lang));
write('hi/', hindiHome(readFileSync('index.html', 'utf8').replaceAll('\r\n', '\n')));

const paths = ['en', 'hi'].flatMap((lang) => ['', ...PRODUCT_PAGES.map((p) => `${p.slug}/`)].map((path) => folder[lang as Lang] + path));
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${paths.map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`${paths.length} pages in the sitemap`);
