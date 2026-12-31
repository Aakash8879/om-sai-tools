/** Writes one light, static page per product, plus the sitemap. Runs before dev and build; the output is not committed. */
import { mkdirSync, writeFileSync } from 'node:fs';
import { business } from '../src/business.ts';
import { drawingText } from '../src/tool-spec.ts';
import { PRODUCT_PAGES, SITE, type ProductPage } from '../src/pages.ts';

const esc = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('"', '&quot;');
const digits = business.phoneE164.replace('+', '');

const html = (p: ProductPage) => {
  const url = `${SITE}${p.slug}/`;
  const image = `${SITE}images/${p.slug}.webp`;
  const quote = `../?${new URLSearchParams({ product: p.product, job: p.job })}#enquire`;
  const chat = `https://wa.me/${digits}?text=${encodeURIComponent(`Hello Om Sai Tools, I would like a quotation: ${p.name}.`)}`;
  const drawing = `https://wa.me/${digits}?text=${encodeURIComponent(drawingText(p.drawingFor))}`;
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
          { '@type': 'ListItem', position: 1, name: 'Om Sai Tools', item: SITE },
          { '@type': 'ListItem', position: 2, name: p.name, item: url },
        ],
      },
    ],
  };
  const others = PRODUCT_PAGES.filter((o) => o !== p).map((o) => `<li><a href="../${o.slug}/">${esc(o.name)}</a></li>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(p.title)}</title>
<meta name="description" content="${esc(p.description)}">
<meta name="robots" content="index,follow,max-image-preview:large">
<meta name="theme-color" content="#ffffff">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Om Sai Tools">
<meta property="og:title" content="${esc(p.title)}">
<meta property="og:description" content="${esc(p.description)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}link-preview.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<script type="application/ld+json">${JSON.stringify(data).replaceAll('<', '\\u003c')}</script>
</head>
<body class="page">
<a class="skip" href="#main">Skip to content</a>
<header data-on="white">
  <a class="brand" href="../">Om Sai Tools</a>
  <button id="menu" type="button" aria-expanded="false" aria-controls="nav" aria-label="Menu"><svg viewBox="0 0 24 24" aria-hidden="true"><path class="bars" d="M3 7h18M3 12h18M3 17h18"/><path class="cross" d="M5 5l14 14M19 5L5 19"/></svg></button>
  <nav id="nav" aria-label="Main">
    <a href="../#anatomy">Construction</a>
    <a href="../#products">Products</a>
    <a href="../#overseas">Overseas orders</a>
    <a href="../#visit">Contact</a>
    <a class="nav-quote" href="${esc(quote)}">Request a quote</a>
  </nav>
  <a class="call" href="${esc(quote)}">Request a quote</a>
</header>
<main id="main">
  <section class="white">
    <div class="wrap intro">
      <div>
        <p class="crumbs"><a href="../">Home</a> / <a href="../#products">Products</a> / ${esc(p.name)}</p>
        <h1>${esc(p.heading)}</h1>
        <p class="lead">${esc(p.lead)}</p>
        <p class="actions"><a class="button" href="${esc(quote)}">Request a quote</a><a class="button line" href="${esc(chat)}" target="_blank" rel="noopener">Message on WhatsApp</a></p>
      </div>
      <figure><img src="../images/${p.slug}.webp" width="1200" height="900" alt="${esc(p.alt)}" fetchpriority="high"><figcaption>3D illustration, not a photograph.</figcaption></figure>
    </div>
  </section>
  <section class="steel">
    <div class="wrap detail">
      <div>${p.sections.map(([h, ...text]) => `
        <h2>${esc(h)}</h2>${text.map((t) => `<p>${esc(t)}</p>`).join('')}`).join('')}
      </div>
      <aside>
        <h2>At a glance</h2>
        <dl class="facts">${p.facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>
        <h2>What to send for a quote</h2>
        <ul>${p.send.map((s) => `<li>${esc(s)}</li>`).join('')}</ul>
        <p class="actions"><a class="button line" href="${esc(drawing)}" target="_blank" rel="noopener">Send your drawing on WhatsApp</a></p>
        <p>Send the message first, then attach your drawing or photo in the chat.</p>
      </aside>
    </div>
  </section>
  <section class="white">
    <div class="wrap questions">
      <h2>Common questions</h2>
      <dl>${p.questions.map(([q, a]) => `<div><dt>${esc(q)}</dt><dd>${esc(a)}</dd></div>`).join('')}</dl>
    </div>
  </section>
  <section class="oxide">
    <div class="wrap closing">
      <h2>Ask the workshop</h2>
      <a class="phone" href="tel:${business.phoneE164}">${business.phoneDisplay}</a>
      <p>Vasari Hill Road, Prem Nagar, Goregaon West, Mumbai, Maharashtra 400104, India. Monday to Saturday, 10 AM to 1 PM and 3 PM to 8 PM, India time.</p>
    </div>
    <footer>
      <div><b>Om Sai Tools</b><p>Custom PCD diamond tools for jewellery production. Established in Mumbai, 2006.</p></div>
      <ul>${others}</ul>
      <p class="fine">© Om Sai Tools.</p>
      <p class="fine credit">Made by <a href="https://aakashh.in" target="_blank" rel="noopener">Aakash Solutions</a></p>
    </footer>
  </section>
</main>
<script type="module" src="/src/page.ts"></script>
</body>
</html>
`;
};

for (const p of PRODUCT_PAGES) {
  mkdirSync(p.slug, { recursive: true });
  writeFileSync(`${p.slug}/index.html`, html(p));
}
writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...PRODUCT_PAGES.map((p) => `${p.slug}/`)].map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join('\n')}
</urlset>
`);
console.log(`${PRODUCT_PAGES.length} product pages and sitemap written`);
