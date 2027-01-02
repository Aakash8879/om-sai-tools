import type { WORDS } from './words';

/** Opens and closes the phone menu. Shared by the home page and the product pages. */
export function setUpMenu(header: HTMLElement, menu: HTMLButtonElement, words: Pick<(typeof WORDS)['en'], 'menu' | 'closeMenu'>): void {
  const setMenu = (open: boolean) => {
    header.classList.toggle('open', open);
    menu.setAttribute('aria-expanded', String(open));
    menu.setAttribute('aria-label', open ? words.closeMenu : words.menu);
  };
  menu.addEventListener('click', () => setMenu(!header.classList.contains('open')));
  document.addEventListener('click', (e) => {
    if (!(e.target instanceof Element) || !e.target.closest('#menu')) setMenu(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape' || !header.classList.contains('open')) return;
    setMenu(false);
    menu.focus();
  });
}
