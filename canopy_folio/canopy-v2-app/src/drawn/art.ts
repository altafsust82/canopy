/* Drawings used by the ten drawn styles. They are plain SVG and take their colours from the page. */

export const art = (vb: string, x: string, c = '', o = ''): string =>
  '<svg class="ar ' + c + '" viewBox="' + vb + '" aria-hidden="true"' + o + '>' + x + '</svg>';
/* one decimal is enough for a drawing */
const f1 = (n: number): number => +n.toFixed(1);
/* leaves along an arch: up one side, over the top, down the other */
const LEAF = 'M0 0C-7.500-5-8-17 0-25C8-17 7.500-5 0 0Z';
export const garland = (() => {
  const R = 158,
    cx = 175,
    cy = 178,
    len = 230,
    all = 2 * len + Math.PI * R,
    n = 46;
  let s = '';
  for (let i = 0; i < n; i++) {
    const d = ((i + 0.5) / n) * all;
    let x, y, a;
    if (d < len) {
      x = cx - R;
      y = cy + len - d;
      a = 0;
    } else if (d < len + Math.PI * R) {
      const q = (d - len) / R;
      x = cx - R * Math.cos(q);
      y = cy - R * Math.sin(q);
      a = (q * 180) / Math.PI;
    } else {
      x = cx + R;
      y = cy + d - len - Math.PI * R;
      a = 0;
    }
    const top = Math.abs(i - n / 2 + 0.5),
      up = d > len + Math.PI * R ? 0 : a > 90 ? a - 180 : a,
      k = i % 2 ? 1 : -1,
      co = i % 7 === 3;
    s +=
      '<g style="--i:' +
      Math.round(n / 2 - top) +
      '" transform="translate(' +
      f1(x) +
      ' ' +
      f1(y) +
      ') rotate(' +
      f1(up + k * 42) +
      ') scale(' +
      (co ? 0.74 : i % 3 ? 1 : 0.86) +
      ')"><path d="' +
      LEAF +
      '" fill="' +
      (co ? '#d9704f' : 'var(--lf' + ['', '2', '3'][i % 3] + ')') +
      '"/></g>';
  }
  return art(
    '0 0 350 418',
    '<path d="M17 410V178a158 158 0 0 1 316 0V410" fill="none" stroke="var(--lf3)" stroke-width="2.500"/>' +
      s,
    'gl1',
  );
})();
export const SPRIGS = [0, 1, 2].map(
  (i) =>
    '<svg class="sp" viewBox="0 0 44 44" aria-hidden="true"><g fill="var(--lf' +
    ['', '2', '3'][i] +
    ')"><path transform="translate(22 40) rotate(-58) scale(.8)" d="' +
    LEAF +
    '"/><path transform="translate(22 30) rotate(62) scale(.8)" d="' +
    LEAF +
    '"/></g>' +
    (i === 1
      ? '<path transform="translate(22 27) scale(.95)" d="' +
        LEAF +
        '" fill="#d9704f"/><path transform="translate(22 27) rotate(-34) scale(.8)" d="' +
        LEAF +
        '" fill="#e8937a"/>'
      : '<g transform="translate(22 14)" fill="' +
        (i ? '#e8937a' : '#d9704f') +
        '">' +
        [0, 72, 144, 216, 288]
          .map(
            (a) =>
              '<circle r="5.200" cx="' +
              f1(6 * Math.sin(a / 57.3)) +
              '" cy="' +
              f1(-6 * Math.cos(a / 57.3)) +
              '"/>',
          )
          .join('') +
        '<circle r="3" fill="#fbe3a6"/></g>') +
    '</svg>',
);
/* two swags of bulbs */
export const lights = (() => {
  const row = (y: number, d: number, n: number, k: number): string =>
    '<path d="M-6 ' +
    y +
    'Q195 ' +
    (y + d * 2) +
    ' 396 ' +
    (y + (k ? 14 : -8)) +
    '" fill="none" stroke="var(--wi)" stroke-width="2.200"/>' +
    Array.from({ length: n }, (_, i) => {
      const t = (i + 0.5) / n,
        x = -6 + 402 * t,
        e = y + (k ? 14 : -8),
        yy = (1 - t) ** 2 * y + 2 * t * (1 - t) * (y + d * 2) + t * t * e;
      return (
        '<g class="bu" style="--i:' +
        (i + k * 3) +
        '" transform="translate(' +
        f1(x) +
        ' ' +
        f1(yy) +
        ')"><circle cy="14" r="21" fill="url(#gb)"/><path d="M-3.200 0h6.400v6h-6.400z" fill="var(--wi)"/><path d="M0 5c5 0 7 4 7 7.500S3 22 0 22s-7-6-7-9.500S-5 5 0 5z" fill="#ffd98a"/><ellipse cy="13" rx="2.600" ry="4" fill="#fffbe9"/></g>'
      );
    }).join('');
  return art(
    '0 0 390 170',
    '<defs><radialGradient id="gb"><stop offset="0" stop-color="#ffc65c" stop-opacity=".62"/><stop offset="1" stop-color="#ffc65c" stop-opacity="0"/></radialGradient></defs>' +
      row(26, 44, 8, 0) +
      row(78, 40, 7, 1),
    'lg1',
  );
})();
export const BULB =
  '<svg class="sp" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="24" r="20" fill="#ffc65c" opacity=".2"/><path d="M18 5h8v8h-8z" fill="var(--wi)"/><path d="M22 12c7 0 10 5.500 10 10.500S26 37 22 37s-10-9.500-10-14.500S15 12 22 12z" fill="#ffd07a"/><ellipse cx="22" cy="23" rx="3.800" ry="6" fill="#fff6d8"/></svg>';
