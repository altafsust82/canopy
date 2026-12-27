/* A video room for two people. Picture and sound go straight between the two browsers. */
import { E, ask as asked, Fault, lang } from '../shared/html.ts';
import { speak, t as word } from '../shared/say.ts';

type Info = {
  role: 'host' | 'guest';
  open: boolean;
  start: number;
  end: number;
  kind: string;
  status: 'ok' | 'ask' | 'off';
  over: boolean;
  you: string;
  with: string;
  back: string;
  there: boolean;
  ice: RTCIceServer[];
};
/* what each side tells the other about itself */
type State = { mic?: boolean; cam?: boolean; scr?: boolean };
type Note = { n?: number; st?: State; sdp?: RTCSessionDescriptionInit; ice?: RTCIceCandidateInit };
type Heard = { gone?: number; l?: { moved?: number; hi?: number; bye?: number; m?: Note }[] };

/** The same as everywhere, with words that fit a call. */
const ask = async <T>(m: 'GET' | 'POST', p: string, b?: object): Promise<T> => {
  try {
    return await asked<T>(m, p, b);
  } catch (e) {
    if (e instanceof Fault && !e.code) e.message = word('The connection dropped. Check your internet.');
    throw e;
  }
};
const root = document.body,
  r = root.dataset.room || '',
  h = location.hash.slice(1);
let id = '';
try {
  id = sessionStorage.getItem('room-' + r) || '';
} catch {
  /* private browsing: a new number each time is fine */
}
if (!id) {
  id = [...crypto.getRandomValues(new Uint8Array(12))].map((x) => x.toString(16).padStart(2, '0')).join('');
  try {
    sessionStorage.setItem('room-' + r, id);
  } catch {
    /* the same */
  }
}
const $ = <T extends HTMLElement = HTMLElement>(s: string): T | null => root.querySelector<T>(s),
  /** One that is always there while this screen shows. */
  has = <T extends HTMLElement = HTMLElement>(s: string): T => root.querySelector<T>(s) as T,
  ic = (d: string) =>
    `<svg viewBox="0 0 24 24" width="25" height="25" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`;
const MIC = 'M12 14.500a3 3 0 0 0 3-3v-5a3 3 0 0 0-6 0v5a3 3 0 0 0 3 3zM6 11.500a6 6 0 0 0 12 0M12 17.500V21',
  CAM =
    'M4.500 6.500h8A2.500 2.500 0 0 1 15 9v6a2.500 2.500 0 0 1-2.500 2.500h-8A1.500 1.500 0 0 1 3 16V8a1.500 1.500 0 0 1 1.500-1.500zM15 10.500l6-3.500v10l-6-3.500',
  NO = 'M4 4l16 16',
  SCR = 'M4 5h16v11H4zM9 20h6M12 13V8.500M9.800 10.500L12 8.300l2.200 2.200',
  OUT = 'M4 14.500c4.500-4.700 11.500-4.700 16 0l-2.800 2.300-3-1.800v-2.500a9 9 0 0 0-4.400 0V15l-3 1.800z';
const PET =
    'M-7 -52C-33.6 -106 -56 -150 -56 -206A56 56 0 0 1 56 -206C56 -150 33.6 -106 7 -52A8 8 0 0 1 -7 -52Z',
  flower = (box: string) =>
    `<svg viewBox="${box}" aria-hidden="true"><g transform="translate(200 288)"><path transform="rotate(-41)" d="${PET}" fill="#ff5c8a"/><path d="${PET}" fill="#e0246a"/><path transform="rotate(41)" d="${PET}" fill="#ffb26b"/></g></svg>`;
const send = (m: Note) => ask('POST', 'room', { r, h, id, do: 'pass', m }).catch(() => {}),
  first = (n = '') => n.trim().split(/\s+/)[0] || word('them'),
  ini = (n = '') => E((n.match(/[\p{L}\p{N}]/u) || ['?'])[0].toUpperCase()),
  z = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(lang, o);
const at = (t: number): string => {
  const d = new Date(t),
    n = new Date(),
    same = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  return (
    (same(d, n)
      ? word('Today')
      : same(d, new Date(+n + 864e5))
        ? word('Tomorrow')
        : z({ weekday: 'long', day: 'numeric', month: 'long' }).format(d)) +
    ', ' +
    z({ hour: 'numeric', minute: '2-digit' }).format(d)
  );
};
let I: Info | null = null,
  me: MediaStream | null = null,
  screen: MediaStream | null = null,
  pc: RTCPeerConnection | null = null,
  far: MediaStream | null = null,
  no = 0,
  on = false,
  mic = true,
  cam = true,
  them: State = {},
  t0 = 0,
  held: RTCIceCandidateInit[] = [],
  tick: ReturnType<typeof setTimeout> | undefined,
  redo = 0;
