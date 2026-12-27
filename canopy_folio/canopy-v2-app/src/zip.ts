/* Opens a ZIP file in the browser and reads only what is asked for, so a large export never has to be sent anywhere. */

export type Entry = { name: string; size: number; open: () => Promise<Blob> };

const bad = () => new Error('That file could not be opened.');

/** Unpacks one part. Stops when it grows past `max`, so a small file cannot fill the memory. */
const grow = async (b: Blob, max: number): Promise<Blob> => {
  const r = b.stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
  const l: Uint8Array<ArrayBuffer>[] = [];
  let n = 0;
  for (;;) {
    const { done, value } = await r.read();
    if (done) return new Blob(l);
    n += value.length;
    if (n > max) {
      await r.cancel();
      throw bad();
    }
    l.push(value as Uint8Array<ArrayBuffer>);
  }
};

export const zip = async (f: Blob): Promise<Entry[]> => {
  const end = await f.slice(Math.max(0, f.size - 66000)).arrayBuffer();
  const v = new DataView(end);
  let e = end.byteLength - 22;
  while (e >= 0 && v.getUint32(e, true) !== 0x06054b50) e--;
  if (e < 0) throw bad();
  const count = Math.min(v.getUint16(e + 10, true), 20000);
  const size = v.getUint32(e + 12, true);
  const from = v.getUint32(e + 16, true);
  if (size > 2e7 || from + size > f.size) throw bad();
  const list = await f.slice(from, from + size).arrayBuffer();
  const d = new DataView(list);
  const out: Entry[] = [];
  let p = 0;
  for (let i = 0; i < count && p + 46 <= list.byteLength; i++) {
    if (d.getUint32(p, true) !== 0x02014b50) throw bad();
    const how = d.getUint16(p + 10, true);
    const packed = d.getUint32(p + 20, true);
    const full = d.getUint32(p + 24, true);
    const ln = d.getUint16(p + 28, true);
    const at = d.getUint32(p + 42, true);
    const name = new TextDecoder().decode(
      new Uint8Array(list, p + 46, Math.min(ln, list.byteLength - p - 46)),
    );
    p += 46 + ln + d.getUint16(p + 30, true) + d.getUint16(p + 32, true);
    if (name.endsWith('/') || ![0, 8].includes(how)) continue;
    out.push({
      name,
      size: full,
      async open() {
        const h = new DataView(await f.slice(at, at + 30).arrayBuffer());
        if (h.byteLength < 30 || h.getUint32(0, true) !== 0x04034b50) throw bad();
        const s = at + 30 + h.getUint16(26, true) + h.getUint16(28, true);
        const part = f.slice(s, s + packed);
        return how ? grow(part, 3e7) : part;
      },
    });
  }
  return out;
};
