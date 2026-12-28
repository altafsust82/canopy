/* Is Canopy working? Only what this program really knows about itself: it marks every minute that it was up. */
import fs from 'node:fs';
import path from 'node:path';
import { VERSIONS } from './agent.ts';
import { cal, s } from './kept.ts';
import { store } from './settings.ts';

const day = (t: number) => new Date(t).toISOString().slice(0, 10);
const begun = Date.now();
export const health = () => {
  const now = Date.now();
  const rows = new Map(
    s
      .all<{ day: string; n: number }>('SELECT day,n FROM beats WHERE day>?', day(now - 30 * 864e5))
      .map((x) => [x.day, x.n]),
  );
  const first = s.get<{ day: string }>('SELECT min(day) day FROM beats')?.day || day(now);
  const days = Array.from({ length: 30 }, (_, i) => day(now - (29 - i) * 864e5))
    /* the first day began at an hour nobody wrote down, so it says nothing */
    .filter((d) => d > first)
    .map((d) => {
      const all = d === day(now) ? Math.max(1, Math.floor((now % 864e5) / 6e4)) : 1440;
      return { day: d, up: Math.min(100, Math.round(((rows.get(d) || 0) / all) * 1000) / 10) };
    });
  let copy = '';
  try {
    copy =
      fs
        .readdirSync(path.join(store, 'backups'))
        .filter((f) => /^canopy-.*\.(db|locked)$/.test(f))
        .sort()
        .at(-1)
        ?.slice(7, 17) || '';
  } catch {}
  return {
    working: true,
    since: new Date(begun).toISOString(),
    parts: {
      pages: true,
      saving: s.get<{ n: number }>('SELECT count(*) n FROM beats WHERE day=?', day(now))!.n > 0,
      booking: !!cal,
      assistants: true,
    },
    last_safety_copy: copy || null,
    assistant_versions: VERSIONS,
    days,
  };
};
export const statusPage = (h: ReturnType<typeof health>): string => {
  const row = (t: string, ok: boolean, no = 'Not working') =>
    `<li><b>${t}</b><span class="${ok ? 'ok' : 'no'}">${ok ? 'Working' : no}</span></li>`;
  const mean = h.days.reduce((a, x) => a + x.up, 0) / (h.days.length || 1);
  const bars = h.days.length
    ? `<h2>The last ${h.days.length === 1 ? 'day' : h.days.length + ' days'}</h2><div class="stb" role="img" aria-label="Canopy answered ${mean.toFixed(1)} percent of the time">${h.days.map((x) => `<i style="--h:${Math.max(4, x.up)}%" class="${x.up > 98 ? '' : 'lo'}" title="${x.day}: ${x.up}%"></i>`).join('')}</div><p>Up ${mean.toFixed(1)}% of the time. Canopy marks each minute it is on.</p><details><summary>Show as a table</summary><table><tr><th>Day</th><th>Up</th></tr>${h.days
        .map((x) => `<tr><td>${x.day}</td><td>${x.up}%</td></tr>`)
        .reverse()
        .join('')}</table></details>`
    : '<h2>Day by day</h2><p>Counting began today. The first full day shows here tomorrow.</p>';
  return `<div class="doc sts1"><h1>Canopy is working</h1><ul class="stl">${row('Pages', h.parts.pages)}${row('Saving', h.parts.saving)}${row('Booking', h.parts.booking, 'Not switched on here')}${row('Tools for assistants', h.parts.assistants)}</ul>${bars}<h2>Details</h2><p>Last safety copy: ${h.last_safety_copy || 'none yet'}.<br>Assistant protocol (MCP) versions: ${h.assistant_versions.join(', ')}.<br>The same as data: <a href="/status.json">status.json</a>.</p></div>`;
};