const video = (e: HTMLVideoElement | null, s: MediaStream | null) => {
    if (e && e.srcObject !== s) e.srcObject = s;
  },
  vt = () => screen?.getVideoTracks()[0] || (cam ? me?.getVideoTracks()[0] : null) || null,
  at1 = () => (mic ? me?.getAudioTracks()[0] || null : null);
/* before the call */
const lobby = (title: string, sub: string, o: { pre?: boolean; go?: boolean; html?: string } = {}) => {
  root.innerHTML = `<main class="lob"><div class="flo">${flower('0 -10 400 400')}<div class="eye">${o.pre ? '<video autoplay muted playsinline hidden></video>' : ''}<b>${ini(I?.you)}</b></div></div><h1 tabindex="-1">${title}</h1><p>${sub}</p>${o.go ? `<p class="err" role="alert"></p><button class="big" data-a="join">${ic(CAM)}${word('Join')}</button><button class="txt" data-a="look">${word('Check my camera first')}</button>` : o.html || ''}</main>`;
  show();
};
const show = () => {
  const v = $<HTMLVideoElement>('.eye video'),
    t = me?.getVideoTracks().length;
  if (v) {
    v.hidden = !t;
    (v.nextElementSibling as HTMLElement).hidden = !!t;
    video(v, me);
    const b = $('[data-a=look]');
    if (b && t) b.remove();
  }
};
const start = () => {
  clearTimeout(tick);
  if (!I) return;
  if (I.status === 'off')
    return lobby(word('This visit was cancelled'), word('There is nothing to join.'), back());
  if (I.status === 'ask')
    return lobby(
      word('Not confirmed yet'),
      word('{who} still has to say yes to this time.', { who: E(first(I.with)) }),
      back(),
    );
  if (I.over) return lobby(word('This visit is over'), E(at(I.start)), back());
  if (!I.open) {
    lobby(
      word('You are early'),
      `${E(at(I.start))}. ${word('This room opens 15 minutes before. Keep this page open and it lets you in.')}`,
      back(),
    );
    tick = setTimeout(load, Math.min(6e4, Math.max(3e3, I.start - 9e5 - Date.now() + 800)));
    return;
  }
  lobby(
    I.there ? word('{who} is waiting', { who: E(first(I.with)) }) : word('Ready when you are'),
    `${word('{what} with {who}', { what: E(I.kind), who: E(I.with) })}<br>${E(at(I.start))}`,
    { go: true, pre: true },
  );
};
const back = () => ({
  html: I?.back ? `<a class="txt" href="${E(I.back)}">${word('Back to {who}', { who: E(I.with) })}</a>` : '',
});
const load = async () => {
  try {
    I = await ask<Info>('GET', 'room?' + new URLSearchParams({ r, h }));
    document.title = word('{what} with {who}', { what: I.kind, who: I.with });
    start();
  } catch (e) {
    lobby(word('This room is not here'), E((e as Error).message));
  }
};
/** Asks for the camera and microphone. Returns what went wrong, in words. */
const media = async (): Promise<string> => {
  if (me) return '';
  if (!navigator.mediaDevices) return word('A camera only works on a safe https address.');
  for (const c of [
    {
      audio: { echoCancellation: true, noiseSuppression: true },
      video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
    },
    { audio: true },
    { video: true },
  ])
    try {
      me = await navigator.mediaDevices.getUserMedia(c);
      cam = me.getVideoTracks().length > 0;
      mic = me.getAudioTracks().length > 0;
      return '';
    } catch (e) {
      if ((e as Error).name === 'NotAllowedError' && c.video && c.audio) continue;
    }
  cam = mic = false;
  return word(
    'Your browser is not letting us use the camera or microphone. Allow it beside the web address, then try again.',
  );
};
/* in the call */
const call = () => {
  root.innerHTML = `<main class="call"><video class="far" autoplay playsinline></video><div class="veil"><div>${flower('0 0 400 300')}</div><h2 tabindex="-1"></h2><p></p></div><header class="bar"><b>${E(I!.with)}</b><span></span></header><p class="tell" role="status"></p><div class="near"><video autoplay muted playsinline></video><i aria-hidden="true">${ini(I!.you)}</i></div><nav class="dock" aria-label="${word('Call')}"><button data-a="mic"></button><button data-a="cam"></button>${navigator.mediaDevices && 'getDisplayMedia' in navigator.mediaDevices && matchMedia('(hover:hover)').matches ? '<button data-a="scr"></button>' : ''}<button class="out" data-a="out"><i>${ic(OUT)}</i>${word('Leave')}</button></nav></main>`;
  paint();
  has('.veil h2').focus();
};
const paint = () => {
  if (!on) return;
  const v = has('.veil'),
    h2 = has('.veil h2'),
    far1 = has<HTMLVideoElement>('.far'),
    who = first(I?.with),
    live = !!pc && pc.connectionState === 'connected',
    pic = live && !!(them.cam || them.scr);
  v.hidden = pic;
  h2.textContent = live
    ? them.cam === false
      ? word('{who} has the camera off', { who })
      : word('Connecting…')
    : pc
      ? word('Connecting…')
      : word('Waiting for {who}', { who });
  has('.veil p').textContent = live || pc ? '' : word('They join from the link in their booking.');
  far1.classList.toggle('fit', !!them.scr);
  video(far1, far);
  const n = has('.near'),
    own = has<HTMLVideoElement>('.near video'),
    t = vt();
  n.classList.toggle('scr', !!screen);
  own.hidden = !t;
  has('.near i').hidden = !!t;
  video(own, screen || me);
  const b = (k: string, off: boolean, shape: string, text: string) => {
    const e = $(`[data-a=${k}]`);
    if (!e) return;
    e.setAttribute('aria-pressed', String(off));
    e.innerHTML = `<i>${ic(shape)}</i>${text}`;
  };
  b('mic', !mic, mic ? MIC : MIC + NO, mic ? word('Mute') : word('Unmute'));
  b('cam', !cam, cam ? CAM : CAM + NO, cam ? word('Camera') : word('Turn on'));
  b('scr', !!screen, SCR, screen ? word('Stop') : word('Share'));
  has('.tell').textContent = live && them.mic === false ? word('{who} is muted', { who }) : '';
  if (live && !t0) t0 = Date.now();
};
setInterval(() => {
  const e = $('.bar span');
  if (e && t0) {
    const s = Math.floor((Date.now() - t0) / 1e3);
    e.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
  }
}, 1000);
const state = () =>
  send({ st: { mic: mic && !!at1(), cam: cam && !!me?.getVideoTracks().length, scr: !!screen } });
