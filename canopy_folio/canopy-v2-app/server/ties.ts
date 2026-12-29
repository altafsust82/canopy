/* Accounts somebody connected. The network itself says that an account is theirs, so the page can say so too. What it lets
   us read then keeps itself up to date: newest posts, how many follow, the song that plays, or a business on Google.
   Each network is off until its keys are in storage/settings.env. What they give us to ask with is locked with canopy.key. */
import { id } from './auth.ts';
import { fromExport, type Shop } from '../src/google.ts';
import { Oops } from './import.ts';
import { lock, unlock } from './locker.ts';
import type { Store } from './store.ts';
import { host, type Raw } from './where.ts';

type Env = Record<string, string | undefined>;
type Keys = { a: string; r?: string; end: number };
type Told = {
  sub: string;
  name: string;
  /** Every address this account has, the usual one first. */
  at: string[];
  n?: number;
  /** Usual views, and how many of the followers react, over the newest posts. */
  views?: number;
  rate?: number;
  posts?: Raw[];
};
type Service = {
  name: string;
  begin: (state: string) => string;
  /** What comes back for the code. ORCID says who it is at once, and nothing has to be kept. */
  trade: (code: string) => Promise<{ keys?: Keys; told?: Told }>;
  renew?: (k: Keys) => Promise<Keys>;
  tell?: (k: Keys) => Promise<Told>;
};
type Row = {
  user: string;
  k: string;
  sub: string;
  name: string;
  at: string;
  keys: string;
  data: string;
  show: number;
  seen: number;
  tried: number;
  fails: number;
};
type Data = Pick<Told, 'n' | 'views' | 'rate'>;
export type Tie = {
  k: string;
  /** The network, the name there, and the address. */
  net: string;
  who: string;
  u: string;
  show: boolean;
  day: number;
} & Data;

const HOUR = 36e5;
/** They took our access away, or it ran out. Only they can give it back. */
class Gone extends Oops {}
const str = (v: unknown, n = 200): string => (typeof v === 'string' ? v.slice(0, n) : '');
const num = (v: unknown): number | undefined => {
  const n = Number(v);
  return v !== null && v !== '' && Number.isFinite(n) && n >= 0 && n < 1e11 ? Math.round(n) : undefined;
};
const web = (v: unknown): string => (/^https?:\/\//i.test(str(v, 1500)) ? str(v, 1500) : '');
const line = (v: unknown, other: string): string =>
  str(v, 1000).replace(/\s+/g, ' ').trim().slice(0, 140).toWellFormed() || other;
const mean = (l: (number | undefined)[]): number | undefined => {
  const x = l.filter((y): y is number => y !== undefined);
  return x.length ? Math.round(x.reduce((a, b) => a + b, 0) / x.length) : undefined;
};
/** Likes and comments for every hundred followers, with one digit. */
const reacts = (each: (number | undefined)[], of?: number): number | undefined => {
  const m = mean(each);
  return m !== undefined && of && of >= 20 ? Math.round((m / of) * 1000) / 10 : undefined;
};
const call = async (u: string, o: RequestInit = {}): Promise<any> => {
  let r: Response;
  try {
    r = await fetch(u, { ...o, redirect: 'error', signal: AbortSignal.timeout(9000) });
  } catch {
    throw new Oops('It did not answer. Try again later.');
  }
  const j: any = r.status === 204 ? {} : await r.json().catch(() => ({}));
  if (r.status === 401 || j?.error === 'invalid_grant' || j?.error?.code === 190) {
    throw new Gone('Your access ended there. Connect it again.');
  }
  if (!r.ok || (j?.error?.code && j.error.code !== 'ok')) {
    throw new Oops('It said no. Try again later.');
  }
  return j;
};
const form = (o: Record<string, string>, h: Record<string, string> = {}): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/x-www-form-urlencoded', accept: 'application/json', ...h },
  body: new URLSearchParams(o),
});
const as = (k: Keys): RequestInit => ({
  headers: { authorization: 'Bearer ' + k.a, accept: 'application/json' },
});
const kept = (j: any, was?: Keys): Keys => {
  if (!str(j?.access_token, 4000)) throw new Gone('It gave us no access. Try again.');
  return {
    a: str(j.access_token, 4000),
    r: str(j.refresh_token, 4000) || was?.r,
    end: Date.now() + (num(j.expires_in) || 3600) * 1000,
  };
};
/** Two addresses of the same account: capitals, www and a stroke at the end do not matter. */
const bare = (u: string): string => {
  try {
    const x = new URL(/^https?:/i.test(u) ? u : 'https://' + u);
    return (x.hostname.replace(/^(www|m)\./, '') + x.pathname.replace(/\/+$/, '')).toLowerCase();
  } catch {
    return '';
  }
};

