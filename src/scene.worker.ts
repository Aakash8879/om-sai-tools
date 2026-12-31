import latin from '@fontsource-variable/anek-latin/files/anek-latin-latin-wdth-normal.woff2?url';
import devanagari from './generated/devanagari.woff2?url';
import { createScene, fontSet } from './scene';
import type { SceneEvent, Send, ToWorker } from './stage-types';

let send: Send | undefined;
const emit = (event: SceneEvent) => self.postMessage(event);

self.addEventListener('message', ({ data }: MessageEvent<ToWorker>) => {
  if (data.type !== 'start') {
    send?.(data);
    return;
  }
  try {
    // A worker does not see the page's fonts
    const fonts = fontSet();
    fonts?.add(new FontFace('Anek Latin Variable', `url(${latin})`, { weight: '100 800', display: 'swap' }));
    fonts?.add(new FontFace('Anek Devanagari Subset', `url(${devanagari})`, { weight: '400 700', display: 'swap' }));
    send = createScene(data.canvas, data.view, emit);
  } catch (error) {
    emit({ type: 'failed', reason: String(error) });
  }
});