const swap = () => {
  for (const t of pc?.getTransceivers() || [])
    if (t.currentDirection !== 'stopped')
      t.sender.replaceTrack(t.receiver.track.kind === 'video' ? vt() : at1()).catch(() => {});
};
const drop = () => {
  pc?.close();
  pc = null;
  far = null;
  held = [];
  them = {};
};
const make = (n: number): RTCPeerConnection => {
  drop();
  no = n;
  const c = (pc = new RTCPeerConnection({ iceServers: I?.ice || [] }));
  far = new MediaStream();
  c.ontrack = (e) => {
    far?.addTrack(e.track);
    paint();
  };
  c.onicecandidate = (e) => void (e.candidate && send({ n, ice: e.candidate.toJSON() }));
  c.onconnectionstatechange = () => {
    if (c !== pc) return;
    if (c.connectionState === 'connected') {
      redo = 0;
      state();
    } else if (c.connectionState === 'failed') {
      if (I?.role === 'host' && redo++ < 5) void offer();
      else if (redo > 4 && $('.tell')) {
        paint();
        has('.tell').textContent = word(
          'Your two networks did not let you connect. Try mobile data or another Wi-Fi.',
        );
        return;
      }
    }
    paint();
  };
  return c;
};
/* the owner's side always starts, so both sides never call at once */
const offer = async () => {
  const n = Date.now(),
    c = make(n);
  c.addTransceiver(at1() || 'audio', { direction: 'sendrecv' });
  c.addTransceiver(vt() || 'video', { direction: 'sendrecv' });
  await c.setLocalDescription();
  void send({ n, sdp: c.localDescription! });
  paint();
};
const got = async (m: Note) => {
  if (m.st) {
    them = m.st;
    return paint();
  }
  if (m.sdp?.type === 'offer') {
    const c = make(m.n!);
    await c.setRemoteDescription(m.sdp);
    for (const t of c.getTransceivers()) t.direction = 'sendrecv';
    swap();
    for (const x of held.splice(0)) await c.addIceCandidate(x).catch(() => {});
    await c.setLocalDescription();
    void send({ n: m.n!, sdp: c.localDescription! });
  } else if (m.sdp && pc && m.n === no) {
    await pc.setRemoteDescription(m.sdp);
    for (const x of held.splice(0)) await pc.addIceCandidate(x).catch(() => {});
  } else if (m.ice && m.n === no && pc) {
    if (pc.remoteDescription) await pc.addIceCandidate(m.ice).catch(() => {});
    else held.push(m.ice);
  }
  paint();
};
const listen = async () => {
  let bad = 0;
  while (on) {
    try {
      const o = await ask<Heard>('GET', 'wait?' + new URLSearchParams({ r, h, id }));
      bad = 0;
      if (!on) return;
      if (o.gone) {
        const k = await ask<{ there?: boolean }>('POST', 'room', { r, h, id, do: 'join' }).catch(() => null);
        if (!k) {
          end(word('This visit is over'), word('The room has closed.'));
          return;
        }
        if (k.there && I?.role === 'host') void offer();
        continue;
      }
      for (const x of o.l || []) {
        if (x.moved) {
          end(word('Open somewhere else'), word('You joined this room on another screen.'));
          return;
        }
        if (x.hi) {
          if (I?.role === 'host') await offer();
        } else if (x.bye) {
          drop();
          t0 = 0;
          has('.bar span').textContent = '';
          paint();
          has('.veil h2').textContent = word('{who} left', { who: first(I?.with) });
        } else if (x.m) await got(x.m);
      }
    } catch (e) {
      if (++bad > 1 && $('.tell')) has('.tell').textContent = (e as Error).message;
      await new Promise((k) => setTimeout(k, Math.min(8e3, bad * 1200)));
    }
  }
};
const quit = () => {
    on = false;
    drop();
    t0 = 0;
    for (const s of [me, screen]) s?.getTracks().forEach((t) => t.stop());
    me = screen = null;
    mic = cam = true;
  },
  end = (t: string, s: string) => {
    quit();
    lobby(t, s, {
      html: '<button class="big" data-a="again">' + word('Join again') + '</button>' + back().html,
    });
    has('h1').focus();
  };
