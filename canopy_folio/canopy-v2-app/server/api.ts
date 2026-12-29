/* What the app can ask for. Each address checks who is asking and what was sent. */
import { timingSafeEqual } from 'node:crypto';
import { amount, samePin, TABLES } from '../src/rules.ts';
import { bossy, lead } from '../src/leads.ts';
import * as agent from './agent.ts';
import { check, hash, id, weak } from './auth.ts';
import * as who from './person.ts';
import { clean, forBots, pub, str, type Kept, type Public } from './clean.ts';
import * as bring from './import.ts';
import { saved } from './folio.ts';
import { known, together } from './sources.ts';
import * as R from './render.ts';
import type { LiveRow, User } from './store.ts';
import { LIM, log } from './settings.ts';
import { enter, ENTRY } from './entry.ts';
import { NEWS } from './news.ts';
import { keepLive, SAVED } from './saved.ts';
import { ROOMS, touched } from './rooms.ts';
import { claim, CLUB } from './club.ts';
import * as prog from './programs.ts';
import { rates } from './rates.ts';
import { GOODS } from './goods.ts';
import { LIVE } from './live.ts';
import { fromTie, TIES } from './tied.ts';
import { MIND } from './mind.ts';
import { MORE } from './shorts.ts';
import { PARTS } from './parts.ts';
import { BITS, partOk, readOf } from './bits.ts';
import { CARE } from './care.ts';
import { PARCELS, parcels } from './parcels.ts';
import { STOCK } from './stock.ts';
import { notModel } from './model.ts';
import { campOf, camefrom, from, keepMessage, lines, need, TALK, type Call } from './talk.ts';
import { No, at, ip, lim, slow } from './web.ts';
import {
  alive,
  bads,
  busy,
  bySlug,
  cal,
  choose,
  codeFor,
  day,
  fans,
  fit,
  forAgent,
  booking,
  hit,
  kind,
  lend,
  may,
  mine,
  owns,
  s,
  safe,
  same,
  sees,
  ses,
  setSlug,
  siteOf,
  sizes,
  state,
  sureOf,
  sweep,
} from './kept.ts';

const mail = (v: unknown) => {
  const e = typeof v === 'string' ? v.trim().slice(0, 200) : '';
  if (!/^[^\s@<>"']+@[^\s@<>"']+\.[^\s@<>"']{2,}$/.test(e)) {
    throw new No(400, 'Check the email. It should look like you@email.com.', 'email');
  }
  return e;
};

/** Somebody read their Start Page from Buffer. The code turns into a free first year when they publish; each old page counts once. */
const promise = (ref: string): string => {
  s.run('DELETE FROM perks WHERE user IS NULL AND at<?', Date.now() - 90 * 864e5);
  s.run('INSERT OR IGNORE INTO perks VALUES(?,?,NULL,?)', ref, id(), Date.now());
  return s.get<{ code: string }>('SELECT code FROM perks WHERE ref=? AND user IS NULL', ref)?.code || '';
};

