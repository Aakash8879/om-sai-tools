import { WORDS, type Lang } from './words.ts';

/** Single source of truth for shop details (from the shop's Google Business Profile). */
export const business = {
  phoneDisplay: '+91 98929 90611',
  phoneE164: '+919892990611',
  /** Confirmed on WhatsApp. Set to false to send enquiries by SMS instead. */
  hasWhatsApp: true,
  /** Add the shop's address to show an email button, the usual route for overseas buyers. */
  email: '',
} satisfies { phoneDisplay: string; phoneE164: string; hasWhatsApp: boolean; email: string };

/** Opening periods in minutes after midnight, IST. Closed on Sunday. */
const PERIODS: ReadonlyArray<readonly [number, number]> = [
  [10 * 60, 13 * 60],
  [15 * 60, 20 * 60],
];
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

export interface OpenStatus {
  open: boolean;
  label: string;
}

export function openStatus(now: Date, lang: Lang = 'en'): OpenStatus {
  const words = WORDS[lang];
  const clock = (minutes: number) => words.hour(Math.floor(minutes / 60));
  const ist = new Date(now.getTime() + IST_OFFSET_MS); // read with UTC getters
  const day = ist.getUTCDay();
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();

  if (day !== 0) {
    const current = PERIODS.find(([from, to]) => minutes >= from && minutes < to);
    if (current) return { open: true, label: words.openUntil(clock(current[1])) };
    const later = PERIODS.find(([from]) => minutes < from);
    if (later) return { open: false, label: words.opensAt(clock(later[0])) };
  }
  // After hours the next opening is tomorrow, except on Saturday because Sunday is closed
  const opening = clock(PERIODS[0][0]);
  return { open: false, label: day === 6 ? words.opensMonday(opening) : words.opensTomorrow(opening) };
}

/**
 * The workshop's Monday hours as seen on a visitor's clock, or null when that clock already
 * matches India. The weekday is included because Monday morning in Mumbai is Sunday in the Americas.
 */
export function hoursInZone(now: Date, timeZone: string, lang: Lang = 'en'): string | null {
  const words = WORDS[lang];
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const daysToMonday = (8 - ist.getUTCDay()) % 7;
  const midnight =
    Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + daysToMonday) - IST_OFFSET_MS;
  const show = (zone: string) => {
    const format = new Intl.DateTimeFormat(words.locale, {
      weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zone,
    });
    return PERIODS.map(([from, to]) =>
      [from, to].map((m) => format.format(new Date(midnight + m * 60_000))).join(words.to),
    ).join(words.and);
  };
  const local = show(timeZone);
  return local === show('Asia/Kolkata') ? null : local;
}
