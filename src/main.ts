import '@fontsource-variable/anek-latin/wdth.css';
import './styles.css';
import { business, hoursInZone, openStatus } from './business';
import { setUpChat } from './chat';
import { setUpLanguage } from './language';
import { setUpMenu } from './menu';
import { dimension, drawingText, enquiryText, HALF_WIDTH, isReference, SAMPLES, tipProfile, type TipShape, type ToolSpec } from './tool-spec';
import { startStage } from './stage';
import type { Send, Turnable } from './stage-types';
import { pageLang, WORDS } from './words';

const lang = pageLang();
const words = WORDS[lang];

function $<T extends Element = HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Missing element: ${selector}`);
  return node;
}

/* Work that can wait for the first paint, one short task at a time, so taps are answered in between */
const waiting: Array<() => void> = [];
const next = () => {
  const task = waiting.shift();
  if (!task) return;
  setTimeout(next);
  task();
};
requestAnimationFrame(() => setTimeout(next));

/* The first paint lays out only the first screen (see .laid in the styles); the rest follows section by section */
for (const section of document.querySelectorAll<HTMLElement>('main > section:not(#top)')) {
  waiting.push(() => {
    section.classList.add('laid');
    section.getBoundingClientRect(); // lay it out now, in this short task
  });
}

/* Opening status, refreshed each minute */
const showStatus = () => {
  const s = openStatus(new Date(), lang);
  $('#status').textContent = s.label;
  $('#status').classList.toggle('open', s.open);
};
waiting.push(showStatus);
setInterval(showStatus, 60_000);

waiting.push(() => {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const localHours = hoursInZone(new Date(), zone, lang);
  if (!localHours) return;
  $('#local-hours').hidden = false;
  $('#local-hours dt').textContent = words.mondayLocal;
  $('#local-hours dd').textContent = `${localHours} (${zone.replaceAll('_', ' ')})`;
});

/* Header takes the colour of the section beneath it */
const header = $('header');
const themeColor = $<HTMLMetaElement>('meta[name=theme-color]');
const fields = [...document.querySelectorAll<HTMLElement>('[data-field]')];
const places = [...document.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"]:not(.nav-quote)')];
const paintHeader = () => {
  const under = fields.find((f) => f.getBoundingClientRect().bottom > 40);
  const field = under?.dataset.field ?? 'oxide';
  // The menu marks the section being read, a little above the middle of the screen
  const reading = fields.find((f) => f.getBoundingClientRect().bottom > innerHeight * 0.45);
  for (const a of places) {
    if (a.hash === `#${reading?.id}`) a.setAttribute('aria-current', 'true');
    else a.removeAttribute('aria-current');
  }
  if (header.dataset.on !== field || !themeColor.dataset.set) {
    header.dataset.on = field;
    themeColor.dataset.set = 'yes';
    // Phone browsers tint their own bar to match
    themeColor.content = getComputedStyle(document.documentElement).getPropertyValue(`--${field}`).trim();
  }
};
addEventListener('scroll', paintHeader, { passive: true });
waiting.push(paintHeader);

setUpMenu(header, $<HTMLButtonElement>('#menu'), words);
waiting.push(() => setUpLanguage(lang));

/* Tool builder */
let scene: Send | undefined;
const form = $<HTMLFormElement>('#builder');

const isShape = (v: string): v is TipShape => ['v', 'flat', 'radius', 'concave'].includes(v);

const readSpec = (): ToolSpec => {
  const data = new FormData(form);
  const text = (k: string) => String(data.get(k) ?? '');
  const shape = text('shape');
  const reference = text('reference');
  return {
    product: text('product'),
    shape: isShape(shape) ? shape : 'v',
    angle: Number(text('angle') || 90),
    widthMm: Number(text('width')),
    quantity: Math.min(999, Math.max(1, Math.round(Number(text('quantity'))) || 1)),
    use: text('use'),
    material: text('material'),
    machine: text('machine'),
    company: text('company'),
    country: text('country'),
    job: text('job'),
    notes: text('notes'),
    reference: isReference(reference) ? reference : 'none',
  };
};

