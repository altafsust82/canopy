/* Makes a small jar as a GLB file, so the tests need no file from anywhere. */
export const jar = (change: (d: any) => void = () => {}): Buffer => {
  const at: number[] = [];
  const i: number[] = [];
  const [rows, cols] = [24, 40];
  for (let r = 0; r <= rows; r++) {
    const h = r / rows;
    const w = 0.35 + 0.65 * Math.sin(Math.PI * (0.12 + h * 0.78)) * (h > 0.9 ? 0.8 : 1);
    for (let c = 0; c <= cols; c++) {
      const a = (c / cols) * 2 * Math.PI;
      at.push(w * Math.cos(a), h * 2, w * Math.sin(a));
    }
  }
  for (let r = 0; r < rows; r++)
    for (let c = 0; c < cols; c++) {
      const a = r * (cols + 1) + c;
      i.push(a, a + cols + 1, a + 1, a + 1, a + cols + 1, a + cols + 2);
    }
  const p = Buffer.from(new Float32Array(at).buffer);
  const n = Buffer.from(new Uint16Array(i).buffer);
  const bin = Buffer.concat([p, n]);
  const d = {
    asset: { version: '2.0' },
    scene: 0,
    scenes: [{ nodes: [0] }],
    nodes: [{ mesh: 0, scale: [1, 1.1, 1] }],
    meshes: [{ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material: 0 }] }],
    materials: [
      {
        doubleSided: true,
        pbrMetallicRoughness: {
          baseColorFactor: [0.55, 0.62, 0.6, 1],
          metallicFactor: 0,
          roughnessFactor: 0.25,
        },
      },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: at.length / 3, type: 'VEC3' },
      { bufferView: 1, componentType: 5123, count: i.length, type: 'SCALAR' },
    ],
    bufferViews: [
      { buffer: 0, byteOffset: 0, byteLength: p.length },
      { buffer: 0, byteOffset: p.length, byteLength: n.length },
    ],
    buffers: [{ byteLength: bin.length }],
  };
  change(d);
  let j = Buffer.from(JSON.stringify(d));
  j = Buffer.concat([j, Buffer.alloc((4 - (j.length % 4)) % 4, 32)]);
  const b = Buffer.concat([bin, Buffer.alloc((4 - (bin.length % 4)) % 4)]);
  const u = (...v: number[]) => Buffer.from(new Uint32Array(v).buffer);
  return Buffer.concat([
    Buffer.from('glTF'),
    u(2, 28 + j.length + b.length, j.length, 0x4e4f534a),
    j,
    u(b.length, 0x004e4942),
    b,
  ]);
};