export const NAMES: Record<string, string> = {
  instagram: 'Instagram',
  tiktok: 'TikTok',
  youtube: 'YouTube',
  spotify: 'Spotify',
  orcid: 'ORCID',
  business: 'Google Business',
};

const services = (env: Env, base: string): Record<string, Service> => {
  const back = (k: string) => `${base}/auth/${k}/callback`;
  const on: Record<string, Service> = {};
  const has = (K: string): [string, string] | null => {
    const [a, b] = [env[K + '_CLIENT_ID'], env[K + '_CLIENT_SECRET']];
    return a && b ? [a, b] : null;
  };
  const ig = has('INSTAGRAM');
  if (ig) {
    const [cid, secret] = ig;
    const api = () => host('graph.instagram.com');
    on.instagram = {
      name: NAMES.instagram!,
      begin: (state) =>
        `${host('www.instagram.com')}/oauth/authorize?` +
        new URLSearchParams({
          client_id: cid,
          redirect_uri: back('instagram'),
          response_type: 'code',
          scope: 'instagram_business_basic',
          state,
        }),
      async trade(code) {
        const j = await call(
          `${host('api.instagram.com')}/oauth/access_token`,
          form({
            client_id: cid,
            client_secret: secret,
            grant_type: 'authorization_code',
            redirect_uri: back('instagram'),
            code,
          }),
        );
        /* this one lasts an hour. It is changed at once for one that lasts 60 days. */
        const short = kept(j?.data?.[0] ?? j);
        return {
          keys: kept(
            await call(
              `${api()}/access_token?` +
                new URLSearchParams({
                  grant_type: 'ig_exchange_token',
                  client_secret: secret,
                  access_token: short.a,
                }),
            ),
          ),
        };
      },
      renew: async (k) =>
        k.end - Date.now() > 30 * 24 * HOUR
          ? k
          : kept(
              await call(
                `${api()}/refresh_access_token?` +
                  new URLSearchParams({ grant_type: 'ig_refresh_token', access_token: k.a }),
              ),
            ),
      async tell(k) {
        const t = '&access_token=' + encodeURIComponent(k.a);
        const [me, l] = await Promise.all([
          call(`${api()}/v27.0/me?fields=user_id,username,followers_count${t}`),
          call(
            `${api()}/v27.0/me/media?limit=12&fields=id,caption,media_type,media_url,thumbnail_url,permalink,timestamp,like_count,comments_count${t}`,
          ),
        ]);
        const posts: any[] = (Array.isArray(l?.data) ? l.data : []).slice(0, 12);
        const n = num(me.followers_count);
        return {
          sub: str(me.user_id || me.id, 80) || String(me.user_id || ''),
          name: '@' + str(me.username, 60),
          at: ['https://www.instagram.com/' + str(me.username, 60)],
          n,
          rate: reacts(
            posts.map((x) =>
              x.like_count === undefined
                ? undefined
                : (num(x.like_count) || 0) + (num(x.comments_count) || 0),
            ),
            n,
          ),
          posts: posts
            .filter((x) => web(x.permalink))
            .slice(0, 6)
            .map((x) => ({
              t: line(
                x.caption,
                { VIDEO: 'New video', CAROUSEL_ALBUM: 'New pictures' }[String(x.media_type)] || 'New picture',
              ),
              u: web(x.permalink),
              at: Date.parse(x.timestamp) || 0,
              pic: web(x.media_type === 'VIDEO' ? x.thumbnail_url : x.media_url),
            })),
        };
      },
    };
  }
  const tt = has('TIKTOK');
  if (tt) {
    const [cid, secret] = tt;
    const token = () => host('open.tiktokapis.com') + '/v2/oauth/token/';
    on.tiktok = {
      name: NAMES.tiktok!,
      begin: (state) =>
        `${host('www.tiktok.com')}/v2/auth/authorize/?` +
        new URLSearchParams({
          client_key: cid,
          scope: 'user.info.basic,user.info.profile,user.info.stats,video.list',
          response_type: 'code',
          redirect_uri: back('tiktok'),
          state,
        }),
      trade: async (code) => ({
        keys: kept(
          await call(
            token(),
            form({
              client_key: cid,
              client_secret: secret,
              code,
              grant_type: 'authorization_code',
              redirect_uri: back('tiktok'),
            }),
          ),
        ),
      }),
      renew: async (k) =>
        kept(
          await call(
            token(),
            form({
              client_key: cid,
              client_secret: secret,
              grant_type: 'refresh_token',
              refresh_token: k.r || '',
            }),
          ),
          k,
        ),
      async tell(k) {
        const api = host('open.tiktokapis.com') + '/v2';
        const [me, l] = await Promise.all([
          call(`${api}/user/info/?fields=open_id,username,display_name,follower_count`, as(k)),
          call(
            `${api}/video/list/?fields=id,title,video_description,cover_image_url,share_url,create_time,like_count,comment_count,view_count`,
            {
              method: 'POST',
              headers: { authorization: 'Bearer ' + k.a, 'content-type': 'application/json' },
              body: JSON.stringify({ max_count: 12 }),
            },
          ),
        ]);
        const u = me?.data?.user || {};
        const posts: any[] = (Array.isArray(l?.data?.videos) ? l.data.videos : []).slice(0, 12);
        const n = num(u.follower_count);
        return {
          sub: str(u.open_id, 120),
          name: '@' + str(u.username, 60),
          at: ['https://www.tiktok.com/@' + str(u.username, 60)],
          n,
          views: mean(posts.map((x) => num(x.view_count))),
          rate: reacts(
            posts.map((x) => (num(x.like_count) || 0) + (num(x.comment_count) || 0)),
            n,
          ),
          posts: posts
            .filter((x) => web(x.share_url))
            .slice(0, 6)
            .map((x) => ({
              t: line(x.title || x.video_description, 'New video'),
              u: web(x.share_url),
              at: (num(x.create_time) || 0) * 1000,
              pic: web(x.cover_image_url),
            })),
        };
      },
    };
  }
  const sp = has('SPOTIFY');
  if (sp) {
    const basic = { authorization: 'Basic ' + Buffer.from(sp.join(':')).toString('base64') };
    const token = () => host('accounts.spotify.com') + '/api/token';
    on.spotify = {
      name: NAMES.spotify!,
      begin: (state) =>
        `${host('accounts.spotify.com')}/authorize?` +
        new URLSearchParams({
          client_id: sp[0],
          response_type: 'code',
          redirect_uri: back('spotify'),
          scope: 'user-read-currently-playing',
          state,
        }),
      trade: async (code) => ({
        keys: kept(
          await call(
            token(),
            form({ grant_type: 'authorization_code', code, redirect_uri: back('spotify') }, basic),
          ),
        ),
      }),
      renew: async (k) =>
        kept(await call(token(), form({ grant_type: 'refresh_token', refresh_token: k.r || '' }, basic)), k),
      async tell(k) {
        const me = await call(host('api.spotify.com') + '/v1/me', as(k));
        return {
          sub: str(me.id, 120),
          name: str(me.display_name, 60) || str(me.id, 60),
          at: [
            web(me.external_urls?.spotify) ||
              'https://open.spotify.com/user/' + encodeURIComponent(str(me.id, 120)),
          ],
        };
      },
    };
  }
  const or = has('ORCID');
  if (or) {
    const at = env.ORCID_SANDBOX === '1' ? 'sandbox.orcid.org' : 'orcid.org';
    on.orcid = {
      name: NAMES.orcid!,
      begin: (state) =>
        `${host(at)}/oauth/authorize?` +
        new URLSearchParams({
          client_id: or[0],
          response_type: 'code',
          scope: '/authenticate',
          redirect_uri: back('orcid'),
          state,
        }),
      async trade(code) {
        const j = await call(
          `${host(at)}/oauth/token`,
          form({
            client_id: or[0],
            client_secret: or[1],
            grant_type: 'authorization_code',
            code,
            redirect_uri: back('orcid'),
          }),
        );
        const n = str(j.orcid, 19);
        if (!/^(\d{4}-){3}\d{3}[\dX]$/.test(n)) throw new Oops('ORCID did not say who you are.');
        return { told: { sub: n, name: str(j.name, 60) || n, at: ['https://orcid.org/' + n] } };
      },
    };
  }
  const go = has('GOOGLE');
  const google = (k: string, scope: string, tell: Service['tell']): Service => ({
    name: NAMES[k]!,
    begin: (state) =>
      `${host('accounts.google.com')}/o/oauth2/v2/auth?` +
      new URLSearchParams({
        client_id: go![0],
        redirect_uri: back(k),
        response_type: 'code',
        scope: 'https://www.googleapis.com/auth/' + scope,
        access_type: 'offline',
        prompt: 'consent',
        state,
      }),
    trade: async (code) => ({
      keys: kept(
        await call(
          host('oauth2.googleapis.com') + '/token',
          form({
            client_id: go![0],
            client_secret: go![1],
            code,
            grant_type: 'authorization_code',
            redirect_uri: back(k),
          }),
        ),
      ),
    }),
    renew: async (x) =>
      kept(
        await call(
          host('oauth2.googleapis.com') + '/token',
          form({
            client_id: go![0],
            client_secret: go![1],
            grant_type: 'refresh_token',
            refresh_token: x.r || '',
          }),
        ),
        x,
      ),
    tell,
  });
  if (go && env.GOOGLE_YOUTUBE === '1') {
    on.youtube = google('youtube', 'youtube.readonly', async (k) => {
      const api = host('youtube.googleapis.com') + '/youtube/v3';
      const c = (await call(`${api}/channels?part=snippet,statistics,contentDetails&mine=true`, as(k)))
        ?.items?.[0];
      if (!c?.id) throw new Oops('There is no YouTube channel with this account.');
      const list = str(c.contentDetails?.relatedPlaylists?.uploads, 60);
      const l = list
        ? await call(
            `${api}/playlistItems?part=snippet&maxResults=12&playlistId=${encodeURIComponent(list)}`,
            as(k),
          )
        : {};
      const v: any[] = (Array.isArray(l?.items) ? l.items : []).filter((x: any) =>
        /^[\w-]{6,20}$/.test(x?.snippet?.resourceId?.videoId || ''),
      );
      const ids = v.map((x) => x.snippet.resourceId.videoId);
      const st: any[] = ids.length
        ? (await call(`${api}/videos?part=statistics&id=${ids.join(',')}`, as(k)))?.items || []
        : [];
      const own = str(c.snippet?.customUrl, 60);
      const views = mean(st.map((x) => num(x.statistics?.viewCount)));
      return {
        sub: str(c.id, 40),
        name: str(c.snippet?.title, 60) || own,
        at: [
          ...(own ? ['https://www.youtube.com/' + (own[0] === '@' ? own : 'c/' + own)] : []),
          'https://www.youtube.com/channel/' + str(c.id, 40),
        ],
        n: c.statistics?.hiddenSubscriberCount ? undefined : num(c.statistics?.subscriberCount),
        views,
        rate: reacts(
          st.map((x) => (num(x.statistics?.likeCount) || 0) + (num(x.statistics?.commentCount) || 0)),
          views,
        ),
        posts: v.slice(0, 6).map((x) => ({
          t: line(x.snippet.title, 'New video'),
          u: 'https://www.youtube.com/watch?v=' + x.snippet.resourceId.videoId,
          at: Date.parse(x.snippet.publishedAt) || 0,
          pic: web(x.snippet.thumbnails?.high?.url || x.snippet.thumbnails?.medium?.url),
        })),
      };
    });
  }
  if (go && env.GOOGLE_BUSINESS === '1') {
    on.business = google('business', 'business.manage', async (k) => {
      const a = (await call(host('mybusinessaccountmanagement.googleapis.com') + '/v1/accounts', as(k)))
        ?.accounts?.[0];
      if (!a?.name) throw new Oops('There is no business with this account.');
      return { sub: str(a.name, 80), name: str(a.accountName, 60) || 'Your business', at: [] };
    });
  }
  return on;
};

