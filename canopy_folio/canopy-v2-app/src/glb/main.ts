/* Shows one 3D model on a page: drag to turn it, two buttons to come closer. No library and no other website. */
import { mul, open, type Model } from './read.ts';

const VERT = `attribute vec3 a,n,t;attribute vec2 u;uniform mat4 m;uniform mat4 r;varying vec3 N,T,P;varying vec2 U;
void main(){vec4 p=r*vec4(a,1.);P=p.xyz;N=mat3(r)*n;T=t;U=u;gl_Position=m*vec4(a,1.);}`;
const FRAG = `precision mediump float;varying vec3 N,T,P;varying vec2 U;uniform vec4 c;uniform sampler2D s;uniform float h,f,g,k;uniform vec3 e;
void main(){vec4 b=c;if(h>.5){vec4 q=texture2D(s,U);b*=vec4(pow(q.rgb,vec3(2.2)),q.a);}b.rgb*=T;if(b.a<.05)discard;
vec3 o=b.rgb;if(f<.5){vec3 n=normalize(gl_FrontFacing?N:-N),v=normalize(e-P),l=normalize(vec3(.5,.9,.7)),l2=normalize(vec3(-.8,.2,.4));
float d=max(dot(n,l),0.),d2=max(dot(n,l2),0.),sky=.5+.5*n.y;vec3 hv=normalize(l+v);float sh=mix(90.,6.,g);
float sp=pow(max(dot(n,hv),0.),sh)*mix(.9,.06,g);float fr=pow(1.-max(dot(n,v),0.),4.);vec3 f0=mix(vec3(.04),b.rgb,k);
o=b.rgb*mix(1.,.45,k)*(mix(vec3(.30,.27,.27),vec3(.62,.64,.68),sky)+d*vec3(1.02,.98,.92)*.78+d2*.16)+sp*mix(vec3(1.),b.rgb,k)+f0*fr*.6+k*b.rgb*pow(sky,3.)*.45;}
gl_FragColor=vec4(pow(clamp(o,0.,1.),vec3(1./2.2))*b.a,b.a);}`;

