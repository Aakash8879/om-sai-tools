import type { BoxName, Part, SceneEvent, Send, ToWorker, View } from './stage-types';

export interface StageElements {
  canvas: HTMLCanvasElement;
  boxes: Record<BoxName, HTMLElement>;
  labels: Record<Part, HTMLElement>;
}
type PageEvent = Exclude<SceneEvent, { type: 'labels' | 'failed' }>;

const PARTS: readonly Part[] = ['tip', 'braze', 'shank', 'screw'];

/**
 * Runs the 3D scene in a worker, so building and drawing it never holds up the page. Browsers that
 * cannot draw 3D in a worker run the same scene on the page instead.
 */
export function startStage(el: StageElements, on: (event: PageEvent) => void): Send {
  const calm = matchMedia('(prefers-reduced-motion: reduce)');
  const pointer = { x: 0, y: 0 };
  let canvas = el.canvas;

  const box = (name: BoxName) => {
    const { left, top, width, height } = el.boxes[name].getBoundingClientRect();
    return { left, top, width, height };
  };
  const look = (): View => ({
    width: canvas.clientWidth,
    height: canvas.clientHeight,
    ratio: devicePixelRatio,
    calm: calm.matches,
    hidden: document.hidden,
    pointer: { ...pointer },
    boxes: {
      hero: box('hero'), anatomy: box('anatomy'), anatomySlot: box('anatomySlot'), cut: box('cut'), cutSlot: box('cutSlot'),
      custom: box('custom'), posalux: box('posalux'), flywheel: box('flywheel'), reshape: box('reshape'),
      builder: box('builder'), contact: box('contact'),
    },
  });

  const receive = (event: SceneEvent) => {
    if (event.type === 'failed') return;
    if (event.type !== 'labels') {
      on(event);
      return;
    }
    for (const part of PARTS) {
      const at = event.at[part];
      el.labels[part].classList.toggle('on', Boolean(at));
      if (at) el.labels[part].style.transform = `translate(${at[0]}px, ${at[1]}px)`;
    }
  };

  /** Everything asked for so far, so a scene that starts late or restarts can catch up. */
  let profile: number[] | undefined;
  let deliver: Send | undefined;
  const send: Send = (command) => {
    if (command.type === 'profile') profile = command.profile;
    deliver?.(command);
  };

  const onPage = async () => {
    try {
      const { createScene } = await import('./scene');
      deliver = createScene(canvas, look(), receive);
      if (profile) deliver({ type: 'profile', profile });
    } catch (error) {
      console.error('3D scene could not start', error);
      document.documentElement.classList.add('no-3d');
    }
  };

  const inWorker = () => {
    const worker = new Worker(new URL('./scene.worker.ts', import.meta.url), { type: 'module' });
    const post = (message: ToWorker, transfer: Transferable[] = []) => worker.postMessage(message, transfer);
    let running = false;
    const fallBack = () => {
      if (running) return;
      running = true; // only once
      worker.terminate();
      deliver = undefined;
      // A canvas handed to a worker cannot be taken back
      const fresh = canvas.cloneNode() as HTMLCanvasElement;
      canvas.replaceWith(fresh);
      canvas = fresh;
      void onPage();
    };
    worker.addEventListener('error', fallBack);
    worker.addEventListener('message', ({ data }: MessageEvent<SceneEvent>) => {
      if (data.type === 'failed') fallBack();
      else {
        if (data.type === 'first-frame') running = true;
        receive(data);
      }
    });
    const view = look();
    const offscreen = canvas.transferControlToOffscreen();
    post({ type: 'start', canvas: offscreen, view }, [offscreen]);
    deliver = post;
  };

  if ('transferControlToOffscreen' in canvas && typeof Worker !== 'undefined') inWorker();
  else void onPage();

  /* The scene hears about the page only when something moved */
  let queued = false;
  const report = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      send({ type: 'view', view: look() });
    });
  };
  addEventListener('scroll', report, { passive: true });
  addEventListener('resize', report);
  calm.addEventListener('change', report);
  // Animation frames stop in a hidden tab, so this one is sent directly
  document.addEventListener('visibilitychange', () => send({ type: 'view', view: look() }));
  addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse') return;
    pointer.x = (e.clientX / innerWidth) * 2 - 1;
    pointer.y = (e.clientY / innerHeight) * 2 - 1;
    report();
  }, { passive: true });
  const resized = new ResizeObserver(report);
  for (const node of [document.body, ...Object.values(el.boxes)]) resized.observe(node);

  return send;
}