export const tied = (s: Store, env: Env, base: string, log: (...a: unknown[]) => void) => {
  const on = services(env, base);
  const wait = new Map<string, { k: string; user: string; end: number }>();
  const busy = new Map<string, Promise<unknown>>();
  const row = (user: string, k: string) => s.get<Row>('SELECT * FROM ties WHERE user=? AND k=?', user, k);
  /** What we may ask with, made new when it is about to run out. */
  const keysOf = async (r: Row): Promise<Keys> => {
    let k: Keys = JSON.parse(unlock(r.keys));
    const v = on[r.k];
    if (v?.renew && (r.k === 'instagram' || k.end - Date.now() < 12e4)) {
      const x = await v.renew(k);
      if (x !== k) {
        s.run('UPDATE ties SET keys=? WHERE user=? AND k=?', lock(JSON.stringify((k = x))), r.user, r.k);
      }
    }
    return k;
  };
  /* one question at a time for each account: a key that changes with every use must not be used twice */
  const alone = <T>(r: Row, f: (k: Keys) => Promise<T>): Promise<T> => {
    const at = r.user + r.k;
    const next = (busy.get(at) || Promise.resolve())
      .catch(() => {})
      .then(async () => {
        const now = row(r.user, r.k);
        if (!now) throw new Gone('It is not connected any more.');
        return f(await keysOf(now));
      });
    busy.set(at, next);
    void next.catch(() => {}).finally(() => busy.get(at) === next && busy.delete(at));
    return next;
  };
  const note = (r: Row, t: Told) =>
    s.run(
      'UPDATE ties SET name=?,at=?,data=?,seen=?,tried=?,fails=0 WHERE user=? AND k=?',
      ...[
        t.name,
        JSON.stringify(t.at),
        JSON.stringify({ n: t.n, views: t.views, rate: t.rate } satisfies Data),
      ],
      ...[Date.now(), Date.now(), r.user, r.k],
    );
  const tell = async (r: Row): Promise<Told | null> => {
    const v = on[r.k];
    if (!v?.tell || !r.keys) return null;
    s.run('UPDATE ties SET tried=? WHERE user=? AND k=?', Date.now(), r.user, r.k);
    try {
      const t = await alone(r, v.tell);
      note(r, t);
      return t;
    } catch (e) {
      s.run(
        'UPDATE ties SET fails=? WHERE user=? AND k=?',
        e instanceof Gone ? 99 : Math.min(r.fails + 1, 20),
        r.user,
        r.k,
      );
      throw e;
    }
  };
  const due = (r: Row) =>
    !!on[r.k]?.tell && !!r.keys && r.fails < 99 && Date.now() - r.tried > 6 * HOUR * Math.min(8, 1 + r.fails);
  const shown = (r: Row): Tie => {
    if (due(r) && busy.size < 4) {
      tell(r).catch((e: Error) => log('connected account:', r.k, e.message));
    }
    const d: Data = JSON.parse(r.data);
    return {
      ...{ k: r.k, net: NAMES[r.k] || r.k, who: r.name, u: (JSON.parse(r.at) as string[])[0] || '' },
      ...{ show: !!r.show, day: r.seen },
      ...d,
    };
  };
  const all = (user: string) => s.all<Row>('SELECT * FROM ties WHERE user=? ORDER BY k', user);
  const same = (r: Row, u: string) => (JSON.parse(r.at) as string[]).some((x) => bare(x) === bare(u));
  let song = new Map<string, { at: number; v: { t: string; by: string; u: string } | null }>();
  return {
    list: Object.entries(on).map(([k, v]) => ({ id: k, name: v.name })),
    has: (k: string) => Object.hasOwn(on, k),
    begin(k: string, user: string) {
      const t = Date.now();
      for (const [x, v] of wait) if (v.end < t) wait.delete(x);
      if (wait.size > 5000) throw Error('too many at once');
      const state = id(24);
      wait.set(state, { k, user, end: t + 6e5 });
      return { state, url: on[k]!.begin(state) };
    },
    /** 'ok', or 'used' when this account belongs to somebody else here. */
    async finish(k: string, state: string, code: string, user: string): Promise<'ok' | 'used'> {
      const w = wait.get(state);
      wait.delete(state);
      if (!w || w.k !== k || w.user !== user || w.end < Date.now()) throw Error('this is too old');
      const v = on[k]!;
      const got = await v.trade(code);
      const t = got.told || (await v.tell!(got.keys!));
      if (!t.sub || t.name === '@') throw Error('it did not say whose account it is');
      if (s.get('SELECT 1 FROM ties WHERE k=? AND sub=? AND user<>?', k, t.sub, user)) return 'used';
      const was = row(user, k);
      s.run(
        'INSERT OR REPLACE INTO ties(user,k,sub,name,at,keys,data,show,seen,tried,fails) VALUES(?,?,?,?,?,?,?,?,?,?,0)',
        ...[user, k, t.sub, t.name, JSON.stringify(t.at)],
        ...[got.keys ? lock(JSON.stringify(got.keys)) : ''],
        JSON.stringify({ n: t.n, views: t.views, rate: t.rate } satisfies Data),
        was?.show ?? 0,
        ...[Date.now(), Date.now()],
      );
      return 'ok';
    },
    /** For the owner: everything that is connected, and whether it has to be connected again. */
    of: (user: string) => all(user).map((r) => ({ ...shown(r), again: r.fails >= 99 })),
    /** For visitors: only accounts whose address is on the page, and numbers only when the owner shows them. */
    onPage: (user: string, urls: string[]): Tie[] =>
      all(user)
        .filter(
          (r) =>
            r.k !== 'business' &&
            r.fails < 99 &&
            (urls.some((u) => same(r, u)) || (r.k === 'spotify' && r.show)),
        )
        .map(shown),
    mine: (user: string, u: string) => all(user).some((r) => r.fails < 99 && same(r, u)),
    /** The newest posts behind an address, when its owner connected it. null: nobody did. */
    async posts(u: string): Promise<Raw[] | null> {
      const k = { 'instagram.com': 'instagram', 'tiktok.com': 'tiktok', 'youtube.com': 'youtube' }[
        bare(u).split('/')[0]!
      ];
      if (!k || !on[k]) return null;
      const r = s
        .all<Row>(
          "SELECT * FROM ties WHERE k=? AND lower(at) LIKE ? ESCAPE '!'",
          k,
          `%/${bare(u).split('/').slice(1).join('/').replace(/[!%_]/g, '!$&')}"%`,
        )
        .find((x) => same(x, u));
      if (!r) return null;
      return (await tell(r))?.posts || [];
    },
    drop(user: string, k: string) {
      const r = row(user, k);
      if (!r) return;
      s.run('DELETE FROM ties WHERE user=? AND k=?', user, k);
      /* what we read with it goes too */
      for (const f of s.all<{ url: string }>('SELECT url FROM feeds'))
        if (k !== 'youtube' && k !== 'orcid' && same(r, f.url)) s.run('DELETE FROM feeds WHERE url=?', f.url);
    },
    show: (user: string, k: string, yes: boolean) =>
      s.run('UPDATE ties SET show=? WHERE user=? AND k=?', yes ? 1 : 0, user, k),
    /** The song that plays right now. Asked at most every 40 seconds, however many people look. */
    async playing(user: string): Promise<{ t: string; by: string; u: string } | null> {
      const r = row(user, 'spotify');
      if (!r?.show || !r.keys || r.fails >= 99 || !on.spotify) return null;
      const had = song.get(user);
      if (had && Date.now() - had.at < 4e4) return had.v;
      if (song.size > 5000) song = new Map();
      song.set(user, { at: Date.now(), v: had?.v || null });
      try {
        const j = await alone(r, (k) =>
          call(host('api.spotify.com') + '/v1/me/player/currently-playing', as(k)),
        );
        const x = j?.is_playing && j.currently_playing_type === 'track' ? j.item : null;
        const u = web(x?.external_urls?.spotify);
        const v =
          x && u
            ? {
                t: line(x.name, 'A song'),
                by: line((x.artists || []).map((a: any) => str(a?.name, 80)).join(', '), ''),
                u,
              }
            : null;
        song.set(user, { at: Date.now(), v });
        return v;
      } catch (e) {
        if (e instanceof Gone) s.run("UPDATE ties SET fails=99 WHERE user=? AND k='spotify'", user);
        song.set(user, { at: Date.now(), v: null });
        return null;
      }
    },
    /** Every place of a business on Google. */
    async places(user: string): Promise<{ id: string; t: string; a: string }[]> {
      const r = row(user, 'business');
      if (!r) throw new Oops('Connect Google Business first.');
      return alone(r, async (k) => {
        const o: { id: string; t: string; a: string }[] = [];
        const l = await call(host('mybusinessaccountmanagement.googleapis.com') + '/v1/accounts', as(k));
        for (const a of (l?.accounts || []).slice(0, 10)) {
          if (!/^accounts\/[\w-]{1,60}$/.test(a?.name || '')) continue;
          const p = await call(
            `${host('mybusinessbusinessinformation.googleapis.com')}/v1/${a.name}/locations?pageSize=100&readMask=name,title,storefrontAddress`,
            as(k),
          );
          for (const x of p?.locations || []) {
            if (!/^locations\/[\w-]{1,60}$/.test(x?.name || '') || o.length >= 60) continue;
            o.push({
              id: a.name + '/' + x.name,
              t: str(x.title, 80),
              a: [...(x.storefrontAddress?.addressLines || []), x.storefrontAddress?.locality]
                .map((y: unknown) => str(y, 80))
                .filter(Boolean)
                .join(', '),
            });
          }
        }
        if (!o.length) throw new Oops('There is no business with this account.');
        return o;
      });
    },
    /** One place, with its photos and what customers said. */
    async place(
      user: string,
      which: string,
    ): Promise<{ shop: Shop; pics: string[]; said: Said[]; score?: { v: number; n: number; u: string } }> {
      const r = row(user, 'business');
      if (!r) throw new Oops('Connect Google Business first.');
      const m = /^(accounts\/[\w-]{1,60})\/(locations\/[\w-]{1,60})$/.exec(which);
      if (!m) throw new Oops('Choose one of your places.');
      return alone(r, async (k) => {
        const old = host('mybusiness.googleapis.com') + '/v4/' + which;
        const [p, pics, said] = await Promise.all([
          call(
            `${host('mybusinessbusinessinformation.googleapis.com')}/v1/${m[2]}?readMask=name,title,phoneNumbers,categories,storefrontAddress,websiteUri,regularHours,profile,metadata,serviceItems`,
            as(k),
          ),
          call(old + '/media?pageSize=40', as(k)).catch(() => ({})),
          call(old + '/reviews?pageSize=50', as(k)).catch(() => ({})),
        ]);
        const shop = fromExport(p);
        if (!shop) throw new Oops('Google said too little about this place.');
        const RANK = ['COVER', 'EXTERIOR', 'INTERIOR', 'PRODUCT', 'FOOD_AND_DRINK', 'AT_WORK', 'TEAMS'];
        const rank = (x: any) => {
          const i = RANK.indexOf(x.locationAssociation?.category);
          return i < 0 ? 9 : i;
        };
        const full: any[] = Array.isArray(said?.reviews) ? said.reviews : [];
        const v = Number(said?.averageRating);
        return {
          shop,
          pics: (Array.isArray(pics?.mediaItems) ? (pics.mediaItems as any[]) : [])
            .filter(
              (x) =>
                x.mediaFormat === 'PHOTO' &&
                web(x.googleUrl) &&
                !['PROFILE', 'LOGO'].includes(x.locationAssociation?.category),
            )
            .sort((a, b) => rank(a) - rank(b))
            .slice(0, 6)
            .map((x) => web(x.googleUrl)),
          /* the best ones with words, the newest first. The owner ticks which of them show. */
          said: full
            .map((x) => ({
              d: String(x?.comment || '')
                .replace(/\(Translated by Google\)[^]*$/, '')
                .replace(/\s+/g, ' ')
                .trim()
                .slice(0, 400)
                .toWellFormed(),
              t: x?.reviewer?.isAnonymous ? '' : str(x?.reviewer?.displayName, 60),
              r: { ONE: 1, TWO: 2, THREE: 3, FOUR: 4, FIVE: 5 }[String(x?.starRating)] || 0,
            }))
            .filter((x) => x.d.length > 11 && x.t && x.r > 3)
            .slice(0, 8),
          ...(v >= 1 && v <= 5 && num(said.totalReviewCount) && shop.map
            ? { score: { v: Math.round(v * 10) / 10, n: num(said.totalReviewCount)!, u: shop.map } }
            : {}),
        };
      });
    },
    /** Keys that would run out because nobody looked: asked once in five days. */
    async sweep() {
      const l = s.all<Row>(
        "SELECT * FROM ties WHERE keys<>'' AND fails<20 AND tried<? ORDER BY tried LIMIT 20",
        Date.now() - 5 * 24 * HOUR,
      );
      for (const r of l) await tell(r).catch((e: Error) => log('connected account:', r.k, e.message));
    },
  };
};
export type Said = { d: string; t: string; r: number };
