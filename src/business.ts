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
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

const clock = (minutes: number): string => {
  const h = Math.floor(minutes / 60);
  return `${h % 12 || 12} ${h < 12 ? 'AM' : 'PM'}`;
};

export interface OpenStatus {
  open: boolean;
  label: string;
}

export function openStatus(now: Date): OpenStatus {
  const ist = new Date(now.getTime() + IST_OFFSET_MS); // read with UTC getters
  const day = ist.getUTCDay();
  const minutes = ist.getUTCHours() * 60 + ist.getUTCMinutes();

  if (day !== 0) {
    const current = PERIODS.find(([from, to]) => minutes >= from && minutes < to);
    if (current) return { open: true, label: `Open now, until ${clock(current[1])} IST` };
    const later = PERIODS.find(([from]) => minutes < from);
    if (later) return { open: false, label: `Closed now, opens at ${clock(later[0])} IST` };
  }
  const next = day === 6 || day === 0 ? 1 : day + 1;
  const when = day === 6 ? 'Monday' : (day + 1) % 7 === next ? 'tomorrow' : DAYS[next];
  return { open: false, label: `Closed now, opens ${when} at ${clock(PERIODS[0][0])} IST` };
}

/**
 * The workshop's Monday hours as seen on a visitor's clock, or null when that clock already
 * matches India. The weekday is included because Monday morning in Mumbai is Sunday in the Americas.
 */
export function hoursInZone(now: Date, timeZone: string): string | null {
  const ist = new Date(now.getTime() + IST_OFFSET_MS);
  const daysToMonday = (8 - ist.getUTCDay()) % 7;
  const midnight =
    Date.UTC(ist.getUTCFullYear(), ist.getUTCMonth(), ist.getUTCDate() + daysToMonday) - IST_OFFSET_MS;
  const show = (zone: string) => {
    const format = new Intl.DateTimeFormat('en-GB', {
      weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: zone,
    });
    return PERIODS.map(([from, to]) =>
      [from, to].map((m) => format.format(new Date(midnight + m * 60_000))).join(' to '),
    ).join(', and ');
  };
  const local = show(timeZone);
  return local === show('Asia/Kolkata') ? null : local;
}
