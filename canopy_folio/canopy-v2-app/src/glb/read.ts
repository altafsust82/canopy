/* Opens a GLB file: every shape at its place, with its colour and picture. Only what a page needs. */
export type Shape = {
  at: Float32Array;
  up: Float32Array;
  uv?: Float32Array;
  tint?: Float32Array;
  i?: Uint32Array;
  colour: [number, number, number, number];
  metal: number;
  rough: number;
  pic?: number;
  both: boolean;
  flat: boolean;
};
export type Model = { shapes: Shape[]; pics: Blob[]; low: number[]; high: number[] };
type M = number[];
const ONE: M = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1];
export const mul = (a: M, b: M): M => {
  const o = new Array<number>(16);
  for (let c = 0; c < 4; c++)
    for (let r = 0; r < 4; r++)
      o[c * 4 + r] =
        a[r]! * b[c * 4]! +
        a[4 + r]! * b[c * 4 + 1]! +
        a[8 + r]! * b[c * 4 + 2]! +
        a[12 + r]! * b[c * 4 + 3]!;
  return o;
};
const place = (n: any): M => {
  if (Array.isArray(n.matrix) && n.matrix.length === 16) return n.matrix.map(Number);
  const [x, y, z, w] = n.rotation || [0, 0, 0, 1];
  const [a, b, c] = n.scale || [1, 1, 1];
  const [p, q, r] = n.translation || [0, 0, 0];
  return [
    ...[(1 - 2 * (y * y + z * z)) * a, 2 * (x * y + z * w) * a, 2 * (x * z - y * w) * a, 0],
    ...[2 * (x * y - z * w) * b, (1 - 2 * (x * x + z * z)) * b, 2 * (y * z + x * w) * b, 0],
    ...[2 * (x * z + y * w) * c, 2 * (y * z - x * w) * c, (1 - 2 * (x * x + y * y)) * c, 0],
    ...[p, q, r, 1],
  ];
};
const SIZE: Record<string, number> = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
const KIND: Record<
  number,
  [number, number, 'getInt8' | 'getUint8' | 'getInt16' | 'getUint16' | 'getUint32' | 'getFloat32']
> = {
  5120: [1, 127, 'getInt8'],
  5121: [1, 255, 'getUint8'],
  5122: [2, 32767, 'getInt16'],
  5123: [2, 65535, 'getUint16'],
  5125: [4, 1, 'getUint32'],
  5126: [4, 1, 'getFloat32'],
};

export const open = (file: ArrayBuffer): Model => {
  const v = new DataView(file);
  const n = v.getUint32(12, true);
  const d = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 20, n)));
  const bin = 20 + n + 8;
  const all = (i: number): { a: Float32Array; k: number } => {
    const x = d.accessors[i];
    const k = SIZE[x.type]!;
    const [size, top, get] = KIND[x.componentType]!;
    const w = d.bufferViews[x.bufferView];
    const from = bin + (w.byteOffset || 0) + (x.byteOffset || 0);
    const step = w.byteStride || size * k;
    const a = new Float32Array(x.count * k);
    for (let r = 0, o = 0; r < x.count; r++)
      for (let c = 0; c < k; c++) {
        const n = v[get](from + r * step + c * size, true);
        a[o++] = x.normalized ? Math.max(n / top, -1) : n;
      }
    return { a, k };
  };
  const shapes: Shape[] = [];
  const low = [1e9, 1e9, 1e9];
  const high = [-1e9, -1e9, -1e9];
  const mesh = (i: number, m: M) => {
    for (const p of d.meshes[i].primitives) {
      if ((p.mode ?? 4) !== 4 || p.attributes?.POSITION === undefined) continue;
      const at = all(p.attributes.POSITION).a;
      let i: Uint32Array | undefined =
        p.indices === undefined ? undefined : Uint32Array.from(all(p.indices).a);
      for (let q = 0; q < at.length; q += 3) {
        const [x, y, z] = [at[q]!, at[q + 1]!, at[q + 2]!];
        for (let c = 0; c < 3; c++) {
          const n = m[c]! * x + m[4 + c]! * y + m[8 + c]! * z + m[12 + c]!;
          at[q + c] = n;
          if (n < low[c]!) low[c] = n;
          if (n > high[c]!) high[c] = n;
        }
      }
      let up: Float32Array;
      if (p.attributes.NORMAL !== undefined) {
        up = all(p.attributes.NORMAL).a;
        for (let q = 0; q < up.length; q += 3) {
          const [x, y, z] = [up[q]!, up[q + 1]!, up[q + 2]!];
          for (let c = 0; c < 3; c++) up[q + c] = m[c]! * x + m[4 + c]! * y + m[8 + c]! * z;
        }
      } else {
        /* no directions in the file: they are worked out from the sides */
        up = new Float32Array(at.length);
        const n = i ? i.length : at.length / 3;
        for (let q = 0; q < n; q += 3) {
          const [a, b, c] = [0, 1, 2].map((k) => 3 * (i ? i[q + k]! : q + k)) as [number, number, number];
          const e = [0, 1, 2].map((k) => at[b + k]! - at[a + k]!) as [number, number, number];
          const f = [0, 1, 2].map((k) => at[c + k]! - at[a + k]!) as [number, number, number];
          const o = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]];
          for (const w of [a, b, c]) for (let k = 0; k < 3; k++) up[w + k] = up[w + k]! + o[k]!;
        }
      }
      if (i && !i.length) i = undefined;
      const mat = d.materials?.[p.material] || {};
      const pbr = mat.pbrMetallicRoughness || {};
      const tex = pbr.baseColorTexture;
      const uv = tex && p.attributes[`TEXCOORD_${tex.texCoord || 0}`];
      const tc = p.attributes.COLOR_0;
      let tint: Float32Array | undefined;
      if (tc !== undefined) {
        const { a, k } = all(tc);
        tint = k === 3 ? a : a.filter((_, n) => n % 4 !== 3);
      }
      shapes.push({
        ...{ at, up, i, tint, uv: uv === undefined ? undefined : all(uv).a },
        colour: pbr.baseColorFactor || [1, 1, 1, 1],
        metal: pbr.metallicFactor ?? (pbr.metallicRoughnessTexture ? 0 : 1),
        rough: pbr.roughnessFactor ?? 1,
        pic: uv === undefined ? undefined : d.textures?.[tex.index]?.source,
        both: !!mat.doubleSided,
        flat: !!mat.extensions?.KHR_materials_unlit,
      });
    }
  };
  const seen = new Set<number>();
  const walk = (i: number, m: M) => {
    const n = d.nodes?.[i];
    if (!n || seen.has(i)) return;
    seen.add(i);
    const w = mul(m, place(n));
    if (n.mesh !== undefined) mesh(n.mesh, w);
    for (const c of n.children || []) walk(c, w);
  };
  const top = d.scenes?.[d.scene || 0]?.nodes;
  if (top) for (const i of top) walk(i, ONE);
  else (d.nodes || []).forEach((_: unknown, i: number) => walk(i, ONE));
  if (!shapes.length) throw Error('empty');
  const pics = (d.images || []).map((x: any) => {
    const w = d.bufferViews[x.bufferView];
    return new Blob([new Uint8Array(file, bin + (w.byteOffset || 0), w.byteLength)], { type: x.mimeType });
  });
  return { shapes, pics, low, high };
};
