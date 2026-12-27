/* Small helpers for a published page. */
export const $$ = (s: string) => [...document.querySelectorAll<HTMLElement>(s)];
/** What was pressed. */
export const hit = (e: Event) => e.target as HTMLElement;

let timer: ReturnType<typeof setTimeout> | undefined;
/** A short line at the bottom of the page. */
export const say = (t: string) => {
  let e = document.getElementById('said');
  if (!e) {
    e = document.createElement('div');
    e.id = 'said';
    e.setAttribute('role', 'status');
    document.body.append(e);
  }
  const line = e;
  line.textContent = t;
  clearTimeout(timer);
  timer = setTimeout(() => (line.textContent = ''), 2600);
};

/** What the server said when it refused: `at` is the field it is about. */
export type Refused = Error & { at?: string; code?: number };

export const post = async <T>(u: string, b: object): Promise<T> => {
  let r: Response;
  let o: { error?: string; at?: string } = {};
  try {
    r = await fetch(u, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(b),
    });
  } catch {
    throw Error('Canopy cannot be reached. Check your connection.');
  }
  try {
    o = await r.json();
  } catch {}
  if (!r.ok) {
    throw Object.assign(Error(o.error || 'Something went wrong. Try again.'), { at: o.at, code: r.status });
  }
  return o as T;
};
