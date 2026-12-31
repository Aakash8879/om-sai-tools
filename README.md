# Om Sai Tools website

    npm install
    npm run dev      # http://localhost:5199
    npm test
    npm run build    # static site in dist/, ready for any web host

- Phone number, opening hours and the WhatsApp switch: `src/business.ts`. Hours, address and phone also appear in `index.html` (page text and search-engine data).
- After changing the shank shape or the Hindi text, run `npm run assets` to rebuild `src/generated/`.
- 3D models are built in code in `src/models.ts`; how they move with the page is in `src/scene.ts`.

Live site: https://om-sai-tools.vercel.app/. Every push to `main` deploys there automatically through Vercel. A copy is at https://aakash8879.github.io/om-sai-tools/, served from the `gh-pages` branch; that one is updated by hand from `dist/`.
If the site moves to its own domain, change the canonical and `og:url` addresses in `index.html`.