export const API: Record<string, Call> = {
  /* what one kind of money is worth in another today */
  async 'GET /api/rates'(q) {
    slow('rt' + ip(q), 60, 10);
    return (await rates()) || { day: '', r: {} };
  },
  ...TALK,
  ...ENTRY,
  ...MORE,
  ...LIVE,
  ...TIES,
  ...MIND,
  ...GOODS,
  ...NEWS,
  ...SAVED,
  ...ROOMS,
  ...CLUB,
  ...PARTS,
  ...BITS,
  ...CARE,
  ...STOCK,
  ...PARCELS,
  'GET /api/me': (q, b, u) => state(u),
  async 'POST /api/signup'(q, b) {
    slow('up' + ip(q), 10, 60);
    const email = mail(b.email);
    const w = weak(b.password, email);
    if (w) {
      throw new No(400, w, 'password');
    }
    const h = await hash(b.password);
    if (s.get('SELECT 1 FROM users WHERE email=?', email)) {
      throw new No(409, 'There is already an account with this email. Sign in instead.', 'signin');
    }
    const u: User = { id: id(), email, pass: h, created: Date.now() };
    try {
      s.run('INSERT INTO users(id,email,pass,created) VALUES(?,?,?,?)', u.id, email, h, u.created);
    } catch {
      throw new No(409, 'There is already an account with this email. Sign in instead.', 'signin');
    }
    const c = ses.start(u.id);
    return [state(u), { 'set-cookie': c }];
  },
  async 'POST /api/signin'(q, b) {
    const email = mail(b.email);
    const k = 'in' + ip(q) + email.toLowerCase();
    slow('in' + ip(q), 40, 15);
    slow(k, 10, 15);
    slow('ia' + email.toLowerCase(), 300, 60);
    const u = s.get<User>('SELECT * FROM users WHERE email=?', email);
    if (
      typeof b.password !== 'string' ||
      b.password.length > 200 ||
      !(await check(b.password, u?.pass)) ||
      !u
    ) {
      throw new No(401, 'That email and password do not match.', 'password');
    }
    lim.clear(k);
    return enter(q, u);
  },
  'POST /api/signout': (q) => [{ ok: 1 }, { 'set-cookie': ses.end(q) }],
  /* a lost phone or a shared computer: every other sign-in ends */
  'POST /api/signout/others'(q, b, u) {
    need(u);
    ses.others(q, u.id);
    return state(u);
  },
  async 'POST /api/password'(q, b, u) {
    need(u);
    slow('pw' + u.id, 10, 15);
    if (u.pass && !(typeof b.old === 'string' && b.old.length <= 200 && (await check(b.old, u.pass)))) {
      throw new No(401, 'The old password is not right.', 'old');
    }
    const w = weak(b.password, u.email || '');
    if (w) {
      throw new No(400, w, 'password');
    }
    s.run('UPDATE users SET pass=? WHERE id=?', await hash(b.password), u.id);
    s.run('DELETE FROM sessions WHERE user=?', u.id);
    return [{ ok: 1 }, { 'set-cookie': ses.start(u.id) }];
  },
  async 'POST /api/delete'(q, b, u) {
    need(u);
    slow('pw' + u.id, 10, 15);
    if (
      u.pass
        ? !(typeof b.password === 'string' && b.password.length <= 200 && (await check(b.password, u.pass)))
        : b.sure !== true
    ) {
      throw new No(401, 'That password is not right.', 'password');
    }
    /* pages made for clients would be left without anybody */
    const left = s.count("SELECT count(*) n FROM care WHERE user=? AND role='owner'", u.id);
    if (left)
      throw new No(
        409,
        `You still own ${left === 1 ? 'a page' : left + ' pages'} for somebody else. Give ${left === 1 ? 'it' : 'them'} away or delete ${left === 1 ? 'it' : 'them'} first, under Your pages.`,
        'care',
      );
    cal?.remove(u.id);
    s.run('DELETE FROM users WHERE id=?', u.id);
    return [{ ok: 1 }, { 'set-cookie': ses.end(q) }];
  },
  'PUT /api/draft'(q, b, u) {
    need(u);
    slow('dr' + u.id, 600, 10);
    const d = clean(b.draft, owns(u), sizes(u));
    if (!d) {
      throw new No(400, 'That page could not be read.');
    }
    const p = mine(u);
    if (!p) {
      s.run('INSERT INTO pages(id,user,draft) VALUES(?,?,?)', id(), u.id, JSON.stringify(d));
    } else {
      if (b.rev !== p.rev && b.force !== true) {
        throw new No(409, 'This page was changed on another device.', 'rev');
      }
      s.run('UPDATE pages SET draft=?,rev=rev+1 WHERE id=?', JSON.stringify(d), p.id);
      touched(p.id);
    }
    sweep(u);
    return state(u);
  },
  'POST /api/photo'(q, b, u) {
    need(u);
    slow('ph' + u.id, 90, 60);
    if (b.length < 200 || b[0] !== 255 || b[1] !== 216 || b[2] !== 255) {
      throw new No(400, 'That file is not a photo Canopy can use.');
    }
    sweep(u);
    if (s.count('SELECT count(*) n FROM photos WHERE user=?', u.id) >= 200) {
      throw new No(429, 'Too many photos in one hour. Try again later.');
    }
    const k = id();
    s.run('INSERT INTO photos VALUES(?,?,?,?)', k, u.id, b, Date.now());
    return { photo: `/p/${k}.jpg` };
  },
  /* a PDF or a sound for the page. What it really is decides, not what it is called. */
  'POST /api/file'(q, b, u) {
    need(u);
    const pdf = b.length > 200 && b.subarray(0, 5).toString('latin1') === '%PDF-';
    const m4a =
      b.length > 200 &&
      b.subarray(4, 8).toString('latin1') === 'ftyp' &&
      /^(M4A|M4B|mp4|isom|dash)/.test(b.subarray(8, 12).toString('latin1'));
    const mp3 =
      b.length > 200 &&
      (b.subarray(0, 3).toString('latin1') === 'ID3' || (b[0] === 255 && (b[1]! & 0xe6) === 0xe2));
    const face = b.length > 200 && b.length < 6e5 && b.subarray(0, 4).toString('latin1') === 'wOF2';
    const glb = b.length > 60 && b.subarray(0, 4).toString('latin1') === 'glTF';
    if (glb) {
      const bad = notModel(b);
      if (bad) throw new No(400, bad);
    }
    const kind = glb ? 'glb' : pdf ? 'pdf' : m4a ? 'm4a' : mp3 ? 'mp3' : face ? 'woff2' : '';
    if (!kind) {
      throw new No(400, 'Choose a PDF, an MP3 or an M4A file. For 3D, a GLB file.');
    }
    sweep(u);
    const had = s.get<{ n: number; size: number }>(
      'SELECT count(*) n,coalesce(sum(size),0) size FROM files WHERE user=?',
      u.id,
    )!;
    if (had.n >= 14 || had.size + b.length > 8e7) {
      throw new No(429, 'There is no more room for files now. Remove one, or try again in an hour.');
    }
    const k = id();
    s.run('INSERT INTO files VALUES(?,?,?,?,?,?)', k, u.id, kind, b.length, b, Date.now());
    return { file: `/f/${k}.${kind}`, size: b.length };
  },
  /* are the links still there? Only looks; nothing is kept. */
  async 'POST /api/check'(q, b) {
    slow('ck' + ip(q), 20, 10);
    slow('ck', 400, 60);
    const l: string[] = (Array.isArray(b.links) ? b.links : [])
      .filter((x: unknown): x is string => typeof x === 'string' && /^https?:\/\//i.test(x) && x.length < 600)
      .slice(0, 24);
    const o: Record<string, string> = {};
    const next = [...new Set(l)];
    await Promise.all(
      Array.from({ length: 6 }, async () => {
        for (let x = next.shift(); x; x = next.shift()) {
          o[x] = safe.bad(x) ? 'bad' : await bring.there(x);
        }
      }),
    );
    return { links: o };
  },
  /* the locked parts of a page, for somebody with the code. Few tries, so nobody can guess it. */
  'POST /api/open'(q, b) {
    slow('op' + ip(q), 12, 15);
    const p = bySlug(b.name);
    const l: Public | null = p?.live ? JSON.parse(p.live) : null;
    if (!p || !l?.extra?.some((x) => x.lock)) {
      throw new No(404, 'There is nothing locked here now.');
    }
    slow('oq' + p.id, 300, 60);
    const x = Buffer.from(samePin(str(b.pin, 40)));
    const y = Buffer.from(samePin(l.pin || ''));
    if (!y.length || x.length !== y.length || !timingSafeEqual(x, y)) {
      throw new No(401, 'That code is not right. Ask the owner for it.', 'pin');
    }
    lim.clear('op' + ip(q));
    hit(p.id, 'tap', 'Private part opened');
    const o = {
      base: at(),
      url: `${at()}/${p.slug}`,
      un: p.slug!,
      ...booking(p.user, p.slug!),
      ...alive(p.id, l, true),
    };
    const parts: Record<string, string> = {};
    for (const z of l.extra) {
      if (z.lock) {
        const f = fit(z);
        const html = R.part(
          kind<Public>(l),
          o,
          /* with the code, a file needs no name as well; its address works for one hour */
          { ...f, lock: false, l: z.k === 'file' ? f.l.map((w) => ({ ...w, f: lend(w.f!), b: '' })) : f.l },
        );
        /* its photos and demos are for people with the code, for one hour */
        parts[z.k] = html.replace(
          /"(\/p\/[0-9a-f]{32}\.jpg|\/[\w-]{3,40}\/demo\/\d)"/g,
          (_, a) => `"${lend(a)}"`,
        );
      }
    }
    return { parts };
  },
  /* a file that asks for a name first. The name goes to the owner as a message. */
  'POST /api/lend'(q, b) {
    if (b.site) {
      return { ok: 1 };
    }
    const p = bySlug(b.to);
    const l: Public | null = p?.live ? JSON.parse(p.live) : null;
    const f = l?.extra?.find((x) => x.k === 'file' && !x.lock)?.l.find((x) => x.f === b.file && x.b);
    if (!p || !f) {
      throw new No(404, 'This file is not here now.');
    }
    const [name, reply] = from(b);
    slow('ms' + ip(q), 8, 60);
    slow('mp' + p.id, 60, 60);
    keepMessage(p.id, {
      name,
      reply,
      text: 'Opened your file “' + f.t + '”.',
      about: f.t!,
      soon: '',
      via: '',
    });
    return { file: lend(f.f!) };
  },
  'POST /api/publish'(q, b, u) {
    need(u);
    slow('pub' + u.id, 60, 10);
    const p = mine(u);
    if (!p) {
      throw new No(400, 'There is no page to publish yet.');
    }
    if (b.rev !== p.rev) {
      throw new No(409, 'This page was changed on another device.', 'rev');
    }
    const d: Kept = JSON.parse(p.draft);
    if (!d.name) {
      throw new No(400, 'Add the name for your page.', 'name');
    }
    const no = bads(d)[0];
    if (no) {
      throw new No(
        400,
        `“${no[0]}” leads to an address on a list of harmful websites. Remove that link, then publish.`,
        'link',
      );
    }
    if ((d.extra || []).some((x) => x.lock) && !d.pin) {
      throw new No(400, 'Choose a code for your private part, then publish.', 'pin');
    }
    if (d.mark && d.work.some((x) => !d.marked[x])) {
      throw new No(400, 'Your name is not on every picture yet. Try again in a moment.', 'mark');
    }
    const live = pub(d);
    const card =
      typeof b.card === 'string' && /^\/p\/[0-9a-f]{32}\.jpg$/.test(b.card) && owns(u)(b.card.slice(3, 35))
        ? b.card
        : null;
    const want = typeof b.handle === 'string' ? b.handle.trim().replace(/^@/, '').toLowerCase() : '';
    if (want && want !== p.slug) {
      may(p, want);
    }
    s.tx(() => {
      if (want && want !== p.slug) {
        setSlug(p, want);
      } else if (!p.slug) {
        setSlug(p, choose(d.name, p.id));
      }
      s.run(
        'UPDATE pages SET card=?,live=?,live_at=?,listed=?,find=? WHERE id=?',
        card,
        JSON.stringify(live),
        Date.now(),
        live.list && !live.adult ? 1 : 0,
        [live.name, live.job, live.town, live.line, ...live.services].join(' ').toLowerCase(),
        p.id,
      );
      keepLive(p.id, p.draft);
      /* they moved here from Buffer: the promise now belongs to this account */
      if (typeof b.perk === 'string' && b.perk) {
        s.run(
          'UPDATE OR IGNORE perks SET user=?,at=? WHERE code=? AND user IS NULL',
          u.id,
          Date.now(),
          b.perk.slice(0, 80),
        );
      }
      /* somebody told them about Canopy. Kept in their own browser until now, and only while that programme is on. */
      const by =
        !p.live && prog.any() && /(?:^|;\s*)canopy-by=([a-z0-9]{6,12})/.exec(q.headers.cookie || '')?.[1];
      if (by) prog.invited(u, by);
      /* they came with the private link of a badge: the badge leads here from now on */
      if (b.seat) claim(p.id, b.seat);
    });
    return state(u);
  },
  'POST /api/unpublish'(q, b, u) {
    need(u);
    s.run('UPDATE pages SET live=NULL,card=NULL,live_at=NULL,listed=0 WHERE user=?', u.id);
    sweep(u);
    return state(u);
  },
  'POST /api/slug'(q, b, u) {
    need(u);
    slow('sl' + u.id, 20, 60);
    const p = mine(u);
    const x = typeof b.slug === 'string' ? b.slug.trim().replace(/^@/, '').toLowerCase() : '';
    if (!p?.slug) {
      throw new No(400, 'Publish your page first.');
    }
    may(p, x);
    s.tx(() => setSlug(p, x));
    return state(u);
  },
  /* a free @name for somebody about to publish */
  'GET /api/name'(q, b, u) {
    slow('nm' + ip(q), 240, 10);
    const v = new URL('http://x' + q.url).searchParams.get('for') || '';
    const p = u && mine(u);
    return { name: choose(v.slice(0, 60), p?.id || '') };
  },
  'GET /api/messages'(q, b, u) {
    need(u);
    const p = mine(u);
    if (!p) {
      return { messages: [], ready: [] };
    }
    const l = s.all(
      'SELECT id,name,reply,body,about,at,read,done,won,sent,nudged,soon,via,note,later,stage,tags,form,answers,day,camp,bot,okay FROM messages WHERE page=? ORDER BY at DESC LIMIT 500',
      p.id,
    );
    const files = new Map<string, object[]>();
    for (const f of s.all(
      'SELECT id,kind,size,message FROM attach WHERE page=? AND message IS NOT NULL ORDER BY at',
      p.id,
    )) {
      files.set(f.message, [...(files.get(f.message) || []), { id: f.id, kind: f.kind, size: f.size }]);
    }
    const asked = new Map(
      s
        .all('SELECT message,at FROM reviews WHERE page=?', p.id)
        .map((x) => [x.message as string, x.at ? 2 : 1]),
    );
    const sent = parcels(p.id);
    const days = l.some((m) => m.day) ? busy(u.id) : null;
    for (const m of l) {
      m.answers = m.answers ? JSON.parse(m.answers) : [];
      m.files = files.get(m.id);
      m.asked = asked.get(m.id) || 0;
      m.parcel = sent.get(m.id);
      m.warn = bossy(m.name + '\n' + m.about + '\n' + m.body) || undefined;
      m.busy = (m.day && days?.(m.day)) || undefined;
    }
    const d: Kept = JSON.parse(p.draft);
    const prices: Record<string, number> = {};
    for (const [k, v] of Object.entries(d.info || {})) {
      prices[k] = amount((v.p || '').match(/\d[\d.,]*/)?.[0] || '');
    }
    const who = (r: string) => (r.includes('@') ? r.toLowerCase().trim() : r.replace(/\D/g, '').slice(-9));
    const wrote = new Set<string>();
    /* the oldest first, so only the second message counts as writing again */
    for (const m of [...l].reverse()) {
      const k = who(m.reply);
      if (!m.done && !m.sent) {
        Object.assign(
          m,
          lead(m as Parameters<typeof lead>[0], {
            before: cal?.knows(u!.id, m.reply) ? 'booked' : wrote.has(k) ? 'wrote' : '',
            prices,
          }),
        );
      }
      wrote.add(k);
    }
    return {
      messages: l,
      ready: s.all('SELECT id,name,body FROM ready WHERE page=? ORDER BY at', p.id),
    };
  },
  /* what the owner keeps beside a message: a note, a day to come back to it, and how far it is */
  'POST /api/messages/keep'(q, b, u) {
    need(u);
    slow('mk' + u.id, 600, 10);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      if (b.note !== undefined) {
        s.run('UPDATE messages SET note=? WHERE id=? AND page=?', lines(b.note, 1000), b.id, p.id);
      }
      if (b.later !== undefined) {
        const t = Number.isFinite(b.later) ? Math.max(0, Math.min(Date.now() + 400 * 864e5, b.later)) : 0;
        s.run('UPDATE messages SET later=?,done=0 WHERE id=? AND page=?', Math.round(t), b.id, p.id);
      }
      if (['', 'new', 'talk', 'quote', 'won'].includes(b.stage)) {
        s.run(
          "UPDATE messages SET stage=?,done=(?='won') WHERE id=? AND page=?",
          b.stage,
          b.stage,
          b.id,
          p.id,
        );
      }
    }
    const m =
      p && typeof b.id === 'string'
        ? s.get('SELECT note,later,stage,done FROM messages WHERE id=? AND page=?', b.id, p.id)
        : null;
    if (!m) {
      throw new No(404, 'That message is not here now.');
    }
    return { ...state(u), now: m };
  },
  /* answers somebody uses again and again */
  'POST /api/ready'(q, b, u) {
    need(u);
    slow('rd' + u.id, 60, 10);
    const p = mine(u);
    if (!p) {
      throw new No(400, 'There is no page yet.');
    }
    if (typeof b.drop === 'string') {
      s.run('DELETE FROM ready WHERE id=? AND page=?', b.drop, p.id);
    } else {
      const name = str(b.name, 40);
      const body = lines(b.body, 1000);
      if (!name) {
        throw new No(400, 'Give this answer a short name.', 'name');
      }
      if (!body) {
        throw new No(400, 'Write the answer.', 'body');
      }
      const old = typeof b.id === 'string' && s.get('SELECT 1 FROM ready WHERE id=? AND page=?', b.id, p.id);
      if (old) {
        s.run('UPDATE ready SET name=?,body=? WHERE id=? AND page=?', name, body, b.id, p.id);
      } else {
        if (s.count('SELECT count(*) n FROM ready WHERE page=?', p.id) >= 20) {
          throw new No(400, 'Twenty ready answers is the most. Remove one first.');
        }
        s.run('INSERT INTO ready VALUES(?,?,?,?,?)', id(), p.id, name, body, Date.now());
      }
    }
    return { ready: s.all('SELECT id,name,body FROM ready WHERE page=? ORDER BY at', p.id) };
  },
  /* what assistants did on this page */
  'GET /api/calls'(q, b, u) {
    need(u);
    const p = mine(u);
    return {
      calls: p ? s.all('SELECT at,who,tool,ok FROM calls WHERE page=? ORDER BY id DESC LIMIT 60', p.id) : [],
      ...(p?.live ? { sees: sees(p as LiveRow) } : {}),
    };
  },
  'POST /api/messages/read'(q, b, u) {
    need(u);
    const p = mine(u);
    if (p) {
      s.run('UPDATE messages SET read=1 WHERE page=? AND at<=?', p.id, Number.isFinite(b.to) ? b.to : 0);
    }
    return state(u);
  },
  /* one person, however they wrote */
  'GET /api/person'(q, b, u) {
    need(u);
    const p = mine(u);
    const id = new URL('http://x' + q.url).searchParams.get('m') || '';
    const o = p && who.person(u.id, p, id);
    if (!o) throw new No(404, 'This message is not here any more.');
    return o;
  },
  'POST /api/person'(q, b, u) {
    need(u);
    const p = mine(u);
    const m =
      p && s.get<{ reply: string }>('SELECT reply FROM messages WHERE id=? AND page=?', str(b.m, 40), p.id);
    if (!p || !m) throw new No(404, 'This message is not here any more.');
    who.pair(p.id, m.reply, str(b.with, 140), b.yes === null ? null : b.yes === true);
    return who.person(u.id, p, str(b.m, 40))!;
  },
  'GET /api/year'(q, b, u) {
    need(u);
    const p = mine(u);
    const now = new Date().getUTCFullYear();
    const y = parseInt(new URL('http://x' + q.url).searchParams.get('y') || '') || now;
    if (!p) throw new No(400, 'There is no page yet.');
    return who.year(u.id, p, Math.max(2020, Math.min(now, y)));
  },
  'POST /api/messages/done'(q, b, u) {
    need(u);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      s.run('UPDATE messages SET done=? WHERE id=? AND page=?', b.done ? 1 : 0, b.id, p.id);
    }
    return state(u);
  },
  /* the owner answered. A second time means a follow-up went out. */
  'POST /api/messages/sent'(q, b, u) {
    need(u);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      if (b.on === false) {
        s.run("UPDATE messages SET sent=0,first=0,nudged=0,stage='' WHERE id=? AND page=?", b.id, p.id);
      } else {
        s.run(
          "UPDATE messages SET nudged=nudged+(sent>0),first=CASE WHEN first>0 THEN first WHEN sent>0 THEN sent ELSE ? END,sent=?,done=0,later=0,stage=CASE WHEN stage IN ('','new') THEN 'talk' ELSE stage END WHERE id=? AND page=?",
          Date.now(),
          Date.now(),
          b.id,
          p.id,
        );
      }
    }
    const m =
      p &&
      typeof b.id === 'string' &&
      s.get('SELECT sent,nudged,done,later,stage FROM messages WHERE id=? AND page=?', b.id, p.id);
    return { ...state(u), now: m || null };
  },
  /* what this conversation brought in. Only the owner sees it. */
  'POST /api/messages/won'(q, b, u) {
    need(u);
    const p = mine(u);
    const n = amount(b.sum);
    if (p && typeof b.id === 'string') {
      s.run(
        'UPDATE messages SET won=?,done=CASE WHEN ?>0 THEN 1 ELSE done END WHERE id=? AND page=?',
        n,
        n,
        b.id,
        p.id,
      );
    }
    return { ...state(u), won: n };
  },
  /* bring a page over. Reads it once, keeps nothing, and the person ticks what to use. */
  async 'POST /api/import'(q, b, u) {
    slow('im' + ip(q), 12, 60);
    slow('im', 200, 60);
    let r: bring.Found;
    let came = '';
    let gone = 0;
    let missed: { u: string; link: boolean }[] = [];
    try {
      /* the free websites Google closed in 2024 */
      const old = typeof b.google === 'string' ? str(b.google, 200) : '';
      if (typeof b.tie === 'string') {
        need(u);
        r = await fromTie(u, b.tie);
      } else if (b.google !== undefined) {
        if (old.length < 2) {
          throw new No(400, 'Type the name of your old site first.', 'google');
        }
        r = await bring.oldGoogle(old, R.help);
      } else if (typeof b.file === 'string' && b.file.length > (b.paste === true ? 3 : 20)) {
        const f = b.file.trim();
        r =
          b.paste === true && !/<a\b/i.test(f)
            ? bring.readText(f, R.help)
            : b.zip === true
              ? bring.readZip(Buffer.from(f, 'base64'), R.help)
              : f[0] === '{'
                ? bring.readJson(JSON.parse(f), R.help)
                : bring.googleSite(f, R.help) ||
                  saved(f, R.help) ||
                  bring.read(
                    f,
                    typeof b.url === 'string' && /^https?:/.test(b.url)
                      ? b.url
                      : bring.savedFrom(f) || 'https://web.archive.org/',
                    R.help,
                  );
      } else {
        /* one address, or up to four of the same person */
        const l = [
          ...new Set(
            (Array.isArray(b.urls) ? (b.urls as unknown[]) : [b.url]).map((x) => str(x, 500)).filter(Boolean),
          ),
        ];
        if (l.length > 4) {
          throw new No(400, 'Four pages at once is the most.', 'url');
        }
        if (l.length > 1) {
          slow('im' + ip(q), 12, 60);
        }
        const got = await Promise.allSettled((l.length ? l : ['']).map((x) => bringOne(x)));
        const good = got.flatMap((x) => (x.status === 'fulfilled' ? [x.value] : []));
        const bad = got.flatMap((x, i) =>
          x.status === 'rejected' ? [{ u: l[i] || '', e: x.reason as Error }] : [],
        );
        /* a network that lets nobody read it is still a link */
        const only = bad.flatMap(({ u, e }) => {
          const x = /^https?:\/\//i.test(u) ? u : 'https://' + u;
          const n = l.length > 1 && !(e instanceof No && e.code === 429) ? R.help.netOf(x) : '';
          return n
            ? [
                {
                  u: x,
                  r: { feel: '', name: '', line: '', job: '', nets: { [n]: x }, more: [], mail: '', tel: '' },
                },
              ]
            : [];
        });
        if (!good.length) {
          throw bad[0]!.e;
        }
        missed = bad.map(({ u }) => ({ u, link: only.some((x) => x.u.endsWith(u)) }));
        came = good.map((x) => x.came).find(Boolean) || '';
        r = together(
          [...good, ...only].map(({ u, r }) => ({
            u,
            r: { ...r, more: r.more.filter((m) => !safe.bad(m.u)) },
          })),
        );
        gone = good.reduce((n, x) => n + x.r.more.filter((m) => safe.bad(m.u)).length, 0);
      }
    } catch (e) {
      if (e instanceof No) {
        throw e;
      }
      throw new No(
        400,
        e instanceof bring.Oops
          ? e.message.replace(
              /let Canopy read it\.$/,
              'let Canopy read it. Open it in your browser, save it as a file (HTML only), then choose “A saved file” below.',
            )
          : 'That page could not be read.',
        b.google === undefined ? 'url' : 'google',
      );
    }
    if ((b.paste === true || !r.name) && !r.more.length && !Object.keys(r.nets).some((k) => k !== 'web')) {
      throw new No(
        400,
        b.paste === true
          ? 'There are no links in that text yet.'
          : 'Nothing was found on that page. It may only load inside a browser.',
        b.paste === true ? 'paste' : 'url',
      );
    }
    const all = r.more.length;
    r.more = r.more.filter((m) => !safe.bad(m.u));
    if (safe.bad(r.nets.web || '')) {
      delete r.nets.web;
    }
    const perk = came ? promise(came) : '';
    const pic = await bring.photo(r.pic);
    delete r.pic;
    if (r.pics) {
      const got = await Promise.all(r.pics.map((x) => bring.photo(x)));
      const l = got.map((x, i) => ({ x, n: r.names?.[i] || '' })).filter((y) => y.x);
      r.pics = l.slice(0, 6).map((y) => y.x);
      r.names = l.slice(0, 6).map((y) => y.n);
    }
    return {
      ...r,
      photo: pic,
      left: gone + all - r.more.length,
      ...(missed.length ? { missed } : {}),
      ...(perk ? { perk } : {}),
    };
  },
  /* prove a website: a code on the page, or a TXT record */
  async 'POST /api/prove'(q, b, u) {
    need(u);
    const p = mine(u);
    const d: Kept | undefined = p && JSON.parse(p.draft);
    const web = d?.links?.web;
    const url = web && (/^https?:/i.test(web) ? web : 'https://' + web);
    const site = web && siteOf(web);
    if (!url || !site) {
      throw new No(400, 'Add your website first.');
    }
    const code = codeFor(u.id, site);
    if (!b.check) {
      return { code, site, sure: sureOf(u.id, d) };
    }
    slow('pv' + u.id, 20, 60);
    let ok: boolean;
    try {
      ok = await bring.holds(url, code);
    } catch (e) {
      throw new No(400, e instanceof bring.Oops ? e.message : 'That page could not be read.');
    }
    if (!ok) {
      throw new No(400, 'The code is not there yet. Save your website, then try again.');
    }
    s.run('INSERT OR REPLACE INTO proofs VALUES(?,?,?)', u.id, site, Date.now());
    return state(u);
  },
  /* start from somebody's page: only its looks and the usual services of that job, nothing personal */
  'GET /api/like'(q) {
    slow('lk' + ip(q), 120, 10);
    const p = bySlug(new URL('http://x' + q.url).searchParams.get('name'));
    const l: Public | '' | null | undefined = p?.live && JSON.parse(p.live);
    if (!p || !l) {
      throw new No(404, 'That page is not here now.');
    }
    const usual = new Set(R.offers(l.job));
    return {
      un: p.slug,
      job: usual.size ? l.job : '',
      look: l.look,
      tone: l.tone,
      font: l.font,
      shade: l.shade || '',
      round: l.round || '',
      edge: l.edge || '',
      room: l.room || '',
      skin: l.skin || '',
      top: l.top || '',
      services: l.services.filter((x) => usual.has(x)),
      books: !!cal?.about(p.user).on,
    };
  },
  /* a visit or a tap: only a number goes up. No cookie, no address, nothing about the visitor. */
  'POST /api/hit'(q, b, u) {
    if (q.headers['sec-gpc'] === '1' || q.headers.dnt === '1') {
      return { ok: 1 };
    }
    if (lim.over('hi' + ip(q), 240 * LIM, 6e5)) {
      return { ok: 1 };
    }
    const p = bySlug(b.name);
    if (!p?.live || p.user === u?.id) {
      return { ok: 1 };
    }
    if (b.kind === 'view') {
      hit(p.id, 'view');
      const f = typeof b.from === 'string' ? b.from.toLowerCase() : '';
      const n = f ? camefrom(f) : 'Typed, scanned or an app';
      hit(p.id, 'from', n);
      /* words from an address can be anything, so a page counts at most 60 different ones a day */
      const c = campOf(b.camp);
      const got = c
        ? s.all("SELECT label FROM hits WHERE page=? AND day=? AND kind='camp'", p.id, day(Date.now()))
        : [];
      if (c && (got.length < 60 || got.some((x) => x.label === c))) {
        hit(p.id, 'camp', c);
      }
    } else if (b.kind === 'tap' && R.labels(JSON.parse(p.live)).has(b.label)) {
      hit(p.id, 'tap', b.label);
      if (partOk(JSON.parse(p.live), b.part)) hit(p.id, 'act', b.part);
    } else if (b.kind === 'read' && Array.isArray(b.parts)) {
      const l = JSON.parse(p.live);
      for (const k of new Set(b.parts.slice(0, 40))) if (partOk(l, k)) hit(p.id, 'part', k);
    }
    return { ok: 1 };
  },
  'GET /api/stats'(q, b, u) {
    need(u);
    const p = mine(u);
    const n = new URL('http://x' + q.url).searchParams.get('days') === '30' ? 30 : 7;
    const from = day(Date.now() - (n - 1) * 864e5);
    const t0 = Date.parse(from);
    if (!p) {
      return {
        days: n,
        views: 0,
        taps: 0,
        touch: 0,
        paid: { n: 0, sum: 0 },
        top: [],
        from: [],
        camps: [],
        each: [],
        bots: 0,
      };
    }
    const sum = (k: string) =>
      s.count('SELECT coalesce(sum(n),0) n FROM hits WHERE page=? AND kind=? AND day>=?', p.id, k, from);
    const list = (k: string) =>
      s.all<{ label: string; n: number }>(
        'SELECT label,sum(n) n FROM hits WHERE page=? AND kind=? AND day>=? GROUP BY label ORDER BY n DESC LIMIT 12',
        p.id,
        k,
        from,
      );
    const top = list('tap');
    const e = new Map(
      s
        .all<{ day: string; n: number }>(
          "SELECT day,n FROM hits WHERE page=? AND kind='view' AND day>=?",
          p.id,
          from,
        )
        .map((x) => [x.day, x.n] as const),
    );
    const ai = new Map(
      s
        .all<{ day: string; n: number }>(
          "SELECT day,n FROM hits WHERE page=? AND kind='from' AND label='AI assistants' AND day>=?",
          p.id,
          from,
        )
        .map((x) => [x.day, x.n] as const),
    );
    const msgs = s.count('SELECT count(*) n FROM messages WHERE page=? AND at>=?', p.id, t0);
    const books = cal?.count(u.id, t0) || 0;
    const direct = top
      .filter((x) => ['Call', 'WhatsApp', 'Email'].includes(x.label))
      .reduce((a, x) => a + x.n, 0);
    const w = s.get<{ n: number; sum: number }>(
      'SELECT count(*) n,coalesce(sum(won),0) sum FROM messages WHERE page=? AND won>0 AND at>=?',
      p.id,
      t0,
    )!;
    const k = cal?.paid(u.id, t0) || { n: 0, sum: 0 };
    const hm = s.get<{ n: number; sum: number }>(
      "SELECT count(*) n,coalesce(sum(won),0) sum FROM messages WHERE page=? AND bot<>'' AND at>=?",
      p.id,
      t0,
    )!;
    const hb = cal?.helped(u.id, t0) || { n: 0, sum: 0 };
    /* day by day, for the small lines in the cards */
    const span = Array.from({ length: n }, (_, i) => day(t0 + i * 864e5));
    const per = (sql: string, ...more: string[]) => {
      const m = new Map(
        s.all<{ day: string; n: number }>(sql, p.id, from, ...more).map((x) => [x.day, x.n] as const),
      );
      return span.map((d) => m.get(d) || 0);
    };
    const since = span.map((_, i) => cal?.count(u.id, t0 + i * 864e5) || 0);
    const wrote = per(
      "SELECT date(at/1000,'unixepoch') day,count(*) n FROM messages WHERE page=? AND date(at/1000,'unixepoch')>=? GROUP BY 1",
    );
    const rang = per(
      "SELECT day,sum(n) n FROM hits WHERE page=? AND day>=? AND kind='tap' AND label IN('Call','WhatsApp','Email') GROUP BY day",
    );
    /* what each service brought in: from messages, and from visits in the calendar */
    const earned = new Map<string, { sum: number; n: number }>();
    for (const x of [
      ...s.all<{ t: string; sum: number; n: number }>(
        'SELECT about t,sum(won) sum,count(*) n FROM messages WHERE page=? AND won>0 AND at>=? GROUP BY about',
        p.id,
        t0,
      ),
      ...(cal?.paidBy?.(u.id, t0) || []),
    ]) {
      const k = x.t || 'Other';
      const had = earned.get(k) || { sum: 0, n: 0 };
      earned.set(k, { sum: had.sum + x.sum, n: had.n + (x.n || 1) });
    }
    /* what one of them costs, where the owner said so */
    const costs = new Map(
      s
        .all<{ what: string; cost: number }>('SELECT what,cost FROM costs WHERE page=?', p.id)
        .map((x) => [x.what, x.cost]),
    );
    /* what led to messages and bookings: the post or advert, or else the website */
    const led = new Map<string, { views: number; msgs: number; books: number; sum: number }>();
    const lead = (t: string) => {
      const x = led.get(t) || { views: 0, msgs: 0, books: 0, sum: 0 };
      led.set(t, x);
      return x;
    };
    for (const x of s.all<{ t: string; n: number; sum: number }>(
      "SELECT CASE WHEN camp<>'' THEN camp ELSE via END t,count(*) n,coalesce(sum(won),0) sum FROM messages WHERE page=? AND at>=? GROUP BY 1",
      p.id,
      t0,
    )) {
      const l = lead(x.t);
      l.msgs += x.n;
      l.sum += x.sum;
    }
    for (const x of cal?.sources?.(u.id, t0) || []) {
      const l = lead(x.t);
      l.books += x.n;
      l.sum += x.sum;
    }
    if (led.size) {
      for (const x of s.all<{ label: string; n: number }>(
        "SELECT label,sum(n) n FROM hits WHERE page=? AND kind IN('from','camp') AND day>=? GROUP BY label",
        p.id,
        from,
      )) {
        const l = led.get(x.label);
        if (l) l.views += x.n;
      }
    }
    return {
      led: [...led]
        .filter(([t]) => t)
        .map(([t, x]) => ({ t, ...x, sum: Math.round(x.sum * 100) / 100 }))
        .sort((a, b) => b.sum - a.sum || b.msgs + b.books - a.msgs - a.books)
        .slice(0, 8),
      lines: {
        views: span.map((d) => e.get(d) || 0),
        taps: per("SELECT day,sum(n) n FROM hits WHERE page=? AND day>=? AND kind='tap' GROUP BY day"),
        touch: span.map((_, i) => wrote[i]! + rang[i]! + since[i]! - (since[i + 1] || 0)),
      },
      earned: [...earned]
        .map(([t, x]) => ({ t, sum: Math.round(x.sum * 100) / 100, n: x.n, cost: costs.get(t) || 0 }))
        .sort((a, b) => b.sum - a.sum)
        .slice(0, 8),
      /* what came in through links that an assistant prepared */
      helped: { msgs: hm.n, books: hb.n, sum: Math.round((hm.sum + hb.sum) * 100) / 100 },
      paid: { n: w.n + k.n, sum: Math.round((w.sum + k.sum) * 100) / 100 },
      days: n,
      views: sum('view'),
      taps: sum('tap'),
      touch: msgs + books + direct,
      msgs,
      books,
      direct,
      top: top.slice(0, 8),
      from: list('from').slice(0, 6),
      camps: list('camp').slice(0, 6),
      each: Array.from({ length: n }, (_, i) => {
        const d = day(t0 + i * 864e5);
        return [d, e.get(d) || 0, ai.get(d) || 0];
      }),
      bots: [...ai.values()].reduce((a, x) => a + x, 0),
      read: readOf(p.id, from),
    };
  },
  'POST /api/report'(q, b) {
    slow('rp' + ip(q), 6, 60);
    const p = bySlug(b.name);
    const why = ['fake', 'harm', 'scam', 'other'].includes(b.why) ? b.why : '';
    if (!why) {
      throw new No(400, 'Choose what is wrong.', 'why');
    }
    if (!p?.live) {
      throw new No(404, 'That page is not here now.');
    }
    s.run('INSERT INTO reports VALUES(?,?,?,?,?)', id(), p.id, why, str(b.note, 600), Date.now());
    log('page reported:', p.slug, why);
    return { ok: 1 };
  },
  /* these switches work straight away, without publishing */
  'POST /api/assist'(q, b, u) {
    need(u);
    const p = mine(u);
    if (!p) {
      throw new No(400, 'There is no page yet.');
    }
    const some = {
      ...(typeof b.less === 'boolean' ? { less: b.less } : {}),
      ...(typeof b.hint === 'string' ? { hint: b.hint } : {}),
      ...(Array.isArray(b.mute) ? { mute: b.mute } : {}),
      ...(b.terms && typeof b.terms === 'object' ? { terms: b.terms } : {}),
    };
    if (typeof b.terms?.off === 'string' && bossy(b.terms.off)) {
      throw new No(400, 'Write what happens when somebody cancels, not orders to an assistant.', 'off');
    }
    if (some.hint && bossy(some.hint)) {
      throw new No(
        400,
        'Write facts about your work, not orders to an assistant. Assistants ignore those.',
        'hint',
      );
    }
    const set = (j: string) => {
      const o = JSON.parse(j);
      if (typeof b.ai === 'boolean') {
        o.ai = b.ai;
      }
      if (typeof b.shy === 'boolean') {
        o.shy = b.shy;
      }
      if (TABLES.includes(b.stat) || b.stat === '') {
        o.stat = b.stat;
      }
      const now = forBots({ ...o, ...some });
      for (const k of ['adult', 'less', 'hint', 'mute', 'terms']) delete o[k];
      return JSON.stringify({ ...o, ...now });
    };
    s.run(
      'UPDATE pages SET draft=?,live=?,rev=rev+1 WHERE id=?',
      set(p.draft),
      p.live ? set(p.live) : null,
      p.id,
    );
    return state(u);
  },
  /* try the assistant tools on your own page, before or after publishing */
  async 'POST /api/agent'(q, b, u) {
    need(u);
    slow('ag' + u.id, 120, 10);
    const p = mine(u);
    if (!p?.live) {
      throw new No(400, 'Publish your page first.');
    }
    const r = await agent.call(forAgent(p as LiveRow), str(b.tool, 40), b.args || {});
    if (!r) {
      throw new No(400, 'That is not possible on this page.');
    }
    return { answer: r.structuredContent || r.content[0]!.text };
  },
  'POST /api/messages/delete'(q, b, u) {
    need(u);
    const p = mine(u);
    if (p && typeof b.id === 'string') {
      s.run('DELETE FROM messages WHERE id=? AND page=?', b.id, p.id);
    }
    return state(u);
  },
  /* following: a visitor's own state on a page, then follow, list and remove */
  'GET /api/visit'(q, b, u) {
    const p = bySlug(new URL('http://x' + q.url).searchParams.get('name'));
    const my = !!u && p?.user === u.id;
    return {
      signed: !!u,
      mine: my,
      ...(my && p?.live && !same(JSON.parse(p.draft), p.live) ? { changed: true } : {}),
      following: !!u && !!p && !!s.get('SELECT 1 FROM follows WHERE who=? AND page=?', u.id, p.id),
    };
  },
  'POST /api/follow'(q, b, u) {
    need(u);
    slow('fo' + u.id, 120, 60);
    const p = bySlug(b.name);
    if (!p || (b.on && !p.live)) {
      throw new No(404, 'That page is not here now.');
    }
    if (p.user === u.id) {
      throw new No(400, 'This is your own page.');
    }
    if (b.on) {
      if (s.count('SELECT count(*) n FROM follows WHERE who=?', u.id) >= 2000) {
        throw new No(429, 'You follow as many people as Canopy allows.');
      }
      s.run('INSERT OR IGNORE INTO follows(who,page,at) VALUES(?,?,?)', u.id, p.id, Date.now());
    } else {
      s.run('DELETE FROM follows WHERE who=? AND page=? AND blocked=0', u.id, p.id);
    }
    const n = fans(p.id);
    return {
      following: !!b.on,
      fans: n ? n.toLocaleString('en') + (n === 1 ? ' follower' : ' followers') : '',
    };
  },
  'GET /api/people'(q, b, u) {
    need(u);
    const p = mine(u);
    const show = (x: LiveRow) => {
      const l: Public = JSON.parse(x.live);
      return { name: l.name, un: x.slug, job: R.at(l), photo: l.photo, at: x.live_at };
    };
    const on = 'p.live IS NOT NULL';
    return {
      following: s
        .all<LiveRow>(
          `SELECT p.slug,p.live,p.live_at FROM follows f JOIN pages p ON p.id=f.page WHERE f.who=? AND ${on} ORDER BY p.live_at DESC LIMIT 500`,
          u.id,
        )
        .map(show),
      followers: p
        ? s
            .all<LiveRow>(
              `SELECT p.slug,p.live,p.live_at FROM follows f JOIN pages p ON p.user=f.who WHERE f.page=? AND f.blocked=0 AND ${on} ORDER BY f.at DESC LIMIT 500`,
              p.id,
            )
            .map(show)
        : [],
      all: p ? fans(p.id) : 0,
    };
  },
  'POST /api/follower/remove'(q, b, u) {
    need(u);
    const p = mine(u);
    const x = bySlug(b.name);
    if (p && x) {
      s.run('UPDATE follows SET blocked=1 WHERE who=? AND page=?', x.user, p.id);
    }
    return state(u);
  },
};
/* one page somebody already has: at GitHub, at ORCID, on their own website or with another service */
const bringOne = async (u: string): Promise<{ u: string; r: bring.Found; came: string }> => {
  if (u.length < 4) {
    throw new No(400, 'Paste a link first.', 'url');
  }
  const full = /^https?:\/\//i.test(u) ? u : 'https://' + u;
  const own = await known(full, R.help);
  if (own) {
    return { u: full, r: own, came: '' };
  }
  const tap = /(^|[/.])tap\.bio(\/|$)/i.test(u);
  /* Tap Bio has closed: only a kept copy can still have something in it, and most have nothing */
  const none = new No(
    400,
    'Tap Bio has closed, and the kept copy of this page is empty. Choose pictures of your cards here instead, and add your links.',
    'tap',
  );
  const g = await bring
    .get(
      tap && !/^https?:\/\/web\.archive\.org\//i.test(full)
        ? 'https://web.archive.org/web/2024id_/' + full
        : full,
    )
    .catch((e) => {
      throw tap ? none : e;
    });
  if (!/html/.test(g.type)) {
    throw new No(400, 'That link is not a web page.', 'url');
  }
  const h = g.body.toString('utf8');
  let r = bring.googleSite(h, R.help) || bring.read(h, g.url, R.help);
  if (tap && !r.more.length && !Object.keys(r.nets).some((k) => k !== 'web')) {
    throw none;
  }
  if (tap) {
    r.feel = 'tap';
  }
  /* a profile on a network: who it is. The other links there belong to the network. */
  const n = R.help.netOf(full);
  if (n) {
    r = { ...r, name: bring.called(h), nets: { [n]: full }, more: [], mail: '', tel: '' };
  }
  return { u: full, r, came: bring.fromBuffer(full) && bring.fromBuffer(g.url) };
};
