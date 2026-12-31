import '@fontsource-variable/anek-latin/wdth.css';
import './styles.css';
import { business, hoursInZone, openStatus } from './business';
import { dimension, enquiryText, HALF_WIDTH, SAMPLES, tipProfile, type TipShape, type ToolSpec } from './tool-spec';
import type { SceneHandle, Turnable } from './scene';

function $<T extends Element = HTMLElement>(selector: string): T {
  const node = document.querySelector<T>(selector);
  if (!node) throw new Error(`Missing element: ${selector}`);
  return node;
}

/* Opening status, refreshed each minute */
const showStatus = () => {
  const s = openStatus(new Date());
  $('#status').textContent = s.label;
  $('#status').classList.toggle('open', s.open);
};
showStatus();
setInterval(showStatus, 60_000);

const zone = Intl.DateTimeFormat().resolvedOptions().timeZone;
const localHours = hoursInZone(new Date(), zone);
if (localHours) {
  $('#local-hours').hidden = false;
  $('#local-hours dt').textContent = 'Monday in your time';
  $('#local-hours dd').textContent = `${localHours} (${zone.replaceAll('_', ' ')})`;
}

/* Header takes the colour of the section beneath it */
const header = $('header');
const fields = [...document.querySelectorAll<HTMLElement>('[data-field]')];
const paintHeader = () => {
  const under = fields.find((f) => f.getBoundingClientRect().bottom > 40);
  header.dataset.on = under?.dataset.field ?? 'oxide';
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const p = calm ? 0 : Math.min(1, scrollY / innerHeight);
  $('#backword').style.fontStretch = `${75 + p * 50}%`;
};
addEventListener('scroll', paintHeader, { passive: true });
paintHeader();

/* Tool builder */
let scene: SceneHandle | undefined;
const form = $<HTMLFormElement>('#builder');

const isShape = (v: string): v is TipShape => ['v', 'flat', 'radius', 'concave'].includes(v);

const readSpec = (): ToolSpec => {
  const data = new FormData(form);
  const text = (k: string) => String(data.get(k) ?? '');
  const shape = text('shape');
  return {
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
  };
};

const update = () => {
  const spec = readSpec();
  $('#angle-row').hidden = spec.shape !== 'v';
  $('#angle-out').textContent = `${spec.angle}°`;
  $('#width-out').textContent = dimension(spec.widthMm);

  const profile = tipProfile(spec.shape, spec.angle);
  scene?.setBuilderProfile(profile);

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

  const message = enquiryText(spec);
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
  $('#send').textContent = business.hasWhatsApp ? 'Send on WhatsApp' : 'Send as text message';
};
form.addEventListener('input', update);
form.addEventListener('submit', (e) => e.preventDefault());
update();

$('#copy').addEventListener('click', async () => {
  const note = $('#copied');
  try {
    await navigator.clipboard.writeText($('#message').textContent ?? '');
    note.textContent = 'Copied. Paste it into any chat or email.';
  } catch {
    note.textContent = 'Copying was blocked. Select the message above and copy it.';
  }
});

/* Any model marked data-turn can be turned by dragging, or with the arrow keys */
const turnable = (v: string | undefined): v is Turnable =>
  ['builder', 'bangle', 'custom', 'posalux', 'flywheel', 'reshape', 'badge'].includes(v ?? '');

for (const node of document.querySelectorAll<HTMLElement>('[data-turn]')) {
  const model = node.dataset.turn;
  if (!turnable(model)) continue;
  node.addEventListener('pointerdown', (e) => node.setPointerCapture(e.pointerId));
  node.addEventListener('pointermove', (e) => {
    if (node.hasPointerCapture(e.pointerId)) scene?.turn(model, e.movementX * 0.011, e.movementY * 0.008);
  });
  node.addEventListener('keydown', (e) => {
    const step: Record<string, [number, number]> = {
      ArrowLeft: [-0.25, 0], ArrowRight: [0.25, 0], ArrowUp: [0, -0.2], ArrowDown: [0, 0.2],
    };
    const move = step[e.key];
    if (!move) return;
    e.preventDefault();
    scene?.turn(model, ...move);
  });
}

/* Floating WhatsApp button on phones; it steps aside while the quotation form is in view */
const chat = $<HTMLAnchorElement>('#chat');
if (business.hasWhatsApp) {
  chat.href = `https://wa.me/${business.phoneE164.replace('+', '')}?text=${encodeURIComponent('Hello Om Sai Tools, I would like a quotation for a diamond tool.')}`;
  chat.hidden = false;
  const formInView = new IntersectionObserver(([entry]) => chat.classList.toggle('away', entry.isIntersecting));
  formInView.observe(form);
}

/* 3D is loaded after the page is readable; without WebGL the page stands on its own */
async function start() {
  try {
    const { createScene } = await import('./scene');
    const steps = [...document.querySelectorAll<HTMLElement>('#steps li')];
    scene = createScene(
      {
        canvas: $<HTMLCanvasElement>('#stage'),
        hero: $('#hero-slot'),
        anatomy: $('#anatomy'), anatomySlot: $('#anatomy-slot'),
        cut: $('#cut'), cutSlot: $('#cut-slot'),
        products: {
          custom: $('#p-custom'), posalux: $('#p-posalux'), flywheel: $('#p-flywheel'), reshape: $('#p-reshape'),
        },
        builder: $('#viewer'),
        contact: $('#medallion'),
        labels: { tip: $('#l-tip'), braze: $('#l-braze'), shank: $('#l-shank'), screw: $('#l-screw') },
      },
      {
        onAnatomyStep: (n) => steps.forEach((li, i) => li.classList.toggle('active', i === n)),
        onFacets: (n) => { $('#facets').textContent = String(n); },
        onFinished: (finished) => $('#cut').classList.toggle('finished', finished),
        onFirstFrame: () => document.documentElement.classList.add('ready'),
      },
    );
    update();
  } catch (error) {
    console.error('3D scene could not start', error);
    document.documentElement.classList.add('no-3d');
  }
}
void start();
