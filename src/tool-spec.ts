export type TipShape = 'v' | 'flat' | 'radius' | 'concave';

export interface ToolSpec {
  product: string;
  shape: TipShape;
  /** Included angle in degrees; only meaningful for a V tip. */
  angle: number;
  widthMm: number;
  quantity: number;
  use: string;
  material: string;
  machine: string;
  company: string;
  country: string;
  job: string;
  notes: string;
  reference: Reference;
}

/** What the customer can send along to show the tool they need. */
export type Reference = 'none' | 'drawing' | 'photo' | 'sample';
export const isReference = (v: string): v is Reference => ['none', 'drawing', 'photo', 'sample'].includes(v);

const REFERENCE_LINES: Record<Exclude<Reference, 'none'>, string> = {
  drawing: 'Drawing: I will send it in my next message.',
  photo: 'Photo or sketch: I will send it in my next message.',
  sample: 'Sample tool: I have one. Please tell me how to send it.',
};

/** Opens a chat for someone who would rather send a drawing than fill in the form. */
export const drawingText = (item = 'a custom diamond tool'): string =>
  `Hello Om Sai Tools, I have a drawing for ${item} and would like a quotation. I will send the drawing in my next message.`;

export const SHAPE_NAMES: Record<TipShape, string> = {
  v: 'V point',
  flat: 'Flat',
  radius: 'Radius',
  concave: 'Concave',
};

/** Half width of the modelled tool, in scene units. */
export const HALF_WIDTH = 0.5;
/** Depth of the shank, and the seat cut into it for the diamond tip. */
export const DEPTH = 0.8;
export const SHOULDER_DROP = 0.5;
export const NOTCH_Z = 0.06;
export const SAMPLES = 41;

/**
 * Height of the cutting edge above the shoulder, sampled evenly left to right.
 * A fixed sample count means any two profiles can be blended point by point.
 */
export function tipProfile(shape: TipShape, angle = 90): number[] {
  return Array.from({ length: SAMPLES }, (_, i) => {
    const x = ((i / (SAMPLES - 1)) * 2 - 1) * HALF_WIDTH;
    const arc = Math.sqrt(Math.max(0, HALF_WIDTH ** 2 - x ** 2));
    switch (shape) {
      case 'v':
        return 0.06 + (HALF_WIDTH - Math.abs(x)) / Math.tan((angle * Math.PI) / 360);
      case 'flat':
        return 0.32;
      case 'radius':
        return 0.06 + arc;
      case 'concave':
        return 0.56 - arc * 0.85;
    }
  });
}

export const blend = (a: readonly number[], b: readonly number[], t: number): number[] =>
  a.map((v, i) => v + (b[i] - v) * t);

/** Millimetres with the inch equivalent, for buyers who work in either. */
export const dimension = (mm: number): string => `${mm} mm (${(mm / 25.4).toFixed(3)} in)`;

export function enquiryText(s: ToolSpec): string {
  const tip = s.shape === 'v' ? `${SHAPE_NAMES.v}, ${s.angle}° included angle` : SHAPE_NAMES[s.shape];
  const optional = (label: string, value: string) => (value.trim() ? [`${label}: ${value.trim()}`] : []);
  return [
    `Request for quotation: ${s.product}`,
    ...optional('Company', s.company),
    ...optional('Country', s.country),
    `Requirement: ${s.job}`,
    `Tip profile: ${tip}`,
    `Tip width: ${dimension(s.widthMm)}`,
    `Application: ${s.use}`,
    `Workpiece material: ${s.material}`,
    ...optional('Machine', s.machine),
    `Quantity: ${s.quantity}`,
    ...optional('Notes', s.notes),
    ...(s.reference === 'none' ? [] : [REFERENCE_LINES[s.reference]]),
    'Please confirm price, lead time and delivery terms.',
  ].join('\n');
}
