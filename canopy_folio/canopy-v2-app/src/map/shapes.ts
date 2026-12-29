/* Where each dot stands, in six shapes. Every number is between -1 and 1; the camera does the rest. */
export type P = [x: number, y: number, z: number];
export type Shape = 'sphere' | 'spiral' | 'cube' | 'fan' | 'web' | 'layers';
type D = { g: string; y?: number };

const TURN = Math.PI * (3 - Math.sqrt(5));
/** Evenly over a ball. Groups come one after another, so each has a band of its own. */
export const sphere = (l: D[]): P[] =>
  l.map((_, i) => {
    const y = l.length < 2 ? 0 : (1 - (2 * (i + 0.5)) / l.length) * 0.94;
    const r = Math.sqrt(1 - y * y);
    return [Math.cos(i * TURN) * r, y, Math.sin(i * TURN) * r];
  });
/** The same, pushed out onto the sides of a box. */
export const cube = (l: D[]): P[] =>
  sphere(l).map(([x, y, z]) => {
    const m = Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) || 1;
    return [(x / m) * 0.74, (y / m) * 0.74, (z / m) * 0.74];
  });
/** Two strands that climb: the oldest at the bottom, what has no year at the end. */
export const spiral = (l: D[]): P[] => {
  const o = l.map((_, i) => i).sort((a, b) => (l[a]!.y || 9999) - (l[b]!.y || 9999) || a - b);
  const out: P[] = [];
  const turns = Math.max(1.2, Math.min(3.2, l.length / 13));
  o.forEach((i, k) => {
    const t = l.length < 2 ? 0.5 : k / (l.length - 1);
    const a = t * turns * 2 * Math.PI + (k % 2 ? Math.PI : 0);
    out[i] = [Math.cos(a) * 0.62, 0.98 - t * 1.96, Math.sin(a) * 0.62];
  });
  return out;
};
/** Rows of seats, all facing the visitor. */
export const fan = (l: D[]): P[] => {
  const rows = Math.max(1, Math.min(6, Math.ceil(l.length / 11)));
  /* a longer row has more seats */
  const w = Array.from({ length: rows }, (_, r) => 0.5 + r * 0.27);
  const all = w.reduce((a, b) => a + b, 0);
  const out: P[] = [];
  let k = 0;
  w.forEach((q, r) => {
    const n = r === rows - 1 ? l.length - k : Math.round((l.length * q) / all);
    const R = rows === 1 ? 0.9 : 0.55 + (r / (rows - 1)) * 0.62;
    for (let j = 0; j < n; j++) {
      const a = (n === 1 ? 0.5 : j / (n - 1)) * 2.5 - 1.25;
      out[k++] = [Math.sin(a) * R * 0.98, 0.62 - Math.cos(a) * R * 1.28, -r * 0.12];
    }
  });
  return out;
};
/** One floor for each group. */
export const layers = (l: D[], order: string[], gap: number): P[] => {
  const g = order.filter((k) => l.some((d) => d.g === k));
  const seat: Record<string, number> = {};
  return l.map((d) => {
    const n = l.filter((x) => x.g === d.g).length;
    const i = (seat[d.g] = (seat[d.g] ?? -1) + 1);
    const side = Math.ceil(Math.sqrt(n));
    const lines = Math.ceil(n / side);
    const inRow = Math.floor(i / side) === lines - 1 ? n - side * (lines - 1) : side;
    const x = ((i % side) + 0.5) / inRow;
    const z = (Math.floor(i / side) + 0.5) / lines;
    return [
      (x * 2 - 1) * 0.92,
      (g.indexOf(d.g) - (g.length - 1) / 2) * ((gap * 2) / Math.max(1, g.length - 1)),
      (z * 2 - 1) * 0.9,
    ];
  });
};
/** Dots push each other away and links pull them together, like springs. A dot somebody moved stays where it was put. */
export const web = (l: D[], ties: [number, number, number][]) => {
  const at: P[] = sphere(l).map(([x, y]) => [x, y, 0]);
  const v = l.map(() => [0, 0] as [number, number]);
  const pin = new Set<number>();
  let heat = 1;
  const step = (held = -1): boolean => {
    if (heat < 0.02 && held < 0) return false;
    const n = l.length;
    const far = 0.015 * Math.min(1, 30 / n);
    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        let x = at[i]![0] - at[j]![0];
        let y = at[i]![1] - at[j]![1];
        if (!x && !y) {
          x = 0.01 * (i + 1);
          y = 0.01;
        }
        const q = Math.max(0.004, x * x + y * y);
        const f = (far / q) * 0.05;
        v[i]![0] += x * f;
        v[i]![1] += y * f;
        v[j]![0] -= x * f;
        v[j]![1] -= y * f;
      }
      /* back to the middle, but not onto the portrait */
      const [x, y] = at[i]!;
      const r = Math.hypot(x, y) || 0.01;
      const f = (r - 0.62) * (r < 0.34 ? 0.06 : r > 0.95 ? 0.05 : 0.016);
      v[i]![0] -= (x / r) * f;
      v[i]![1] -= (y / r) * f;
    }
    for (const [a, b, w] of ties) {
      const x = at[b]![0] - at[a]![0];
      const y = at[b]![1] - at[a]![1];
      const r = Math.hypot(x, y) || 0.01;
      const f = ((r - 0.26) / r) * 0.012 * Math.min(3, w);
      v[a]![0] += x * f;
      v[a]![1] += y * f;
      v[b]![0] -= x * f;
      v[b]![1] -= y * f;
    }
    for (let i = 0; i < n; i++) {
      if (i !== held && !pin.has(i)) {
        at[i]![0] = Math.max(-1.12, Math.min(1.12, at[i]![0] + v[i]![0] * heat));
        at[i]![1] = Math.max(-1.08, Math.min(1.08, at[i]![1] + v[i]![1] * heat));
      }
      v[i]![0] *= 0.8;
      v[i]![1] *= 0.8;
    }
    heat = held >= 0 ? Math.max(heat, 0.4) : heat * 0.99;
    return true;
  };
  return {
    at,
    step,
    move(i: number, x: number, y: number) {
      pin.add(i);
      at[i]![0] += x;
      at[i]![1] += y;
      heat = Math.max(heat, 0.5);
    },
    shake() {
      pin.clear();
      heat = 1;
      at.forEach((p, i) => {
        p[0] += Math.cos(i * 7) * 0.08;
        p[1] += Math.sin(i * 5) * 0.08;
      });
    },
  };
};
