import { WORDS, type Lang } from './words';

/** Also read by the small script at the top of index.html, which takes returning Hindi readers to /hi/. */
const KEY = 'language';

/** Asks a first-time visitor which language they want, and remembers the answer. */
export function setUpLanguage(lang: Lang): void {
  const link = document.querySelector<HTMLAnchorElement>('a.lang');
  // The page not found page has no version in the other language
  if (!link || !document.querySelector('link[hreflang]')) return;
  const other: Lang = lang === 'hi' ? 'en' : 'hi';

  const save = (choice: Lang) => {
    try {
      localStorage.setItem(KEY, choice);
    } catch { /* storage is full or blocked: the link still works */ }
  };
  for (const a of document.querySelectorAll('a.lang')) a.addEventListener('click', () => save(other));

  try {
    if (localStorage.getItem(KEY)) return;
  } catch {
    return; // the answer could not be remembered, so asking would repeat on every page
  }

  const ask = () => {
    const words = WORDS[lang];
    const option = (code: Lang, name: string) =>
      `<button class="button line" type="button" value="${code}" lang="${code}">${name}</button>`;
    const dialog = document.createElement('dialog');
    dialog.id = 'language';
    dialog.tabIndex = -1;
    dialog.setAttribute('aria-labelledby', 'language-title');
    dialog.innerHTML = `
      <button class="close" type="button" value="${lang}" aria-label="${words.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      <h2 id="language-title"><span lang="en">Choose your language</span> <span lang="hi">अपनी भाषा चुनें</span></h2>
      <div>${option('en', 'English')}${option('hi', 'हिन्दी')}</div>
      <p>${words.languageNote}</p>`;
    dialog.addEventListener('click', (e) => {
      if (!(e.target instanceof Element)) return;
      const chosen = e.target.closest('button')?.value;
      if (chosen === other) {
        save(other);
        location.replace(link.href + location.search + location.hash);
      } else if (chosen || e.target === dialog) dialog.close(); // a click on the dialog itself is outside the box
    });
    dialog.addEventListener('close', () => {
      save(lang);
      dialog.remove();
    });
    document.body.append(dialog);
    dialog.showModal();
    dialog.focus(); // the box itself, so neither language looks chosen already
  };
  // After the page has loaded, so it never delays the first screen
  const later = () => setTimeout(ask, 700);
  if (document.readyState === 'complete') later();
  else addEventListener('load', later, { once: true });
}