const A: Record<string, (b: HTMLButtonElement) => unknown> = {
  async look(b) {
    b.disabled = true;
    const x = await media();
    b.disabled = false;
    has('.err').textContent = x;
    show();
  },
  async join(b) {
    if (b.disabled) return;
    b.disabled = true;
    const x = await media();
    if (x && !b.dataset.sure) {
      b.disabled = false;
      b.dataset.sure = '1';
      b.textContent = word('Join without camera');
      has('.err').textContent = x;
      return;
    }
    try {
      I = await ask<Info>('GET', 'room?' + new URLSearchParams({ r, h }));
      if (!I.open) return start();
      const o = await ask<{ there?: boolean }>('POST', 'room', { r, h, id, do: 'join' });
      on = true;
      redo = 0;
      call();
      void listen();
      if (o.there && I.role === 'host') void offer();
    } catch (e) {
      b.disabled = false;
      has('.err').textContent = (e as Error).message;
    }
  },
  mic() {
    if (!me?.getAudioTracks().length) {
      has('.tell').textContent = word('No microphone is allowed for this page.');
      return;
    }
    mic = !mic;
    swap();
    paint();
    state();
  },
  cam() {
    if (!me?.getVideoTracks().length) {
      has('.tell').textContent = word('No camera is allowed for this page.');
      return;
    }
    cam = !cam;
    me.getVideoTracks()[0]!.enabled = cam;
    swap();
    paint();
    state();
  },
  async scr() {
    if (screen) {
      screen.getTracks().forEach((t) => t.stop());
      screen = null;
    } else
      try {
        screen = await navigator.mediaDevices.getDisplayMedia({ video: true });
        screen.getVideoTracks()[0]!.onended = () => {
          screen = null;
          swap();
          paint();
          state();
        };
      } catch {
        return;
      }
    swap();
    paint();
    state();
  },
  out() {
    ask('POST', 'room', { r, h, id, do: 'leave' }).catch(() => {});
    end(word('You left the call'), word('You can go back in while the room is open.'));
  },
  again() {
    void load();
  },
};
root.addEventListener('click', (e) => {
  const b = (e.target as Element).closest<HTMLButtonElement>('[data-a]');
  if (b) void A[b.dataset.a!]?.(b);
});
addEventListener('pagehide', () => {
  if (on)
    navigator.sendBeacon(
      '/api/cal/room',
      new Blob([JSON.stringify({ r, h, id, do: 'leave' })], { type: 'application/json' }),
    );
});
addEventListener('pageshow', (e) => {
  if (e.persisted) location.reload();
});
void speak().then(load);
