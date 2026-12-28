/* When a week begins where somebody lives. */
/** The Monday of this week where the owner is, and whether its summary is due: from eight o'clock, until Wednesday. */
export const weekOf = (tz: string, now: number): { monday: string; due: boolean } => {
  const f = new Intl.DateTimeFormat('en-CA', {
    ...{ timeZone: tz || 'UTC', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit' },
    hour: '2-digit',
  } as const);
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  const d = Date.UTC(+p.year!, +p.month! - 1, +p.day!);
  const n = (new Date(d).getUTCDay() + 6) % 7;
  return { monday: new Date(d - n * 864e5).toISOString().slice(0, 10), due: n ? n < 3 : +p.hour! >= 8 };
};
