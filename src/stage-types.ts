/** What the page and the 3D scene say to each other. The scene never touches the page, so it can run in a worker. */
export type Turnable = 'builder' | 'bangle' | 'custom' | 'posalux' | 'flywheel' | 'reshape' | 'badge';
export type Part = 'tip' | 'braze' | 'shank' | 'screw';
export type BoxName =
  | 'hero' | 'anatomy' | 'anatomySlot' | 'cut' | 'cutSlot'
  | 'custom' | 'posalux' | 'flywheel' | 'reshape' | 'builder' | 'contact';

export interface Box { left: number; top: number; width: number; height: number }

/** The page as the scene sees it: sizes in CSS pixels, boxes relative to the window. */
export interface View {
  width: number;
  height: number;
  ratio: number;
  calm: boolean;
  hidden: boolean;
  /** Mouse position, from -1 to 1. */
  pointer: { x: number; y: number };
  boxes: Record<BoxName, Box>;
}

export type SceneCommand =
  | { type: 'view'; view: View }
  | { type: 'profile'; profile: number[] }
  /** Turns one model by hand, in radians. */
  | { type: 'turn'; model: Turnable; dx: number; dy: number };

export type SceneEvent =
  /** The first tool is on screen; the other models follow in the background. */
  | { type: 'first-frame' }
  | { type: 'step'; step: number }
  | { type: 'facets'; count: number }
  /** The last facet is cut and the finished bangle is on show. */
  | { type: 'finished'; finished: boolean }
  /** Where each part's label belongs inside the anatomy slot; parts left out are hidden. */
  | { type: 'labels'; at: Partial<Record<Part, [x: number, y: number]>> }
  | { type: 'failed'; reason: string };

export type ToWorker = SceneCommand | { type: 'start'; canvas: OffscreenCanvas; view: View };
export type Send = (command: SceneCommand) => void;