const show = async (box: HTMLElement, url: string, name: string): Promise<void> => {
  const r = await fetch(url);
  if (!r.ok) throw Error('gone');
  const M: Model = open(await r.arrayBuffer());
  const c = document.createElement('canvas');
  c.tabIndex = 0;
  c.setAttribute('role', 'img');
  c.setAttribute(
    'aria-label',
    `${name}, in 3D. Turn it with the arrow keys. Plus and minus come closer and go back.`,
  );
  const gl = c.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true });
  if (!gl || !gl.getExtension('OES_element_index_uint')) throw Error('none');
  const part = (k: number, t: string) => {
    const s = gl.createShader(k)!;
    gl.shaderSource(s, t);
    gl.compileShader(s);
    return s;
  };
  const pr = gl.createProgram()!;
  gl.attachShader(pr, part(gl.VERTEX_SHADER, VERT));
  gl.attachShader(pr, part(gl.FRAGMENT_SHADER, FRAG));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) throw Error('none');
  gl.useProgram(pr);
  const at = (n: string) => gl.getAttribLocation(pr, n);
  const un = (n: string) => gl.getUniformLocation(pr, n);
  const L = { a: at('a'), n: at('n'), t: at('t'), u: at('u') };
  const V = Object.fromEntries(['m', 'r', 'c', 'h', 'f', 'g', 'k', 'e'].map((n) => [n, un(n)]));
  const put = (d: BufferSource, k: number = gl.ARRAY_BUFFER) => {
    const b = gl.createBuffer()!;
    gl.bindBuffer(k, b);
    gl.bufferData(k, d, gl.STATIC_DRAW);
    return b;
  };
  const big = gl.getParameter(gl.MAX_TEXTURE_SIZE) as number;
  const tex = await Promise.all(
    M.pics.map(async (p) => {
      const im = await createImageBitmap(p).catch(() => null);
      if (!im) return null;
      /* sides of 2, 4, 8 … so it stays calm when it is small */
      const side = (n: number) => Math.min(2 ** Math.round(Math.log2(n)), big, 2048);
      const k = document.createElement('canvas');
      k.width = side(im.width);
      k.height = side(im.height);
      k.getContext('2d')!.drawImage(im, 0, 0, k.width, k.height);
      const t = gl.createTexture()!;
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, k);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
      return t;
    }),
  );
  const parts = M.shapes
    .map((s) => ({
      s,
      a: put(s.at as BufferSource),
      n: put(s.up as BufferSource),
      t: s.tint && put(s.tint as BufferSource),
      u: s.uv && put(s.uv as BufferSource),
      i: s.i && put(s.i as BufferSource, gl.ELEMENT_ARRAY_BUFFER),
      many: s.i ? s.i.length : s.at.length / 3,
    }))
    .sort((x, y) => y.s.colour[3] - x.s.colour[3]);
  const mid = [0, 1, 2].map((k) => (M.low[k]! + M.high[k]!) / 2);
  const wide = Math.hypot(...[0, 1, 2].map((k) => M.high[k]! - M.low[k]!)) / 2 || 1;
  gl.enable(gl.DEPTH_TEST);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  let yaw = -0.6;
  let tilt = 0.28;
  let far = 3.1;
  let spin =
    !matchMedia('(prefers-reduced-motion:reduce)').matches &&
    !document.documentElement.classList.contains('calm');
  let want = 0;
  let last = 0;
  const draw = (now: number) => {
    want = 0;
    if (!c.isConnected) return gl.getExtension('WEBGL_lose_context')?.loseContext();
    if (spin) yaw += Math.min(now - last, 60) * 0.0005;
    last = now;
    const k = Math.min(devicePixelRatio || 1, 2);
    const [w, h] = [Math.round(c.clientWidth * k), Math.round(c.clientHeight * k)];
    if (c.width !== w || c.height !== h) [c.width, c.height] = [w, h];
    gl.viewport(0, 0, w, h);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    const [cy, sy, cx, sx] = [Math.cos(yaw), Math.sin(yaw), Math.cos(tilt), Math.sin(tilt)];
    const z = 1 / wide;
    const move = [z, 0, 0, 0, 0, z, 0, 0, 0, 0, z, 0, -mid[0]! * z, -mid[1]! * z, -mid[2]! * z, 1];
    const turn = mul(
      [1, 0, 0, 0, 0, cx, sx, 0, 0, -sx, cx, 0, 0, 0, 0, 1],
      [cy, 0, -sy, 0, 0, 1, 0, 0, sy, 0, cy, 0, 0, 0, 0, 1],
    );
    const R = mul(turn, move);
    const f = 2.4 / Math.max(1, h / w);
    const [n0, f0] = [0.05, 20];
    const P = [
      f * Math.min(1, h / w),
      0,
      0,
      0,
      0,
      f,
      0,
      0,
      0,
      0,
      (f0 + n0) / (n0 - f0),
      -1,
      0,
      0,
      (2 * f0 * n0) / (n0 - f0),
      0,
    ];
    const W = mul(P, mul([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, -far, 1], R));
    gl.uniformMatrix4fv(V.m!, false, W);
    gl.uniformMatrix4fv(V.r!, false, R);
    gl.uniform3f(V.e!, 0, 0, far);
    for (const q of parts) {
      const set = (l: number, b: WebGLBuffer | undefined, n: number, or: number) => {
        if (l < 0) return;
        if (!b) {
          gl.disableVertexAttribArray(l);
          gl.vertexAttrib3f(l, or, or, or);
          return;
        }
        gl.bindBuffer(gl.ARRAY_BUFFER, b);
        gl.enableVertexAttribArray(l);
        gl.vertexAttribPointer(l, n, gl.FLOAT, false, 0, 0);
      };
      set(L.a, q.a, 3, 0);
      set(L.n, q.n, 3, 0);
      set(L.t, q.t || undefined, 3, 1);
      set(L.u, q.u || undefined, 2, 0);
      const t = q.s.pic === undefined ? null : tex[q.s.pic];
      if (t) gl.bindTexture(gl.TEXTURE_2D, t);
      gl.uniform4fv(V.c!, q.s.colour);
      gl.uniform1f(V.h!, t ? 1 : 0);
      gl.uniform1f(V.f!, q.s.flat ? 1 : 0);
      gl.uniform1f(V.g!, q.s.rough);
      gl.uniform1f(V.k!, q.s.metal);
      if (q.i) {
        gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, q.i);
        gl.drawElements(gl.TRIANGLES, q.many, gl.UNSIGNED_INT, 0);
      } else gl.drawArrays(gl.TRIANGLES, 0, q.many);
    }
    if (spin) ask();
  };
  const ask = () => {
    want ||= requestAnimationFrame(draw);
  };
  const near = (k: number) => {
    far = Math.max(1.5, Math.min(6, far * k));
    ask();
  };
  const by = (x: number, y: number) => {
    spin = false;
    yaw += x;
    tilt = Math.max(-1.5, Math.min(1.5, tilt + y));
    ask();
  };
  const held = new Map<number, [number, number]>();
  c.onpointerdown = (e) => {
    held.set(e.pointerId, [e.clientX, e.clientY]);
    c.setPointerCapture(e.pointerId);
    spin = false;
  };
  c.onpointermove = (e) => {
    const was = held.get(e.pointerId);
    if (!was) return;
    if (held.size === 2) {
      const o = [...held].find(([k]) => k !== e.pointerId)![1];
      const d = (p: [number, number]) => Math.hypot(p[0] - o[0], p[1] - o[1]) || 1;
      near(d(was) / d([e.clientX, e.clientY]));
    } else by((e.clientX - was[0]) * 0.009, (e.clientY - was[1]) * 0.009);
    held.set(e.pointerId, [e.clientX, e.clientY]);
  };
  c.onpointerup = c.onpointercancel = (e) => held.delete(e.pointerId);
  c.onkeydown = (e) => {
    const m: Record<string, () => void> = {
      ArrowLeft: () => by(-0.2, 0),
      ArrowRight: () => by(0.2, 0),
      ArrowUp: () => by(0, -0.15),
      ArrowDown: () => by(0, 0.15),
      '+': () => near(0.85),
      '=': () => near(0.85),
      '-': () => near(1.18),
    };
    if (!m[e.key]) return;
    e.preventDefault();
    m[e.key]!();
  };
  const word = document.createElement('p');
  word.textContent = name;
  const z = document.createElement('div');
  z.className = 'y3z';
  for (const [t, l, k] of [
    ['+', 'Closer', 0.8],
    ['−', 'Further away', 1.25],
  ] as const) {
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = t;
    b.setAttribute('aria-label', l);
    b.onclick = () => near(k);
    z.append(b);
  }
  box.replaceChildren(c, word, z);
  new ResizeObserver(ask).observe(c);
  last = performance.now();
  ask();
  c.focus({ preventScroll: true });
};
(globalThis as unknown as { CanopyGlb: typeof show }).CanopyGlb = show;
