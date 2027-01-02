# Om Sai Tools website

    npm install
    npm run dev      # http://localhost:5199
    npm test
    npm run build    # static site in dist/, ready for any web host

- Phone number, opening hours and the WhatsApp switch: `src/business.ts`. Hours, address and phone also appear in `index.html` (page text and search-engine data).
- After changing the shank shape or the Hindi text, run `npm run assets` to rebuild `src/generated/`.
- Product pages: the words are in `src/pages.ts`, the layout in `scripts/build-pages.ts`, which also writes the sitemap. `scripts/product-images.html` draws their pictures.
- Hindi and Gujarati versions: `/hi/` and `/gu/` are made from `index.html` by `scripts/build-pages.ts`. Their words are in `src/home-hi.ts`, `src/pages-hi.ts`, `src/home-gu.ts`, `src/pages-gu.ts` and `src/words.ts`. After changing English text, change the others too (the build stops if one is missing), then run `npm run assets` so the fonts have every letter.
- First-time visitors are asked for their language by `src/language.ts`; the answer is kept in their browser.
- `404.html` is shown for addresses that do not exist.
- If the site gets its own domain, change the address in `src/pages.ts`, `index.html` and `public/robots.txt`. If GitHub Pages serves that domain, also remove `SITE_ROOT` from `.github/workflows/pages.yml`.
- The picture shown when the link is shared is `public/link-preview.jpg`; `scripts/link-preview.html` draws it.
- 3D models are built in code in `src/models.ts`; how they move with the page is in `src/scene.ts`. The scene runs in a background worker (`src/scene.worker.ts`); `src/stage.ts` connects it to the page, and runs it on the page where a worker cannot draw.
- The first tool shows as a still picture until the live model is ready. If its pose, lights or shape change, redraw it with `scripts/hero-image.html`.

Live site: https://om-sai-tools.vercel.app/ (deployed by Vercel). A copy is at https://aakash8879.github.io/om-sai-tools/ (published by `.github/workflows/pages.yml`, after the tests pass). Every push to `main` updates both.
If the site moves to its own domain, change the canonical and `og:url` addresses in `index.html`.
