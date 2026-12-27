// Everything somebody has here, as one ZIP that opens without Canopy.
import zlib from 'node:zlib';
export const zip = (files: [name: string, body: string | Buffer][]): Buffer => {
  const l: Buffer[] = [];
  const c: Buffer[] = [];
  let at = 0;
  const d = new Date();
  const time = (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1);
  const date = ((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate();
  for (const [n, b0] of files) {
    const b = Buffer.isBuffer(b0) ? b0 : Buffer.from(b0);
    const name = Buffer.from(n);
    const z = /\.(jpg|webp|woff2|pdf|mp3|m4a)$/.test(n) ? b : zlib.deflateRawSync(b);
    const m = z === b ? 0 : 8;
    const crc = zlib.crc32(b);
    const h = Buffer.alloc(30);
    h.writeUInt32LE(0x04034b50, 0);
    h.writeUInt16LE(20, 4);
    h.writeUInt16LE(0x800, 6);
    h.writeUInt16LE(m, 8);
    h.writeUInt16LE(time, 10);
    h.writeUInt16LE(date, 12);
    h.writeUInt32LE(crc, 14);
    h.writeUInt32LE(z.length, 18);
    h.writeUInt32LE(b.length, 22);
    h.writeUInt16LE(name.length, 26);
    l.push(h, name, z);
    const e = Buffer.alloc(46);
    e.writeUInt32LE(0x02014b50, 0);
    e.writeUInt16LE(20, 4);
    e.writeUInt16LE(20, 6);
    h.copy(e, 8, 6, 30);
    e.writeUInt32LE(at, 42);
    c.push(e, name);
    at += 30 + name.length + z.length;
  }
  const cd = Buffer.concat(c);
  const e = Buffer.alloc(22);
  e.writeUInt32LE(0x06054b50, 0);
  e.writeUInt16LE(files.length, 8);
  e.writeUInt16LE(files.length, 10);
  e.writeUInt32LE(cd.length, 12);
  e.writeUInt32LE(at, 16);
  return Buffer.concat([...l, cd, e]);
};
/* a cell that starts like a formula is quoted, so a spreadsheet never runs what a stranger typed */
export const csv = (head: string[], rows: unknown[][]): string =>
  '\ufeff' +
  [head, ...rows]
    .map((r) =>
      r
        .map((x) => {
          let v = String(x ?? '');
          if (/^[=+\-@\t\r]/.test(v) && !/^\+?[\d\s().-]+$/.test(v)) {
            v = "'" + v;
          }
          return /[",\n\r]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v;
        })
        .join(','),
    )
    .join('\r\n') +
  '\r\n';
