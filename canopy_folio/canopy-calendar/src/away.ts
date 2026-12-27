// Reads a calendar file from Google, Outlook, Apple or any other program and keeps one thing only: when the person is busy.
// Titles, places and guests are never kept. Pure: text in, a list of [start, end] out.
import { moment, addDays, zone as isZone } from './time.ts';

const DAY = 864e5,
  num = (d: string) => Date.parse(d + 'T00:00:00Z') / DAY,
  str = (n: number) => new Date(n * DAY).toISOString().slice(0, 10),
  wd = (n: number) => (((n + 4) % 7) + 7) % 7,
  WD: Record<string, number> = { SU: 0, MO: 1, TU: 2, WE: 3, TH: 4, FR: 5, SA: 6 };
/* Outlook writes time zones by their Windows names */
const WIN: Record<string, string> = {
  'Dateline Standard Time': 'Etc/GMT+12',
  'Hawaiian Standard Time': 'Pacific/Honolulu',
  'Alaskan Standard Time': 'America/Anchorage',
  'Pacific Standard Time': 'America/Los_Angeles',
  'Pacific Standard Time (Mexico)': 'America/Tijuana',
  'US Mountain Standard Time': 'America/Phoenix',
  'Mountain Standard Time': 'America/Denver',
  'Central America Standard Time': 'America/Guatemala',
  'Central Standard Time': 'America/Chicago',
  'Central Standard Time (Mexico)': 'America/Mexico_City',
  'Canada Central Standard Time': 'America/Regina',
  'SA Pacific Standard Time': 'America/Bogota',
  'Eastern Standard Time': 'America/New_York',
  'US Eastern Standard Time': 'America/Indiana/Indianapolis',
  'Venezuela Standard Time': 'America/Caracas',
  'Atlantic Standard Time': 'America/Halifax',
  'Pacific SA Standard Time': 'America/Santiago',
  'Newfoundland Standard Time': 'America/St_Johns',
  'E. South America Standard Time': 'America/Sao_Paulo',
  'Argentina Standard Time': 'America/Buenos_Aires',
  'SA Western Standard Time': 'America/La_Paz',
  'SA Eastern Standard Time': 'America/Cayenne',
  'Azores Standard Time': 'Atlantic/Azores',
  UTC: 'UTC',
  'Coordinated Universal Time': 'UTC',
  'GMT Standard Time': 'Europe/London',
  'Greenwich Standard Time': 'Atlantic/Reykjavik',
  'Morocco Standard Time': 'Africa/Casablanca',
  'W. Europe Standard Time': 'Europe/Berlin',
  'Central Europe Standard Time': 'Europe/Budapest',
  'Romance Standard Time': 'Europe/Paris',
  'Central European Standard Time': 'Europe/Warsaw',
  'W. Central Africa Standard Time': 'Africa/Lagos',
  'GTB Standard Time': 'Europe/Bucharest',
  'E. Europe Standard Time': 'Europe/Chisinau',
  'FLE Standard Time': 'Europe/Kiev',
  'Egypt Standard Time': 'Africa/Cairo',
  'South Africa Standard Time': 'Africa/Johannesburg',
  'Israel Standard Time': 'Asia/Jerusalem',
  'Jordan Standard Time': 'Asia/Amman',
  'Middle East Standard Time': 'Asia/Beirut',
  'Turkey Standard Time': 'Europe/Istanbul',
  'Arab Standard Time': 'Asia/Riyadh',
  'Arabic Standard Time': 'Asia/Baghdad',
  'Russian Standard Time': 'Europe/Moscow',
  'E. Africa Standard Time': 'Africa/Nairobi',
  'Iran Standard Time': 'Asia/Tehran',
  'Arabian Standard Time': 'Asia/Dubai',
  'Azerbaijan Standard Time': 'Asia/Baku',
  'Georgian Standard Time': 'Asia/Tbilisi',
  'Afghanistan Standard Time': 'Asia/Kabul',
  'Pakistan Standard Time': 'Asia/Karachi',
  'West Asia Standard Time': 'Asia/Tashkent',
  'India Standard Time': 'Asia/Kolkata',
  'Sri Lanka Standard Time': 'Asia/Colombo',
  'Nepal Standard Time': 'Asia/Kathmandu',
  'Central Asia Standard Time': 'Asia/Almaty',
  'Bangladesh Standard Time': 'Asia/Dhaka',
  'Myanmar Standard Time': 'Asia/Yangon',
  'SE Asia Standard Time': 'Asia/Bangkok',
  'China Standard Time': 'Asia/Shanghai',
  'Singapore Standard Time': 'Asia/Singapore',
  'Taipei Standard Time': 'Asia/Taipei',
  'W. Australia Standard Time': 'Australia/Perth',
  'Tokyo Standard Time': 'Asia/Tokyo',
  'Korea Standard Time': 'Asia/Seoul',
  'Cen. Australia Standard Time': 'Australia/Adelaide',
  'AUS Central Standard Time': 'Australia/Darwin',
  'E. Australia Standard Time': 'Australia/Brisbane',
  'AUS Eastern Standard Time': 'Australia/Sydney',
  'Tasmania Standard Time': 'Australia/Hobart',
  'West Pacific Standard Time': 'Pacific/Port_Moresby',
  'Central Pacific Standard Time': 'Pacific/Guadalcanal',
  'New Zealand Standard Time': 'Pacific/Auckland',
  'Fiji Standard Time': 'Pacific/Fiji',
  'Samoa Standard Time': 'Pacific/Apia',
};
const known = new Map<string, boolean>(),
  zone = (z: string): boolean => {
    let v = known.get(z);
    if (v === undefined) {
      v = isZone(z);
      if (known.size < 2000) known.set(z, v);
    }
    return v;
  };