/* a printed sun, for a poster without a photo */
export const SUN = art(
  '0 0 390 260',
  '<path fill="var(--tl)" d="M0 0h390v260H0z"/><g fill="#efc95f" opacity=".34">' +
    Array.from({ length: 14 }, (_, i) => {
      const a = ((i * 180) / 14 - 90) / 57.3,
        b = (((i + 0.5) * 180) / 14 - 90) / 57.3;
      return (
        '<path d="M195 260L' +
        f1(195 + 420 * Math.sin(a)) +
        ' ' +
        f1(260 - 420 * Math.cos(a)) +
        'L' +
        f1(195 + 420 * Math.sin(b)) +
        ' ' +
        f1(260 - 420 * Math.cos(b)) +
        'z"/>'
      );
    }).join('') +
    '</g><circle cx="195" cy="196" r="92" fill="#e4a53a"/><circle cx="195" cy="196" r="92" fill="var(--rd)" opacity=".72"/><path d="M0 214l64-46 52 36 70-60 78 66 58-42 68 48v64H0z" fill="#122221"/><path d="M0 236l90-34 84 30 96-36 120 40v44H0z" fill="var(--tl)"/>',
);
export const FLAP =
  '<svg class="ar po" viewBox="0 0 330 178" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0L165 104L0 178z" fill="var(--e2)"/><path d="M330 0L165 104L330 178z" fill="var(--e2)"/><path d="M0 178L150 78Q165 68 180 78L330 178z" fill="var(--e1)"/><path d="M0 0L165 104L330 0M0 178L150 78Q165 68 180 78L330 178" fill="none" stroke="#7a5a4040" stroke-width="1.200" vector-effect="non-scaling-stroke"/></svg>';
export const SEAL =
  '<svg class="ar" viewBox="0 0 108 108" aria-hidden="true"><defs><radialGradient id="wx" cx=".36" cy=".28" r=".85"><stop offset="0" stop-color="var(--w1)"/><stop offset=".55" stop-color="var(--w2)"/><stop offset="1" stop-color="var(--w3)"/></radialGradient></defs><path fill="url(#wx)" d="M54 3c11-3 15 5 24 8s19 4 22 14-2 16 1 26 5 17-3 25-11 11-17 19-14 12-25 9-17 3-27-1-10-13-17-20S1 71 4 60s-3-16 1-26 14-10 21-17S43 6 54 3z"/><circle cx="53" cy="54" r="33" fill="var(--w2)" stroke="var(--w3)" stroke-width="2.500"/><path d="M25 42a31 31 0 0 1 40-17" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".34"/></svg>';
export const TWIG =
  '<svg class="tw" viewBox="0 0 92 20" aria-hidden="true"><path d="M4 10h84" stroke="currentColor" stroke-width="1.200"/><g fill="currentColor">' +
  [14, 28, 64, 78]
    .map(
      (x, i) =>
        '<path transform="translate(' +
        x +
        ' 10) rotate(' +
        (i < 2 ? -128 : 128) +
        ') scale(.36)" d="' +
        LEAF +
        '"/><path transform="translate(' +
        x +
        ' 10) rotate(' +
        (i < 2 ? -52 : 52) +
        ') scale(.36)" d="' +
        LEAF +
        '"/>',
    )
    .join('') +
  '<circle cx="46" cy="10" r="3.600"/></g></svg>';
