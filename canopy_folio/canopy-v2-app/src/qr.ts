/* QR codes with the strongest error correction (level H), so the petals in the middle do not stop them scanning.
   Sizes 1 to 10, which is plenty for an address. */

/** Rows of squares: 1 is dark, 0 is light. */
export type Grid = number[][];

/** For each size: check bytes in a block, and how many blocks. */
const CHECK = [17, 28, 22, 16, 22, 28, 26, 26, 24, 28];
const BLOCKS = [1, 1, 2, 4, 4, 4, 5, 6, 8, 8];
const LARGEST = 10;

/* Multiplication in the number field QR codes use, with tables of powers and logarithms. */
const POWER: number[] = [];
const LOG: number[] = [];
for (let i = 0, x = 1; i < 255; i++) {
  POWER[i] = x;
  LOG[x] = i;
  x <<= 1;
  if (x & 256) x ^= 285;
}
const times = (a: number, b: number): number => (a && b ? POWER[(LOG[a]! + LOG[b]!) % 255]! : 0);

/** How many bytes fit in a size, check bytes included. */
const room = (size: number): number => {
  let bits = (16 * size + 128) * size + 64;
  if (size > 1) {
    const a = Math.floor(size / 7) + 2;
    bits -= (25 * a - 10) * a - 55;
    if (size > 6) bits -= 36;
  }
  return bits >> 3;
};
const forText = (size: number): number => room(size) - CHECK[size - 1]! * BLOCKS[size - 1]!;

/** The text as bytes, with its header in front and filler behind. */
const packed = (text: Uint8Array, size: number): number[] => {
  const space = forText(size);
  const bits: number[] = [];
  const put = (x: number, n: number) => {
    for (let i = n - 1; i >= 0; i--) bits.push((x >> i) & 1);
  };
  put(4, 4); // "what follows is bytes"
  put(text.length, size < 10 ? 8 : 16);
  text.forEach((b) => put(b, 8));
  put(0, Math.min(4, space * 8 - bits.length));
  while (bits.length % 8) bits.push(0);

  const bytes: number[] = [];
  for (let i = 0; i < bits.length; i += 8) bytes.push(parseInt(bits.slice(i, i + 8).join(''), 2));
  for (let filler = 236; bytes.length < space; filler ^= 253) bytes.push(filler);
  return bytes;
};

/** Cuts the bytes into blocks, adds check bytes to each, and weaves the blocks together. */
const protect = (bytes: number[], size: number): number[] => {
  const check = CHECK[size - 1]!;
  const count = BLOCKS[size - 1]!;
  const total = room(size);
  const short = count - (total % count); // the first blocks are one byte shorter
  const length = Math.floor(total / count);

  let divisor = [1];
  for (let i = 0; i < check; i++) {
    const next = Array<number>(divisor.length + 1).fill(0);
    divisor.forEach((c, j) => {
      next[j]! ^= c;
      next[j + 1]! ^= times(c, POWER[i]!);
    });
    divisor = next;
  }
  divisor = divisor.slice(1);

  const blocks: { data: number[]; rest: number[] }[] = [];
  for (let i = 0, at = 0; i < count; i++) {
    const n = length - check + (i < short ? 0 : 1);
    const data = bytes.slice(at, at + n);
    at += n;
    const rest = Array<number>(check).fill(0);
    for (const b of data) {
      const factor = b ^ rest.shift()!;
      rest.push(0);
      divisor.forEach((c, j) => (rest[j]! ^= times(c, factor)));
    }
    blocks.push({ data, rest });
  }

  const out: number[] = [];
  for (let i = 0; i <= length - check; i++)
    for (const b of blocks) if (i < b.data.length) out.push(b.data[i]!);
  for (let i = 0; i < check; i++) for (const b of blocks) out.push(b.rest[i]!);
  return out;
};

/** The eight standard patterns that break up large areas of one colour. */
const MASKS: ((x: number, y: number) => number)[] = [
  (x, y) => (x + y) % 2,
  (_, y) => y % 2,
  (x) => x % 3,
  (x, y) => (x + y) % 3,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2,
  (x, y) => ((x * y) % 2) + ((x * y) % 3),
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2,
];

/** How hard a grid is to scan: long runs, solid squares, look-alikes of the corner eyes, too dark or too light. */
const cost = (grid: Grid): number => {
  const n = grid.length;
  let sum = 0;
  let dark = 0;
  const line = (l: number[]) => {
    let run = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && l[i] === l[i - 1]) run++;
      else {
        if (run > 4) sum += run - 2;
        run = 1;
      }
    }
    const s = l.join('');
    for (const eye of ['10111010000', '00001011101'])
      for (let a = s.indexOf(eye); a >= 0; a = s.indexOf(eye, a + 1)) sum += 40;
  };
  for (let y = 0; y < n; y++) {
    line(grid[y]!);
    line(grid.map((row) => row[y]!));
  }
  for (let y = 0; y < n; y++)
    for (let x = 0; x < n; x++) {
      const v = grid[y]![x]!;
      dark += v;
      if (x && y && v === grid[y - 1]![x] && v === grid[y]![x - 1] && v === grid[y - 1]![x - 1]) sum += 3;
    }
  return sum + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
};

