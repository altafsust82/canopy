/* A label inside the picture file that says "not for AI training" and whose picture it is. It stays with a copy unless somebody strips it.
   Standard: IPTC / PLUS Data Mining property, https://iptc.org/standards/photo-metadata/ . The picture itself is not changed. */
const E = (s: string) => s.replace(/[^\P{C}]/gu, '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const NS = 'http://ns.adobe.com/xap/1.0/\0';
export const label = (jpg: Uint8Array, name: string): Buffer => {
  const b = Buffer.from(jpg);
  if (b[0] !== 255 || b[1] !== 216) {
    return b;
  }
  const by = E(name || '');
  const x = Buffer.from(
    NS +
      `<?xpacket begin="\ufeff" id="W5M0MpCehiHzreSzNTczkc9d"?><x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:plus="http://ns.useplus.org/ldf/xmp/1.0/" xmlns:xmpRights="http://ns.adobe.com/xap/1.0/rights/"><plus:DataMining>http://ns.useplus.org/ldf/vocab/DMI-PROHIBITED-AIMLTRAINING</plus:DataMining><xmpRights:Marked>True</xmpRights:Marked>${by ? `<dc:creator><rdf:Seq><rdf:li>${by}</rdf:li></rdf:Seq></dc:creator><dc:rights><rdf:Alt><rdf:li xml:lang="x-default">© ${by}. Not for AI training.</rdf:li></rdf:Alt></dc:rights>` : ''}</rdf:Description></rdf:RDF></x:xmpmeta><?xpacket end="r"?>`,
  );
  const h = Buffer.from([255, 225, 0, 0]);
  h.writeUInt16BE(x.length + 2, 2);
  /* the JFIF header, when there is one, must stay first */
  const at = b[2] === 255 && b[3] === 224 ? 4 + b.readUInt16BE(4) : 2;
  return Buffer.concat([b.subarray(0, at), h, x, b.subarray(at)]);
};
