// One beat = 8 working seconds. Model time is independent of the campus.
const beat = 8,
  reject = (n) => n % 11 === 7,
  shoe = (n) => n % 2 === 0;
const labId = (n) => "LAB-" + String(n + 1).padStart(5, "0");
const flip = (n) => n - (n % 4) + 3 - (n % 4);
const release = (n) => flip(n) + 5;
const binFor = (n) => flip(n) % 12;
const shelf = (n) => [
  13.1,
  0.64 + Math.floor(binFor(n) / 4) * 1.18,
  -2.7 + (binFor(n) % 4) * 1.8,
];
const stack = (n) => [
  -6 + (n % 2 ? 0.58 : -0.58),
  0.29 + Math.floor((n % 4) / 2) * 0.69,
  Math.floor(n / 4) % 2 ? -2.8 : -5.2,
];
const clamp = (f) => Math.max(0, Math.min(1, f));
const sCurve = (f) => clamp(f) ** 2 * (3 - 2 * clamp(f));
function mix(a, b, u) {
  return a.map((v, k) => v + (b[k] - v) * clamp(u));
}
function keyPath(t, keys) {
  let i = 1;
  while (i < keys.length - 1 && keys[i][0] < t) i++;
  const [a, p] = keys[i - 1],
    [b, q] = keys[i];
  return mix(p, q, sCurve((t - a) / (b - a)));
}
function carry(from, to, u, y) {
  return keyPath(u, [
    [0, from],
    [0.2, [from[0], y, from[2]]],
    [0.78, [to[0], y, to[2]]],
    [1, to],
  ]);
}
const loadStart = [-8.7, 1, -4],
  loadEnd = [-3.3, 1, -4];
function hip(n, u) {
  const x = shoe(n) ? 0 : -6;
  return [x, 0, 3.91 + 2.26 * sCurve((u - 0.19) / 0.62)];
}
function personYaw(u) {
  return Math.PI * (1 - sCurve((u - 0.09) / 0.26) + sCurve((u - 0.83) / 0.17));
}
function handPoint(n, u) {
  const [x, , z] = hip(n, u),
    r = personYaw(u);
  return [
    x + Math.sin(r) * 0.68,
    0.98 + 0.17 * Math.sin(Math.PI * clamp(u / 0.88)),
    z + 0.68 * Math.cos(r),
  ];
}
function locationOf(n, t) {
  const a = t - n,
    b = t - release(n),
    rack = shelf(n),
    x = shoe(n) ? 0 : -6;
  if (a < 0) return null;
  if (a < 1) return mix([-16, 1, -4], loadStart, a);
  if (a < 2) return carry(loadStart, stack(n), (a - 1) / 0.74, 2.08);
  if (b < 0) return stack(n);
  if (b < 1) return carry(stack(n), loadEnd, b / 0.74, 2.08);
  if (b < 2)
    return keyPath(b, [
      [1, loadEnd],
      [1.24, [0, 1, -4]],
      [1.78, [0, 1, -4]],
      [2, [3, 1, -4]],
    ]);
  if (b < 3)
    return keyPath(b, [
      [2, [3, 1, -4]],
      [2.13, [6, 1, -4]],
      [2.86, [6, 1, -4]],
      [3, [9, 1, -4]],
    ]);
  if (reject(n))
    return b >= 4
      ? null
      : keyPath(b, [
          [3, [9, 1, -4]],
          [3.65, [9, 0.78, -7.2]],
          [4, [9, 0.3, -8]],
        ]);
  if (b < 4)
    return keyPath(b, [
      [3, [9, 1, -4]],
      [3.2, [11.55, 1, -4]],
      [3.61, [11.55, rack[1], rack[2]]],
      [3.74, rack],
    ]);
  if (b < 9) return rack;
  if (b < 10)
    return keyPath(b, [
      [9, rack],
      [9.17, [14.65, rack[1], rack[2]]],
      [9.6, [14.65, 1, 3.7]],
      [9.78, [12.8, 1, 3.7]],
    ]);
  if (b < 11)
    return keyPath(b, [
      [9.78, [12.8, 1, 3.7]],
      [10.16, [11.6, 1, 0.45]],
      [10.65, [x, 1, 0.45]],
      [10.75, [x, 0.98, 1.46]],
    ]);
  if (b < 13) return mix([x, 0.98, 1.46], [x, 0.98, 3.23], (b - 11) / 2);
  if (b < 13.86) return handPoint(n, b - 13);
  if (b < 14)
    return mix(handPoint(n, 0.86), [x, 1, 7], sCurve((b - 13.86) / 0.14));
  if (b < 16)
    return mix(
      [x, 1, 7],
      [-12, 1, 7],
      x ? (b - 14) / 2 : b < 14.66 ? (b - 14) / 1.32 : 0.5 + (b - 14.66) / 2.68,
    );
  if (b < 17) return mix([-12, 1, 7], [-17, 1.18, 7], b - 16);
  return null;
}
function totals(t) {
  const received = Math.floor(t) + 1,
    checked = Math.max(0, Math.floor(t) - 7);
  let held = 0,
    loaded = 0;
  // Count complete groups of 44 (LCM of 4 pallet positions and 11 inspection outcomes).
  const shipped = Math.max(0, Math.floor(t) - 21);
  const countBad = (k) => {
    let n = Math.floor(k / 44) * 4;
    for (let i = k - (k % 44); i < k; i++) if (reject(flip(i))) n++;
    return n;
  };
  held = countBad(Math.max(0, checked - 1));
  loaded = shipped - countBad(shipped);
  return { received, held, loaded, checked, active: received - held - loaded };
}
