/* Harmful links: a public list of addresses that trick people, kept on this computer and refreshed once a day.
   Links are compared here. No link, page or person is ever sent to anybody.
   List: Phishing.Database (MIT licence), https://github.com/Phishing-Database/Phishing.Database */
import fs from 'node:fs';
import path from 'node:path';
const FROM = 'https://phish.co.za/latest/phishing-domains-ACTIVE.txt';
const DAY = 864e5;
/* one bad page on a big shared site must not block everybody else on it. A name below it, like bad.github.io, still counts. */
const SHARED = new Set(
  'google.com sites.google.com docs.google.com drive.google.com forms.gle github.com github.io gitlab.io gitbook.io pages.dev workers.dev vercel.app netlify.app web.app firebaseapp.com herokuapp.com onrender.com replit.app glitch.me r2.dev wixsite.com wix.com weebly.com weeblysite.com wordpress.com blogspot.com webflow.io framer.app framer.website carrd.co squarespace.com myshopify.com shopify.com notion.site notion.so linktr.ee beacons.ai bio.link lnk.bio start.page medium.com substack.com tumblr.com amazonaws.com cloudfront.net azurewebsites.net windows.net ipfs.io dweb.link bit.ly tinyurl.com t.co t.me telegram.me wa.me whatsapp.com facebook.com instagram.com tiktok.com youtube.com x.com twitter.com linkedin.com pinterest.com reddit.com discord.com discord.gg spotify.com soundcloud.com etsy.com paypal.com paypal.me apple.com icloud.com microsoft.com live.com office.com sharepoint.com dropbox.com canva.com canva.site typeform.com jotform.com calendly.com cal.com eventbrite.com amazon.com ebay.com airbnb.com booking.com'.split(
    ' ',
  ),
);
/* 53 bits per name: small enough to keep 400,000 names in about 3 MB, and a mix-up is next to impossible */
const num = (s: string): number => {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) {
    const c = s.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return 4294967296 * (2097151 & b) + (a >>> 0);
};
const names = (t: string): Float64Array<ArrayBuffer> => {
  const l: number[] = [];
  for (const x of t.split('\n')) {
    const n = x
      .trim()
      .toLowerCase()
      .replace(/^www\./, '');
    if (n && n[0] !== '#' && /^[a-z0-9_.-]+\.[a-z0-9-]{2,}$/.test(n)) {
      l.push(num(n));
    }
  }
  return Float64Array.from(l).sort();
};
export const guard = (
  dir: string,
  env: Record<string, string | undefined>,
  log: (...a: unknown[]) => void,
) => {
  const file = path.join(dir, 'harmful.txt');
  const info = path.join(dir, 'harmful.json');
  const own = env.CANOPY_LINKLIST;
  let l = new Float64Array(0);
  let at = 0;
  const has = (n: string) => {
    const k = num(n);
    let a = 0;
    let b = l.length - 1;
    while (a <= b) {
      const m = (a + b) >> 1;
      if (l[m] === k) {
        return true;
      }
      if (l[m]! < k) {
        a = m + 1;
      } else {
        b = m - 1;
      }
    }
    return false;
  };
  const bad = (u: unknown): boolean => {
    if (!l.length || typeof u !== 'string') {
      return false;
    }
    let h: string;
    try {
      h = new URL(/^https?:\/\//i.test(u) ? u : 'https://' + u).hostname
        .toLowerCase()
        .replace(/\.$/, '')
        .replace(/^www\./, '');
    } catch {
      return false;
    }
    for (let p = h.split('.'); p.length > 1; p = p.slice(1)) {
      const n = p.join('.');
      if (!SHARED.has(n) && has(n)) {
        return true;
      }
    }
    return false;
  };
  const open = (f: string) => {
    try {
      l = names(fs.readFileSync(f, 'utf8'));
      return true;
    } catch {
      return false;
    }
  };
  let going: Promise<void> | null = null;
  const pull = () =>
    (going ||= (async () => {
      let was: { etag?: string } = {};
      try {
        was = JSON.parse(fs.readFileSync(info, 'utf8'));
      } catch {}
      try {
        const r = await fetch(FROM, {
          headers: {
            'user-agent': 'link-safety-check/1.0',
            accept: 'text/plain',
            ...(was.etag && l.length ? { 'if-none-match': was.etag } : {}),
          },
          signal: AbortSignal.timeout(9e4),
          redirect: 'error',
        });
        if (r.status !== 304) {
          if (!r.ok) {
            throw Error('answer ' + r.status);
          }
          const parts: Uint8Array[] = [];
          let n = 0;
          for await (const b of r.body!) {
            n += b.length;
            if (n > 4e7) {
              throw Error('too large');
            }
            parts.push(b);
          }
          const t = Buffer.concat(parts).toString('utf8');
          const x = names(t);
          /* a broken or half list never replaces a good one */
          if (x.length < 2e4 || x.length < l.length / 2) {
            throw Error('only ' + x.length + ' names');
          }
          fs.writeFileSync(file + '.new', t);
          fs.renameSync(file + '.new', file);
          l = x;
        }
        at = Date.now();
        fs.writeFileSync(info, JSON.stringify({ etag: r.headers.get('etag') || was.etag || '', at }));
      } catch (e) {
        log('the list of harmful links was not refreshed:', (e as Error).message);
      } finally {
        going = null;
      }
    })());
  if (own) {
    open(own);
  } else if (env.CANOPY_LINKCHECK !== '0') {
    open(file);
    try {
      at = JSON.parse(fs.readFileSync(info, 'utf8')).at || 0;
    } catch {}
    const due = () => {
      if (!l.length || Date.now() - at > DAY) {
        pull();
      }
    };
    setTimeout(due, 1500).unref();
    setInterval(due, 36e5).unref();
  }
  return {
    bad,
    pull,
    get size() {
      return l.length;
    },
  };
};