/* milk drawn on coffee, for a page without a photo */
export const LATTE = art(
  '0 0 200 200',
  '<path fill="#6d3a1c" d="M0 0h200v200H0z"/><circle cx="100" cy="100" r="97" fill="#a4683a"/><circle cx="100" cy="100" r="88" fill="#b87a47"/><g fill="none" stroke="#fbeeda" stroke-linecap="round" stroke-width="9">' +
    [0, 1, 2, 3, 4]
      .map(
        (i) =>
          '<path d="M' +
          (52 + i * 7) +
          ' ' +
          (66 + i * 19) +
          'Q100 ' +
          (112 + i * 15) +
          ' ' +
          (148 - i * 7) +
          ' ' +
          (66 + i * 19) +
          '"/>',
      )
      .join('') +
    '</g><path fill="#fbeeda" d="M100 76c-12-26-42-16-32 6 6 13 22 20 32 30 10-10 26-17 32-30 10-22-20-32-32-6z"/>',
);
export const CUPS = [0, 1, 2].map(
  (i) =>
    '<svg class="cp" viewBox="0 0 48 48" aria-hidden="true"><circle cx="24" cy="24" r="24" fill="#e6d3be"/><circle cx="24" cy="24" r="18.500" fill="#fffaf2"/><circle cx="24" cy="24" r="14.500" fill="' +
    ['#8a5229', '#5b2f18', '#b57b48'][i] +
    '"/>' +
    [
      '<path d="M24 32c-9-6-10-14-4.500-15 2.600-.4 4 1.600 4.500 3.400.500-1.800 1.900-3.800 4.500-3.400C34 18 33 26 24 32z" fill="#fbeeda"/>',
      '<path d="M16 20c4 3 12 3 16 0M17 25c4 3 10 3 14 0M20 30c2 1.500 6 1.500 8 0" fill="none" stroke="#c89a6d" stroke-width="2" stroke-linecap="round"/>',
      '<circle cx="24" cy="24" r="8" fill="none" stroke="#fbeeda" stroke-width="2.600"/><circle cx="24" cy="24" r="2.600" fill="#fbeeda"/>',
    ][i] +
    '</svg>',
);
export const truck = (pic: string): string =>
  art(
    '0 0 390 318',
    '<path fill="var(--rd)" d="M0 268h390v50H0z"/><path stroke="#f3c04a" stroke-width="5" stroke-dasharray="34 26" d="M8 298h374"/><path fill="var(--b2)" d="M44 62q0-14 14-14h262q14 0 17 14l3 10H44z"/><path fill="var(--bo)" d="M26 72h316q12 0 15 12l16 76v98q0 12-12 12H34q-12 0-12-12V78z"/><path fill="var(--b2)" d="M22 236h351v22q0 12-12 12H34q-12 0-12-12z"/><path fill="#cfe6e8" d="M330 100h20l14 62h-34z"/><path fill="#fff" opacity=".5" d="M334 104h8l12 54h-8z"/><rect x="366" y="196" width="14" height="22" rx="7" fill="#ffcf5c"/><rect x="8" y="226" width="26" height="14" rx="7" fill="#dfe6e4"/><rect x="360" y="238" width="26" height="14" rx="7" fill="#dfe6e4"/><rect x="44" y="104" width="206" height="122" rx="5" fill="#122026"/>' +
      (pic
        ? ''
        : '<path d="M44 150h206" stroke="#31474d" stroke-width="5"/><g><path fill="#f2b84b" d="M76 120h26v30H76z"/><path fill="#e4583e" d="M110 128h20v22h-20z"/><path fill="#8fc0a0" d="M138 116h16v34h-16z"/><circle cx="198" cy="127" r="22" fill="none" stroke="#f2b84b" stroke-width="5"/><path stroke="#f2b84b" stroke-width="5" stroke-linecap="round" d="M198 114v13l9 6"/></g><path fill="#fbeeda" d="M84 192h74q-4 30-37 30t-37-30z"/><path fill="#e4583e" d="M92 192q8-20 26-12 20-12 34 12z"/><path fill="none" stroke="#fbeeda" stroke-width="4" stroke-linecap="round" d="M104 172q-6-8 0-16M122 168q-6-8 0-16M140 172q-6-8 0-16"/><path fill="#c98d56" d="M186 222v-32h40v32z"/><path fill="#5f9a6a" d="M190 190q-6-20 10-24 2 10 6 14 2-12 14-16 6 18-6 26z"/>') +
      '<rect x="268" y="108" width="50" height="112" rx="5" fill="#16211f"/><g stroke="#fbf2df" stroke-width="4" stroke-linecap="round"><path d="M279 126h28M279 146h20M279 164h26M279 182h16M279 200h24"/></g><rect x="36" y="222" width="222" height="12" rx="4" fill="#fdf4e5"/><g class="wl"><circle cx="100" cy="270" r="33" fill="#161d20"/><circle cx="100" cy="270" r="18" fill="#dfe6e4"/><circle cx="100" cy="270" r="7" fill="#7d8a8b"/></g><g class="wl"><circle cx="296" cy="270" r="33" fill="#161d20"/><circle cx="296" cy="270" r="18" fill="#dfe6e4"/><circle cx="296" cy="270" r="7" fill="#7d8a8b"/></g>',
  );
