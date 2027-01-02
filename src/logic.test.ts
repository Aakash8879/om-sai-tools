import { describe, expect, it } from 'vitest';
import { hoursInZone, openStatus } from './business';
import { PRODUCT_PAGES } from './pages';
import { HOME_GU } from './home-gu';
import { HOME_HI } from './home-hi';
import { PRODUCT_PAGES_GU } from './pages-gu';
import { PRODUCT_PAGES_HI } from './pages-hi';
import { blend, dimension, drawingText, enquiryText, SAMPLES, tipProfile, type ToolSpec } from './tool-spec';

const ist = (s: string) => openStatus(new Date(`${s}+05:30`));

describe('openStatus', () => {
  it.each([
    ['2026-12-31T09:59', false, 'Closed now, opens at 10 AM IST'],
    ['2026-12-31T10:00', true, 'Open now, until 1 PM IST'],
    ['2026-12-31T13:00', false, 'Closed now, opens at 3 PM IST'],
    ['2026-12-31T19:59', true, 'Open now, until 8 PM IST'],
    ['2026-12-31T20:00', false, 'Closed now, opens tomorrow at 10 AM IST'],
    ['2027-01-02T21:00', false, 'Closed now, opens Monday at 10 AM IST'],
    ['2027-01-03T11:00', false, 'Closed now, opens tomorrow at 10 AM IST'],
  ])('%s', (at, open, label) => expect(ist(at)).toEqual({ open, label }));
});

describe('hoursInZone', () => {
  const now = new Date('2026-12-31T09:00Z');
  it('converts to the visitor clock and shows when the day differs', () => {
    expect(hoursInZone(now, 'Europe/Rome')).toBe('Mon 05:30 to Mon 08:30, and Mon 10:30 to Mon 15:30');
    expect(hoursInZone(now, 'America/New_York')).toContain('Sun 23:30');
  });
  it('is not needed in India', () => expect(hoursInZone(now, 'Asia/Kolkata')).toBeNull());
});

describe('dimension', () => {
  it('gives inches too', () => expect(dimension(5)).toBe('5 mm (0.197 in)'));
});

describe('tipProfile', () => {
  it('makes a sharper V taller, and symmetrical', () => {
    const v = tipProfile('v', 60);
    expect(Math.max(...v)).toBeGreaterThan(Math.max(...tipProfile('v', 120)));
    expect(v[0]).toBeCloseTo(v[SAMPLES - 1]);
  });
  it('blends between shapes', () => {
    const a = tipProfile('flat');
    const b = tipProfile('radius');
    expect(blend(a, b, 0)).toEqual(a);
    expect(blend(a, b, 0.5)[20]).toBeCloseTo((a[20] + b[20]) / 2);
  });
});

describe('enquiryText', () => {
  const spec: ToolSpec = { product: 'Posalux diamond tool', shape: 'v', angle: 120, widthMm: 4, quantity: 2, use: 'Bangles', material: 'Gold', machine: '', company: '', country: 'Italy', job: 'New tool', notes: ' ', reference: 'none' };
  it('opens with the product', () => expect(enquiryText(spec).split('\n')[0]).toBe('Request for quotation: Posalux diamond tool'));
  it('states the angle only for a V tip and skips empty notes', () => {
    expect(enquiryText(spec)).toContain('120° included angle');
    expect(enquiryText(spec)).toContain('Country: Italy');
    expect(enquiryText(spec)).not.toMatch(/Notes|Machine|Company/);
    expect(enquiryText({ ...spec, shape: 'flat' })).not.toContain('°');
  });
  it('mentions a drawing or sample only when there is one', () => {
    expect(enquiryText(spec)).not.toMatch(/Drawing|Photo|Sample/);
    expect(enquiryText({ ...spec, reference: 'drawing' })).toContain('Drawing: I will send it in my next message.');
    expect(enquiryText({ ...spec, reference: 'photo' })).toContain('Photo or sketch:');
    expect(enquiryText({ ...spec, reference: 'sample' })).toContain('Sample tool:');
  });
  it('can start from a drawing alone', () => expect(drawingText('a flywheel cutter')).toContain('I have a drawing for a flywheel cutter'));
});