/** The code for a text, or null when the text is too long. */
export const CanopyQR = (text: string): Grid | null => {
  const bytes = new TextEncoder().encode(text);
  let size = 1;
  while (size <= LARGEST && forText(size) < bytes.length + (size < 10 ? 2 : 3)) size++;
  if (size > LARGEST) return null;
  const stream = protect(packed(bytes, size), size);

  const n = size * 4 + 17;
  const grid: Grid = Array.from({ length: n }, () => Array<number>(n).fill(0));
  const fixed = Array.from({ length: n }, () => Array<boolean>(n).fill(false));
  const set = (x: number, y: number, on: boolean | number) => {
    grid[y]![x] = on ? 1 : 0;
    fixed[y]![x] = true;
  };

  // the dotted lines
  for (let i = 0; i < n; i++) {
    set(6, i, i % 2 === 0);
    set(i, 6, i % 2 === 0);
  }

  // the three eyes
  const eye = (cx: number, cy: number) => {
    for (let dy = -4; dy <= 4; dy++)
      for (let dx = -4; dx <= 4; dx++) {
        const x = cx + dx;
        const y = cy + dy;
        const ring = Math.max(Math.abs(dx), Math.abs(dy));
        if (x >= 0 && y >= 0 && x < n && y < n) set(x, y, ring !== 2 && ring !== 4);
      }
  };
  eye(3, 3);
  eye(n - 4, 3);
  eye(3, n - 4);

  // the small squares that keep larger codes straight
  if (size > 1) {
    const count = Math.floor(size / 7) + 2;
    const gap = Math.ceil((size * 4 + 4) / (count * 2 - 2)) * 2;
    const spots = [6];
    for (let q = n - 7; spots.length < count; q -= gap) spots.splice(1, 0, q);
    const last = count - 1;
    spots.forEach((a, i) =>
      spots.forEach((b, j) => {
        if ((i === 0 && j === 0) || (i === 0 && j === last) || (i === last && j === 0)) return; // an eye is there
        for (let dy = -2; dy <= 2; dy++)
          for (let dx = -2; dx <= 2; dx++) set(a + dx, b + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
      }),
    );
  }

  // which pattern and which strength: written twice beside the eyes
  const label = (mask: number) => {
    const d = (2 << 3) | mask;
    let r = d;
    for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >> 9) * 1335);
    const code = ((d << 10) | r) ^ 21522;
    const bit = (i: number) => (code >> i) & 1;
    for (let i = 0; i <= 5; i++) set(8, i, bit(i));
    set(8, 7, bit(6));
    set(8, 8, bit(7));
    set(7, 8, bit(8));
    for (let i = 9; i < 15; i++) set(14 - i, 8, bit(i));
    for (let i = 0; i < 8; i++) set(n - 1 - i, 8, bit(i));
    for (let i = 8; i < 15; i++) set(8, n - 15 + i, bit(i));
    set(8, n - 8, 1);
  };
  label(0);

  // from size 7 the size itself is written too
  if (size > 6) {
    let r = size;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >> 11) * 7973);
    const code = (size << 12) | r;
    for (let i = 0; i < 18; i++) {
      const a = n - 11 + (i % 3);
      const b = Math.floor(i / 3);
      set(a, b, (code >> i) & 1);
      set(b, a, (code >> i) & 1);
    }
  }

  // the text itself, two columns at a time, up and down from the right
  let at = 0;
  for (let right = n - 1; right > 0; right -= 2) {
    if (right === 6) right = 5;
    for (let q = 0; q < n; q++)
      for (let j = 0; j < 2; j++) {
        const x = right - j;
        const y = ((right + 1) & 2) === 0 ? n - 1 - q : q;
        if (!fixed[y]![x] && at < stream.length * 8) {
          grid[y]![x] = (stream[at >> 3]! >> (7 - (at & 7))) & 1;
          at++;
        }
      }
  }

  // try all eight patterns and keep the one that scans best. Applying a pattern twice removes it.
  const flip = (mask: number) => {
    for (let y = 0; y < n; y++)
      for (let x = 0; x < n; x++) if (!fixed[y]![x] && MASKS[mask]!(x, y) === 0) grid[y]![x]! ^= 1;
  };
  let best = 0;
  let least = Infinity;
  for (let m = 0; m < MASKS.length; m++) {
    flip(m);
    label(m);
    const c = cost(grid);
    if (c < least) {
      least = c;
      best = m;
    }
    flip(m);
  }
  flip(best);
  label(best);
  return grid;
};
