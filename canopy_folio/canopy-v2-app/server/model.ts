/* A 3D model somebody sends in: is it one the small viewer can draw, and does it keep to itself? */
type Doc = {
  asset?: { version?: string };
  meshes?: { primitives?: unknown[] }[];
  buffers?: { uri?: string }[];
  images?: { uri?: string }[];
  accessors?: { count?: number }[];
  extensionsRequired?: string[];
};
/** Extras the viewer can do without. */
const FINE = new Set(['KHR_materials_unlit', 'KHR_mesh_quantization', 'KHR_texture_transform']);
/** What is wrong with it, in plain words. Nothing when it is good. */
export const notModel = (b: Buffer): string => {
  const bad = 'That GLB file is damaged. Save it again and try once more.';
  if (b.length < 60 || b.readUInt32LE(4) !== 2 || b.readUInt32LE(8) !== b.length) return bad;
  const n = b.readUInt32LE(12);
  if (b.readUInt32LE(16) !== 0x4e4f534a || 20 + n > b.length || n > 4e6) return bad;
  let d: Doc;
  try {
    d = JSON.parse(b.subarray(20, 20 + n).toString('utf8'));
  } catch {
    return bad;
  }
  const l = (v: unknown): any[] => (Array.isArray(v) ? v : []);
  if (!l(d?.meshes).some((m) => l(m?.primitives).length)) return 'There is no shape in that file.';
  if ([...l(d.buffers), ...l(d.images)].some((x) => x?.uri))
    return 'That model needs other files beside it. Save it as one GLB with everything inside.';
  const more = l(d.extensionsRequired).filter((x) => !FINE.has(x));
  if (more.length)
    return 'That model is packed in a way this viewer cannot open. Save it without compression (Draco or Meshopt) and with JPG or PNG pictures.';
  if (l(d.accessors).reduce((a, x) => a + (Number(x?.count) || 0), 0) > 3e6)
    return 'That model has too many points for a phone. Make it simpler first.';
  return '';
};
