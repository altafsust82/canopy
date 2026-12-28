/* A small PDF: one picture on each page, with the lines a printer cuts along written in it (TrimBox and BleedBox). */
type Page = { jpg: Uint8Array; w: number; h: number };
export const pdf = (pages: Page[], mm: { w: number; h: number; bleed: number }): Uint8Array => {
  const enc = new TextEncoder();
  const out: Uint8Array[] = [];
  const at: number[] = [];
  let n = 0;
  const put = (b: string | Uint8Array) => {
    const x = typeof b === 'string' ? enc.encode(b) : b;
    out.push(x);
    n += x.length;
  };
  const pt = (v: number) => +((v * 72) / 25.4).toFixed(3);
  const [W, H, B] = [pt(mm.w + 2 * mm.bleed), pt(mm.h + 2 * mm.bleed), pt(mm.bleed)];
  const obj = (i: number, head: string, body?: string | Uint8Array) => {
    at[i] = n;
    put(`${i} 0 obj\n${head}\n`);
    if (body) {
      put('stream\n');
      put(body);
      put('\nendstream\n');
    }
    put('endobj\n');
  };
  put('%PDF-1.6\n');
  put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  obj(1, '<</Type/Catalog/Pages 2 0 R>>');
  obj(2, `<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}]>>`);
  pages.forEach((p, i) => {
    const k = 3 + i * 3;
    const draw = `q ${W} 0 0 ${H} 0 0 cm /P Do Q`;
    obj(
      k,
      `<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W} ${H}]/BleedBox[0 0 ${W} ${H}]/TrimBox[${B} ${B} ${+(W - B).toFixed(3)} ${+(H - B).toFixed(3)}]/Resources<</XObject<</P ${k + 2} 0 R>>>>/Contents ${k + 1} 0 R>>`,
    );
    obj(k + 1, `<</Length ${draw.length}>>`, draw);
    obj(
      k + 2,
      `<</Type/XObject/Subtype/Image/Width ${p.w}/Height ${p.h}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>`,
      p.jpg,
    );
  });
  const from = n;
  const all = at.length;
  put(
    `xref\n0 ${all}\n0000000000 65535 f \n${at
      .slice(1)
      .map((x) => String(x).padStart(10, '0') + ' 00000 n \n')
      .join('')}trailer\n<</Size ${all}/Root 1 0 R>>\nstartxref\n${from}\n%%EOF\n`,
  );
  const all1 = new Uint8Array(n);
  let i = 0;
  for (const b of out) {
    all1.set(b, i);
    i += b.length;
  }
  return all1;
};