export const AWN = art(
  '0 0 234 58',
  Array.from(
    { length: 9 },
    (_, i) =>
      '<path fill="' +
      (i % 2 ? '#fdf4e5' : '#d5382a') +
      '" d="M' +
      f1(12 + i * 23.33) +
      ' 0H' +
      f1(12 + (i + 1) * 23.33) +
      'L' +
      f1((i + 1) * 26) +
      ' 42a13 13 0 0 1-26 0z"/>',
  ).join('') +
    '<path fill="#17282e" opacity=".13" d="M2.600 36h228.800l2.600 6a13 13 0 0 1-26 0 13 13 0 0 1-26 0 13 13 0 0 1-26 0 13 13 0 0 1-26 0 13 13 0 0 1-26 0 13 13 0 0 1-26 0 13 13 0 0 1-26 0 13 13 0 0 1-26 0 13 13 0 0 1-26 0z"/>',
  'aw',
);
export const LANYARD = art(
  '0 0 200 146',
  '<path fill="var(--s2)" d="M108 0h32l-26 92H86z"/><path fill="var(--st)" d="M60 0h32l24 92H86z"/><path d="M70 0l26 90M82 0l24 90" stroke="#fff" stroke-width="1.600" stroke-dasharray="5 6" opacity=".45"/><rect x="80" y="84" width="40" height="17" rx="5" fill="#dfe2e6"/><rect x="80" y="84" width="40" height="7" rx="3.500" fill="#fff"/><rect x="90" y="99" width="20" height="44" rx="6" fill="#aeb4bc"/><rect x="93" y="102" width="6" height="38" rx="3" fill="#e9ecef"/><circle cx="102" cy="118" r="5" fill="#7a828c"/>',
  'ly',
);
/* stones around an arch, a keystone on top, two brick pillars */
export const arch = (() => {
  const cx = 175,
    cy = 196,
    r = 134,
    R = 175,
    n = 15;
  let s = '';
  const p = (q: number, a: number): string => f1(cx - q * Math.cos(a)) + ' ' + f1(cy - q * Math.sin(a)),
    C = ['#b9683f', '#c77a4c', '#a95a35', '#c06f44'];
  for (let i = 0; i < n; i++) {
    const a = ((i + 0.05) / n) * Math.PI,
      b = ((i + 0.95) / n) * Math.PI;
    s +=
      '<path fill="' +
      C[(i * 3) % 4] +
      '" d="M' +
      p(r, a) +
      'L' +
      p(R, a) +
      'A' +
      R +
      ' ' +
      R +
      ' 0 0 1 ' +
      p(R, b) +
      'L' +
      p(r, b) +
      'A' +
      r +
      ' ' +
      r +
      ' 0 0 0 ' +
      p(r, a) +
      'z"/>';
  }
  for (let k = 0; k < 7; k++)
    for (const x of [0, 309])
      s +=
        '<rect x="' +
        x +
        '" y="' +
        (198 + k * 29) +
        '" width="41" height="26" rx="2" fill="' +
        C[(k * 2 + (x ? 1 : 3)) % 4] +
        '"/>';
  return art(
    '0 0 350 400',
    '<path fill="#7d4328" d="M0 400V196a175 175 0 0 1 350 0v204h-41V196a134 134 0 0 0-268 0v204z"/>' +
      s +
      '<path fill="#e9d8b6" stroke="#a88d63" stroke-width="2" d="M143 10h64l-10 72h-44z"/><g fill="#a5633c"><path d="M175 70V32" stroke="#a5633c" stroke-width="2.500"/><path transform="translate(175 38) scale(.8)" d="' +
      LEAF +
      '"/>' +
      (
        [
          [-1, 50],
          [1, 50],
          [-1, 62],
          [1, 62],
        ] as const
      )
        .map(
          ([k, y]) =>
            '<path transform="translate(175 ' + y + ') rotate(' + k * 52 + ') scale(.7)" d="' + LEAF + '"/>',
        )
        .join('') +
      '</g>',
    'bk',
  );
})();
export const VIEW = art(
  '0 0 268 330',
  '<defs><linearGradient id="vw" x2="0" y2="1"><stop stop-color="#a9cfd8"/><stop offset="1" stop-color="#f6e4c2"/></linearGradient></defs><path fill="url(#vw)" d="M0 0h268v330H0z"/><circle cx="184" cy="112" r="28" fill="#fdf3d6"/><path fill="#8bab84" d="M0 206q60-52 130-20t138-24v168H0z"/><path fill="#5e8763" d="M0 236q80-34 150-4t118-14v112H0z"/><path fill="#e9d8b6" d="M112 330q4-52 26-84 10-14 6-24h12q6 14-4 30-18 34-6 78z"/><g fill="#315a3f"><path d="M58 236q-16-46 0-86 16 40 0 86zM84 244q-12-36 0-66 12 30 0 66zM214 232q-14-44 0-80 14 36 0 80z"/></g>',
);
export const PATS = [
  '<path fill="#fffdf8" d="M0 0h100v100H0z"/><path fill="var(--co)" d="M50 50L0 0h50zM50 50L100 0v50zM50 50l50 50H50zM50 50L0 100V50z"/>',
  '<path fill="#fffdf8" d="M0 0h100v100H0z"/><g fill="none" stroke="var(--co)" stroke-width="9"><circle r="22"/><circle r="44"/><circle cx="100" cy="100" r="22"/><circle cx="100" cy="100" r="44"/></g><g fill="none" stroke="#b5402b" stroke-width="9"><circle cx="100" r="22"/><circle cy="100" r="22"/></g>',
  '<path fill="#e9dfcc" d="M0 0h100v100H0z"/><path stroke="#2f5a43" stroke-width="3" d="M50 90V24"/><g fill="#2f5a43"><path transform="translate(50 34) scale(1.150)" d="' +
    LEAF +
    '"/>' +
    [[46], [62], [78]]
      .map(([y]) =>
        [-1, 1]
          .map(
            (k) =>
              '<path transform="translate(50 ' +
              y +
              ') rotate(' +
              k * 56 +
              ') scale(1.200)" d="' +
              LEAF +
              '"/>',
          )
          .join(''),
      )
      .join('') +
    '</g>',
  '<path fill="#fffdf8" d="M0 0h100v100H0z"/><path fill="#e0a32c" d="M50 8l12 30 30 12-30 12-12 30-12-30L8 50l30-12z"/><path fill="var(--co)" d="M0 0h26A26 26 0 0 1 0 26zM100 0v26A26 26 0 0 1 74 0zM100 100H74a26 26 0 0 1 26-26zM0 100V74a26 26 0 0 1 26 26z"/><circle cx="50" cy="50" r="9" fill="#fffdf8"/>',
].map((x) => '<div class="tl pt">' + art('0 0 100 100', x) + '</div>');
/* the portrait grid without a portrait */
export const BLOCKS = art(
  '0 0 350 350',
  '<path fill="var(--b3)" d="M0 0h350v350H0z"/><path fill="var(--b1)" d="M0 0h117v117H0z"/><path fill="var(--b2)" d="M233 0h117v117H233z"/><path fill="var(--b4)" d="M117 117a117 117 0 0 1 116 116H117z"/><circle cx="175" cy="58" r="42" fill="var(--b4)"/><path fill="var(--b1)" d="M233 117h117v116a117 117 0 0 1-117-116z"/><path fill="var(--b2)" d="M0 233V117a117 117 0 0 1 117 116z"/><path fill="var(--b4)" d="M233 233h117v117H233z"/><circle cx="291" cy="291" r="36" fill="var(--b2)"/><path fill="var(--b1)" d="M117 350a58 58 0 0 1 116 0z"/>',
);
