/**
 * The floating WhatsApp button on phones. It steps aside while the visitor reads down the page and
 * wherever the page shows its own WhatsApp button, and comes back on the way up.
 */
export function setUpChat(chat: HTMLElement, hideFor: readonly Element[]): void {
  const inView = new Set<Element>();
  let down = false;
  let last = scrollY;
  const place = () => chat.classList.toggle('away', down || inView.size > 0);

  const covered = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) inView.add(target);
      else inView.delete(target);
    }
    place();
  });
  for (const node of hideFor) covered.observe(node);

  addEventListener('scroll', () => {
    const moved = scrollY - last;
    if (Math.abs(moved) < 12) return; // ignore a resting thumb
    last = scrollY;
    down = moved > 0 && scrollY > 200;
    place();
  }, { passive: true });
  // Someone moving through the page with a keyboard must be able to reach it
  chat.addEventListener('focus', () => chat.classList.remove('away'));
}