export const zoneOf = (name: string, home: string): string => {
  const id = name.replace(/^"|"$/g, '');
  if (!id) return home;
  if (WIN[id]) return WIN[id];
  if (zone(id)) return id;
  const p = id.split('/').filter(Boolean);
  for (const n of [3, 2]) if (p.length > n && zone(p.slice(-n).join('/'))) return p.slice(-n).join('/');
  return home;
};
/* the days a repeating event falls on, from its first day. Yields day numbers in order. */
export function* repeats(rule: string, first: number, last: number): Generator<number> {
  const r: Record<string, string> = {};
  for (const x of rule.split(';')) {
    const i = x.indexOf('=');
    if (i > 0) r[x.slice(0, i).toUpperCase()] = x.slice(i + 1).toUpperCase();
  }
  const list = (k: string) =>
      r[k]
        ? r[k]
            .split(',')
            .map(Number)
            .filter((n) => Number.isInteger(n) && n)
        : null,
    gap = Math.max(1, parseInt(r.INTERVAL || '') || 1),
    mds = list('BYMONTHDAY'),
    months = list('BYMONTH'),
    pos = list('BYSETPOS'),
    days = r.BYDAY
      ? r.BYDAY.split(',')
          .map((x) => x.match(/^([+-]?\d+)?(SU|MO|TU|WE|TH|FR|SA)$/))
          .flatMap((m) => (m ? [{ n: Number(m[1]) || 0, d: WD[m[2]!]! }] : []))
      : null,
    ws = WD[r.WKST || ''] ?? 1;
  const d0 = new Date(first * DAY),
    y0 = d0.getUTCFullYear(),
    m0 = d0.getUTCMonth(),
    dom = d0.getUTCDate(),
    on = (n: number) => !months || months.includes(new Date(n * DAY).getUTCMonth() + 1);
  const month = (y: number, m: number): number[] => {
    const a = Date.UTC(y, m, 1) / DAY,
      len = Date.UTC(y, m + 1, 1) / DAY - a,
      all = Array.from({ length: len }, (_, i) => a + i),
      byM = mds ? (n: number) => mds.includes(n - a + 1) || mds.includes(n - a - len) : null,
      byD = days
        ? (n: number) =>
            days.some(
              (x) =>
                x.d === wd(n) &&
                (!x.n ||
                  (x.n > 0 ? Math.ceil((n - a + 1) / 7) === x.n : -Math.ceil((len - (n - a)) / 7) === x.n)),
            )
        : null;
    return all.filter((n) => (byM || byD ? (!byM || byM(n)) && (!byD || byD(n)) : n - a + 1 === dom));
  };
  const set = (i: number): number[] | null => {
    const k = i * gap;
    switch (r.FREQ) {
      case 'DAILY': {
        const n = first + k,
          x = new Date(n * DAY);
        return on(n) && (!days || days.some((d) => d.d === wd(n))) && (!mds || mds.includes(x.getUTCDate()))
          ? [n]
          : [];
      }
      case 'WEEKLY': {
        const a = first - ((wd(first) - ws + 7) % 7) + k * 7;
        return (days ? [...new Set(days.map((x) => x.d))] : [wd(first)])
          .map((d) => a + ((d - ws + 7) % 7))
          .filter(on)
          .sort((a, b) => a - b);
      }
      case 'MONTHLY': {
        const t = new Date(Date.UTC(y0, m0 + k, 1));
        return months && !months.includes(t.getUTCMonth() + 1)
          ? []
          : month(t.getUTCFullYear(), t.getUTCMonth());
      }
      case 'YEARLY':
        return (months ? months.map((m) => m - 1).sort((a, b) => a - b) : [m0]).flatMap((m) =>
          month(y0 + k, m),
        );
      default:
        return null;
    }
  };
  const count = parseInt(r.COUNT || '') || Infinity;
  let n = 0;
  for (let i = 0; i < 12000; i++) {
    let l = set(i);
    if (!l) {
      yield first;
      return;
    }
    const every = l;
    if (pos && l.length)
      l = pos
        .map((p) => (p > 0 ? every[p - 1] : every[every.length + p]))
        .filter((x) => x !== undefined)
        .sort((a, b) => a - b);
    for (const x of l) {
      if (x < first) continue;
      if (x > last || ++n > count) return;
      yield x;
    }
    if (r.FREQ === 'YEARLY' && i * gap > 200) return;
    if (
      !l.length &&
      (r.FREQ === 'MONTHLY' ? i * gap > 4000 : first + i * gap * (r.FREQ === 'WEEKLY' ? 7 : 1) > last)
    )
      return;
  }
}
const mid = new Map<string, { a: number; plain: boolean }>();
/* most days have 24 hours, so the slow lookup is needed only once for each zone and day */
const at = (tz: string, date: string, min: number): number => {
  const k = tz + date;
  let v = mid.get(k);
  if (!v) {
    const a = moment(tz, date, 0);
    v = { a, plain: moment(tz, addDays(date, 1), 0) - a === DAY };
    if (mid.size > 40000) mid.clear();
    mid.set(k, v);
  }
  return v.plain ? v.a + min * 6e4 : moment(tz, date, min);
};
/* returns {name, busy}. home: the zone for times without one. */
type When = { date: string; min: number; tz: string; day: boolean };
type Event = {
  ex: (When | null)[];
  plus: (When | null)[];
  a?: When | null;
  b?: When | null;
  was?: When | null;
  len?: string;
  rule?: string;
  id?: string;
  off?: boolean;
  free?: boolean;
};
export const read = (
  text: string,
  { home = 'UTC', from = Date.now() - DAY, to = Date.now() + 400 * DAY } = {},
): { name: string; busy: [number, number][] } | null => {
  if (!/BEGIN:VCALENDAR/i.test(text.slice(0, 2000))) return null;
  const L = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n/),
    ev: Event[] = [];
  let e: Event | null = null,
    depth = 0,
    name = '',
    base = home;
  for (const l of L) {
    const m = l.match(/^([A-Za-z-]+)((?:;[^:;=]+=(?:"[^"]*"|[^:;]*))*):(.*)$/);
    if (!m) continue;
    const k = m[1]!.toUpperCase(),
      v = m[3]!.trim();
    if (k === 'BEGIN') {
      if (v.toUpperCase() === 'VEVENT') {
        e = { ex: [], plus: [] };
        depth = 0;
      } else if (e) depth++;
      continue;
    }
    if (k === 'END') {
      if (v.toUpperCase() === 'VEVENT' && e) {
        ev.push(e);
        e = null;
      } else if (e) depth--;
      continue;
    }
    if (!e) {
      if (k === 'X-WR-CALNAME')
        name = v
          .replace(/\\([,;\\])/g, '$1')
          .replace(/[\p{Cc}\p{Cf}]/gu, '')
          .slice(0, 40);
      else if (k === 'X-WR-TIMEZONE') base = zoneOf(v, home);
      continue;
    }
    if (depth) continue;
    const tz = (m[2]!.match(/;TZID=("[^"]*"|[^;:]*)/i) || [])[1],
      when = (s: string): When | null => {
        const x = s.match(/^(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)\d{0,2}(Z)?)?/);
        if (!x) return null;
        const date = `${x[1]}-${x[2]}-${x[3]}`;
        return isNaN(num(date))
          ? null
          : { date, min: x[4] ? +x[4] * 60 + +x[5]! : 0, tz: x[6] ? 'UTC' : tz || '', day: !x[4] };
      };
    if (k === 'DTSTART') e.a = when(v);
    else if (k === 'DTEND') e.b = when(v);
    else if (k === 'DURATION') e.len = v;
    else if (k === 'RRULE') e.rule = v;
    else if (k === 'EXDATE') e.ex.push(...v.split(',').map(when));
    else if (k === 'RDATE') e.plus.push(...v.split(',').map(when));
    else if (k === 'RECURRENCE-ID') e.was = when(v);
    else if (k === 'UID') e.id = v;
    else if (k === 'STATUS') e.off = v.toUpperCase() === 'CANCELLED';
    else if (k === 'TRANSP') e.free = v.toUpperCase() === 'TRANSPARENT';
    else if (k === 'X-MICROSOFT-CDO-BUSYSTATUS' && v.toUpperCase() === 'FREE') e.free = true;
  }
  const go = (w: When) => at(zoneOf(w.tz, base), w.date, w.min),
    moved = new Map<string, Set<number>>(),
    out: [number, number][] = [];
  for (const x of ev)
    if (x.was && x.id) {
      if (!moved.has(x.id)) moved.set(x.id, new Set());
      moved.get(x.id)!.add(go(x.was));
    }
  for (const x of ev) {
    if (!x.a || x.off || x.free || /@canopy-calendar$/.test(x.id || '')) continue;
    const a = x.a,
      tz = zoneOf(a.tz, base);
    let ms = 0,
      days = 0;
    if (x.b) {
      if (a.day) days = Math.max(1, num(x.b.date) - num(a.date));
      else ms = go(x.b) - go(a);
    } else if (x.len) {
      const d = x.len.match(/^\+?P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
      if (d) {
        ms =
          ((Number(d[1]) || 0) * 7 + (Number(d[2]) || 0)) * DAY +
          (Number(d[3]) || 0) * 36e5 +
          (Number(d[4]) || 0) * 6e4 +
          (Number(d[5]) || 0) * 1e3;
        if (a.day) days = Math.max(1, Math.round(ms / DAY));
      }
    } else if (a.day) days = 1;
    if (!days && !(ms > 0)) continue;
    const put = (date: string, min = a.min, z = tz) => {
      const s = at(z, date, min),
        t = days ? at(z, addDays(date, days), 0) : s + ms;
      if (t > from && s < to && out.length < 20000) out.push([s, t]);
    };
    if (!x.rule && !x.plus.length) {
      put(a.date);
      continue;
    }
    const skip = new Set<string | number>(x.ex.flatMap((w) => (w ? [w.day && !a.day ? w.date : go(w)] : [])));
    if (!x.was) for (const t of moved.get(x.id || '') || []) skip.add(t);
    const u = x.rule?.match(/UNTIL=(\d{4})(\d\d)(\d\d)(?:T(\d\d)(\d\d)(\d\d)?(Z)?)?/i),
      until = u
        ? u[4]
          ? u[7]
            ? Date.UTC(+u[1]!, Number(u[2]) - 1, +u[3]!, +u[4], +u[5]!, Number(u[6]) || 0)
            : at(tz, `${u[1]}-${u[2]}-${u[3]}`, +u[4] * 60 + +u[5]!)
          : at(tz, `${u[1]}-${u[2]}-${u[3]}`, 1439)
        : Infinity,
      first = num(a.date),
      end = Math.min(to, until) / DAY + 2,
      low = Math.floor((from - Math.max(ms, days * DAY)) / DAY) - 2;
    if (x.rule)
      for (const n of repeats(x.rule, first, end)) {
        if (n < low) continue;
        const d = str(n),
          t = at(tz, d, a.min);
        if (t > until) break;
        if (!skip.has(t) && !skip.has(d)) put(d);
      }
    else put(a.date);
    for (const w of x.plus) if (w) put(w.date, w.min, zoneOf(w.tz, base));
  }
  out.sort((a, b) => a[0] - b[0]);
  const busy: [number, number][] = [];
  for (const [a, b] of out) {
    const l = busy.at(-1);
    if (l && a <= l[1]) l[1] = Math.max(l[1], b);
    else busy.push([a, b]);
  }
  return { name, busy };
};
/* the address people copy, made ready. Returns {url} or {error} with a sentence. */
export const address = (
  v: string,
): { url: string; brand: string; error?: undefined } | { error: string; url?: undefined } => {
  const t = v.trim().replace(/^webcals?:\/\//i, 'https://');
  let u: URL;
  try {
    u = new URL(t);
  } catch {
    return { error: 'Paste the whole address. It starts with https or webcal.' };
  }
  if (/(^|\.)calendar\.google\.com$/.test(u.hostname) && !/\.ics$/i.test(u.pathname))
    return {
      error:
        'That is the sharing link. In Google Calendar, copy the one called “Secret address in iCal format”.',
    };
  if (/(^|\.)outlook\.(live|office|office365)\.com$/.test(u.hostname) && /\.html$/i.test(u.pathname))
    return { error: 'That is the web link. In Outlook, copy the one called ICS.' };
  const b = /(^|\.)google\.com$/.test(u.hostname)
    ? 'Google'
    : /(^|\.)(outlook|office|office365|live)\.(com|office365\.com)$|outlook\./.test(u.hostname)
      ? 'Outlook'
      : /(^|\.)icloud\.com$/.test(u.hostname)
        ? 'Apple'
        : u.hostname.replace(/^www\./, '');
  return { url: u.href, brand: b.slice(0, 40) };
};
