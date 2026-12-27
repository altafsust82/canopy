// Calendar files that Google, Apple and Outlook read.
export type Entry = {
  id: string;
  at: number;
  start: number;
  end: number;
  title: string;
  where?: string;
  text?: string;
  status: string;
  /** Minutes before the visit that the visitor's own calendar reminds them. */
  alarms?: number[];
};
const esc = (s: string) => s.replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n'),
  at = (t: number) => new Date(t).toISOString().replace(/[-:]|\.\d{3}/g, '');
/* lines longer than 75 bytes are folded, never in the middle of a letter */
const fold = (l: string) => {
  const o: string[] = [];
  let c = '',
    n = 0;
  for (const x of l) {
    const b = Buffer.byteLength(x);
    if (n + b > 73) {
      o.push(c);
      c = ' ';
      n = 1;
    }
    c += x;
    n += b;
  }
  return [...o, c].join('\r\n');
};
export const event = (b: Entry): string[] => [
  'BEGIN:VEVENT',
  'UID:' + b.id + '@canopy-calendar',
  'DTSTAMP:' + at(b.at),
  'DTSTART:' + at(b.start),
  'DTEND:' + at(b.end),
  'SUMMARY:' + esc(b.title),
  ...(b.where ? ['LOCATION:' + esc(b.where)] : []),
  ...(b.text ? ['DESCRIPTION:' + esc(b.text)] : []),
  'STATUS:' + (b.status === 'off' ? 'CANCELLED' : b.status === 'ask' ? 'TENTATIVE' : 'CONFIRMED'),
  ...(b.alarms || []).flatMap((m) => [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    'DESCRIPTION:' + esc(b.title),
    'TRIGGER:-PT' + m + 'M',
    'END:VALARM',
  ]),
  'END:VEVENT',
];
export const file = (name: string, l: Entry[]): string =>
  [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Canopy//Calendar//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'X-WR-CALNAME:' + esc(name),
    'REFRESH-INTERVAL;VALUE=DURATION:PT1H',
    ...l.flatMap(event),
    'END:VCALENDAR',
    '',
  ]
    .map(fold)
    .join('\r\n');