describe('product pages', () => {
  const options = ['Custom PCD tool', 'Posalux diamond tool', 'Flywheel cutter'];
  it.each([...PRODUCT_PAGES.map((p) => [`en ${p.slug}`, p] as const), ...PRODUCT_PAGES_HI.map((p) => [`hi ${p.slug}`, p] as const), ...PRODUCT_PAGES_GU.map((p) => [`gu ${p.slug}`, p] as const)])('%s fits search results and the quotation form', (_slug, p) => {
    expect(p.title.length).toBeLessThanOrEqual(60);
    expect(p.description.length).toBeLessThanOrEqual(160);
    expect(p.description.length).toBeGreaterThan(110);
    expect(options).toContain(p.product);
    expect(['New tool', 'Modify an existing tool']).toContain(p.job);
  });
  it('have unique titles and descriptions', () => {
    expect(new Set(PRODUCT_PAGES.flatMap((p) => [p.title, p.description])).size).toBe(PRODUCT_PAGES.length * 2);
  });
  it('match between the languages in order, form choices and length', () => {
    const shape = (p: (typeof PRODUCT_PAGES)[number]) => [p.slug, p.product, p.job, p.facts.length, p.sections.map((s) => s.length), p.send.length, p.questions.length];
    expect(PRODUCT_PAGES_HI.map(shape)).toEqual(PRODUCT_PAGES.map(shape));
    expect(PRODUCT_PAGES_GU.map(shape)).toEqual(PRODUCT_PAGES.map(shape));
  });
});

describe('Hindi', () => {
  it('writes the enquiry and names the choices', () => {
    const text = enquiryText({ product: 'Flywheel cutter', shape: 'v', angle: 90, widthMm: 5, quantity: 1, use: 'Rings', material: 'Gold', machine: '', company: '', country: '', job: 'New tool', notes: '', reference: 'drawing' }, 'hi');
    expect(text).toContain('फ्लाईव्हील कटर');
    expect(text).toContain('V पॉइंट, 90° का कोण');
    expect(text.replace(/PCD|Posalux|V|mm|in\b/g, '')).not.toMatch(/[A-Za-z]/);
  });
  it('gives the opening status', () => {
    expect(openStatus(new Date('2026-12-31T16:00+05:30'), 'hi').label).toBe('अभी खुला है, रात 8 बजे तक (भारतीय समय)');
    expect(openStatus(new Date('2027-01-02T21:00+05:30'), 'hi').label).toContain('सोमवार सुबह 10 बजे');
  });
});

describe('Gujarati', () => {
  it('writes the enquiry and names the choices', () => {
    const text = enquiryText({ product: 'Flywheel cutter', shape: 'v', angle: 90, widthMm: 5, quantity: 1, use: 'Rings', material: 'Gold', machine: '', company: '', country: '', job: 'New tool', notes: '', reference: 'drawing' }, 'gu');
    expect(text).toContain('ફ્લાયવ્હીલ કટર');
    expect(text.replace(/PCD|Posalux|V|mm|in\b/g, '')).not.toMatch(/[A-Za-z]/);
  });
  it('gives the opening status', () => {
    expect(openStatus(new Date('2026-12-31T16:00+05:30'), 'gu').label).toBe('અત્યારે ખુલ્લું છે, રાત્રે 8 વાગ્યા સુધી (ભારતીય સમય)');
    expect(openStatus(new Date('2027-01-02T21:00+05:30'), 'gu').label).toContain('સોમવારે સવારે 10 વાગ્યે');
  });
  it('covers the same phrases as Hindi, with no Hindi left in', () => {
    expect(Object.keys(HOME_GU).sort()).toEqual(Object.keys(HOME_HI).sort());
    expect(JSON.stringify([HOME_GU, PRODUCT_PAGES_GU])).not.toMatch(/[\u0900-\u097F]/);
  });
});