const update = () => {
  const spec = readSpec();
  $('#angle-row').hidden = spec.shape !== 'v';
  $('#angle-out').textContent = `${spec.angle}°`;
  $('#width-out').textContent = dimension(spec.widthMm);

  const profile = tipProfile(spec.shape, spec.angle);
  scene?.({ type: 'profile', profile });

  // Cross-section of the groove this tip leaves in the metal.
  const span = 60 + spec.widthMm * 9;
  const low = Math.min(...profile);
  const points = profile.map((y, i) => {
    const x = 160 + ((i / (SAMPLES - 1)) * 2 - 1) * (span / 2);
    return `${x.toFixed(1)},${(38 + (y - low) * (span / (HALF_WIDTH * 2))).toFixed(1)}`;
  });
  const deepest = 38 + (Math.max(...profile) - low) * span;
  const flat = spec.shape === 'flat' ? 16 : 0;
  const cut = flat ? points.map((p) => `${p.split(',')[0]},${38 + flat}`) : points;
  $('#groove').setAttribute('d', `M0 38H${160 - span / 2}L${cut.join('L')}L${160 + span / 2} 38H320V220H0Z`);
  $('#groove-width').setAttribute('d', `M${160 - span / 2} 14v14M${160 + span / 2} 14v14M${160 - span / 2} 21H${160 + span / 2}`);
  $('#groove-svg').setAttribute('viewBox', `0 0 320 ${Math.max(110, deepest + 26).toFixed(0)}`);

  $('#attach').hidden = !business.hasWhatsApp || (spec.reference !== 'drawing' && spec.reference !== 'photo');
  $('#attach-what').textContent = spec.reference === 'photo' ? words.photo : words.drawing;

  const message = enquiryText(spec, lang);
  $('#message').textContent = message;
  const digits = business.phoneE164.replace('+', '');
  $<HTMLAnchorElement>('#send').href = business.hasWhatsApp
    ? `https://wa.me/${digits}?text=${encodeURIComponent(message)}`
    : `sms:${business.phoneE164}?body=${encodeURIComponent(message)}`;
  if (business.email) {
    const mail = $<HTMLAnchorElement>('#email');
    mail.hidden = false;
    mail.href = `mailto:${business.email}?subject=${encodeURIComponent('Request for quotation: PCD diamond tool')}&body=${encodeURIComponent(message)}`;
  }
  $('#send').textContent = business.hasWhatsApp ? words.sendWhatsApp : words.sendText;
};
form.addEventListener('input', update);
/* A product's own quote link, here or on its page, fills in that product */
const choose = (product: string, job: string) => {
  const select = $<HTMLSelectElement>('#product');
  if ([...select.options].some((o) => o.value === product)) select.value = product;
  for (const radio of form.querySelectorAll<HTMLInputElement>('[name=job]')) if (radio.value === job) radio.checked = true;
  update();
};
for (const link of document.querySelectorAll<HTMLAnchorElement>('.ask[data-product]')) {
  link.addEventListener('click', () => choose(link.dataset.product ?? '', link.dataset.job ?? ''));
}
const asked = new URLSearchParams(location.search);
if (asked.has('product')) choose(asked.get('product') ?? '', asked.get('job') ?? '');
form.addEventListener('submit', (e) => e.preventDefault());
waiting.push(update);

$('#copy').addEventListener('click', async () => {
  const note = $('#copied');
  try {
    await navigator.clipboard.writeText($('#message').textContent ?? '');
    note.textContent = words.copied;
  } catch {
    note.textContent = words.copyBlocked;
  }
});

/* Any model marked data-turn can be turned by dragging, or with the arrow keys */
const turnable = (v: string | undefined): v is Turnable =>
  ['builder', 'bangle', 'custom', 'posalux', 'flywheel', 'reshape', 'badge'].includes(v ?? '');

for (const node of document.querySelectorAll<HTMLElement>('[data-turn]')) {
  const model = node.dataset.turn;
  if (!turnable(model)) continue;
  // Measured from positions: movementX is unreliable for touch in some phone browsers
  let x = 0;
  let y = 0;
  node.addEventListener('pointerdown', (e) => {
    node.setPointerCapture(e.pointerId);
    x = e.clientX;
    y = e.clientY;
  });
  node.addEventListener('pointermove', (e) => {
    if (!node.hasPointerCapture(e.pointerId)) return;
    scene?.({ type: 'turn', model, dx: (e.clientX - x) * 0.011, dy: (e.clientY - y) * 0.008 });
    x = e.clientX;
    y = e.clientY;
  });
  node.addEventListener('keydown', (e) => {
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2],
    };
    const move = step[e.key];
    if (!move) return;
    e.preventDefault();
    scene?.({ type: 'turn', model, dx: move[0], dy: move[1] });
  });
}

/* WhatsApp buttons. The floating one on phones shrinks to an icon after the first screen. */
const chat = $<HTMLAnchorElement>('#chat');
if (business.hasWhatsApp) {
  const href = `https://wa.me/${business.phoneE164.replace('+', '')}?text=${encodeURIComponent(words.greeting)}`;
  for (const link of [chat, $<HTMLAnchorElement>('#chat-here')]) {
    link.href = href;
    link.hidden = false;
  }
  $<HTMLAnchorElement>('#send-drawing').href = `https://wa.me/${business.phoneE164.replace('+', '')}?text=${encodeURIComponent(drawingText(undefined, lang))}`;
  $('#drawing-first').hidden = false;
  setUpChat(chat, [$('#drawing-first'), form, $('#details'), $('footer')]);
  new IntersectionObserver(([entry]) => chat.classList.toggle('small', !entry.isIntersecting)).observe($('.hero-text'));
}

/* Until the 3D is ready, and if it cannot run, the page shows a still picture of the first tool */
const steps = [...document.querySelectorAll<HTMLElement>('#steps li')];
waiting.push(() => {
  scene = startStage(
    {
      canvas: $<HTMLCanvasElement>('#stage'),
      boxes: {
        hero: $('#hero-slot'),
        anatomy: $('#anatomy'), anatomySlot: $('#anatomy-slot'),
        cut: $('#cut'), cutSlot: $('#cut-slot'),
        custom: $('#p-custom'), posalux: $('#p-posalux'), flywheel: $('#p-flywheel'), reshape: $('#p-reshape'),
        builder: $('#viewer'), contact: $('#medallion'),
      },
      labels: { tip: $('#l-tip'), braze: $('#l-braze'), shank: $('#l-shank'), screw: $('#l-screw') },
    },
    (event) => {
      switch (event.type) {
        case 'first-frame': document.documentElement.classList.add('ready'); break;
        case 'step': steps.forEach((li, i) => li.classList.toggle('active', i === event.step)); break;
        case 'facets': $('#facets').textContent = String(event.count); break;
        case 'finished': $('#cut').classList.toggle('finished', event.finished); break;
      }
    },
  );
  update(); // hands the scene the chosen tip
});
