import { isLang, LANGUAGES, WORDS, type Lang } from './words';

/** Also read by the small script at the top of index.html, which takes returning Hindi and Gujarati readers to their pages. */
const KEY = 'language';

/** Asks a first-time visitor which language they want, and remembers the answer. */
export function setUpLanguage(lang: Lang): void {
  const links = [...document.querySelectorAll<HTMLAnchorElement>('a.lang')];
  // The page not found page has no version in the other languages
  if (!document.querySelector('link[hreflang]')) return;

  const save = (choice: Lang) => {
    try {
      localStorage.setItem(KEY, choice);
    } catch { /* storage is full or blocked: the link still works */ }
  };
  for (const a of links) a.addEventListener('click', () => { if (isLang(a.lang)) save(a.lang); });

  try {
    if (localStorage.getItem(KEY)) return;
  } catch {
    return; // the answer could not be remembered, so asking would repeat on every page
  }

  const ask = () => {
    const words = WORDS[lang];
    const options = Object.entries(LANGUAGES).map(([code, name]) =>
      `<button class="button line" type="button" value="${code}" lang="${code}">${name}</button>`).join('');
    const dialog = document.createElement('dialog');
    dialog.id = 'language';
    dialog.tabIndex = -1;
    dialog.setAttribute('aria-labelledby', 'language-title');
    dialog.innerHTML = `
      <button class="close" type="button" value="${lang}" aria-label="${words.close}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button>
      <h2 id="language-title"><span lang="en">Choose your language</span> <span lang="hi">अपनी भाषा चुनें</span> <span lang="gu">તમારી ભાષા પસંદ કરો</span></h2>
      <div>${options}</div>
      <p>${words.languageNote}</p>`;
    dialog.addEventListener('click', (e) => {
      if (!(e.target instanceof Element)) return;
      const chosen = e.target.closest('button')?.value;
      const link = links.find((a) => a.lang === chosen);
      if (link && isLang(chosen)) {
        save(chosen);
        location.replace(link.href + location.search + location.hash);
      } else if (chosen || e.target === dialog) dialog.close(); // a click on the dialog itself is outside the box
    });
    dialog.addEventListener('close', () => {
      save(lang);
      dialog.remove();
    });
    document.body.append(dialog);
    dialog.showModal();
    dialog.focus(); // the box itself, so no language looks chosen already
  };
  // After the page has loaded, so it never delays the first screen
  const later = () => setTimeout(ask, 700);
  if (document.readyState === 'complete') later();
  else addEventListener('load', later, { once: true });
}
