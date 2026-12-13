const stations = [
  ["实验室全景", "收货到装车 · 独立运行", -3, 1, 0, 16, 23, 0.13, 0.82],
  ["收货", "厢车卸货 · 入口识别", -12, 1, -4, 4.5, 6, 0.29, 0.59],
  ["双臂码托", "四箱成托 · 交替拆垛", -6, 1, -4, 4.6, 5, 0.24, 0.72],
  ["自动开箱", "沿封口移动 · 展开箱盖", 0, 1.45, -4, 3, 3.6, 0.37, 0.64],
  [
    "视觉质检",
    "腕部相机 · 四角度采集 · 异常分流",
    6,
    1.55,
    -4,
    3.5,
    4.6,
    0.44,
    0.56,
  ],
  ["上架", "入库提升机 · 货位存放", 12.4, 1.7, -1, 6, 5, -1.12, 0.45],
  ["下架", "出库提升机 · 取货交接", 13.5, 1.6, 1, 6, 5, 1.15, 0.48],
  ["自动补货", "轨道移载 · 鞋服分流", 3, 1, 1.4, 7, 11, 0.07, 1.03],
  ["鞋盒拣选", "H-01 · 双手取盒与转身放货", 0, 1, 4.95, 3.2, 3.6, 0.7, 0.48],
  ["衣服拣选", "H-02 · 折叠衣物拣取", -6, 1, 4.95, 3.2, 3.6, 0.7, 0.48],
  ["出货装车", "出库扫描 · 伸缩输送", -12.9, 1, 7, 4.6, 6, 0.51, 0.48],
];
function product(n) {
  const g = new THREE.Group(),
    c = [blue, teal, "#ef6852", "#9a78cc"][n % 4];
  if (shoe(n)) {
    block(g, 0, 0.146, 0, 0.854, 0.292, 0.55, shell);
    block(g, 0, 0.309, 0, 0.894, 0.086, 0.584, c);
    block(g, 0, 0.139, 0.28, 0.37, 0.137, 0.012, navy);
    for (let j = 0; j < 8; j++)
      block(g, j * 0.031 - 0.117, 0.148, 0.289, 0.012, 0.082, 0.009, shell);
    tag(g, "N / RUN", 0, 0.354, 0, 0.59, 0.185, c);
  } else {
    block(g, 0, 0.072, 0, 0.56, 0.143, 0.51, c);
    block(g, 0, 0.166, 0, 0.56, 0.046, 0.53, c);
    for (let s of [-1, 1])
      block(g, s * 0.29, 0.139, -0.126, 0.16, 0.093, 0.2, c).rotation.y =
        -s * 0.32;
    drum(g, [0, 0.195, -0.184], 0.081, 0.014, navy);
    block(g, 0.139, 0.195, -0.069, 0.084, 0.012, 0.039, shell);
  }
  if (reject(n))
    block(
      g,
      0,
      shoe(n) ? 0.37 : 0.21,
      0.07,
      0.13,
      0.022,
      0.38,
      "#fa3428",
    ).rotation.y = 0.58;
  batch(g);
  return g;
}
function packageModel() {
  const g = group(),
    outer = group(g),
    flaps = [];
  block(outer, 0, 0.025, 0, 1.03, 0.05, 0.773, sand);
  for (const s of [-1, 1]) {
    block(outer, s * 0.505, 0.33, 0, 0.032, 0.65, 0.78, sand);
    block(outer, 0, 0.33, s * 0.38, 1.03, 0.65, 0.03, sand);
    const flap = group(outer, 0, 0.66, s * 0.38);
    block(flap, 0, 0, -s * 0.19, 1.03, 0.035, 0.38, "#dda975");
    block(flap, 0, 0.021, -s * 0.348, 1.03, 0.009, 0.058, "#ffe2aa");
    flaps.push(flap);
  }
  block(outer, 0.17, 0.32, 0.402, 0.39, 0.235, 0.012, shell);
  for (let j = 0; j < 9; j++)
    block(outer, 0.036 + j * 0.03, 0.33, 0.412, 0.013, 0.134, 0.01, navy);
  batch(outer);
  return { g, outer, flaps };
}
const prototypes = new Map();
const pool = Array.from({ length: 28 }, packageModel);
function goods(t) {
  for (let n = Math.max(0, Math.floor(t) - 26); n <= t; n++) {
    const pos = locationOf(n, t);
    if (!pos) continue;
    const m = pool[n % pool.length];
    m.g.visible = true;
    m.used = t;
    if (m.n !== n) {
      if (m.item) m.g.remove(m.item);
      const key = (n % 4) + 4 * Number(reject(n));
      if (!prototypes.has(key)) prototypes.set(key, product(n));
      m.item = prototypes.get(key).clone();
      m.g.add(m.item);
      m.n = n;
    }
    const b = t - release(n);
    m.g.position.set(...pos);
    m.outer.visible = b < 1.89 || b >= 15.94;
    m.flaps.forEach(
      (f, i) =>
        (f.rotation.x =
          (i ? -1 : 1) *
          2.13 *
          sCurve((b - 1.5) / 0.23) *
          (1 - sCurve((b - 15.94) / 0.22))),
    );
    m.item.position.y =
      b < 1.9
        ? 0.05 + 0.47 * sCurve((b - 1.6) / 0.24)
        : 0.52 * (1 - sCurve((b - 1.9) / 0.15));
    m.item.visible = b > 1.46;
    if (b > 1.84 && b < 1.89) m.outer.scale.y = 1 - sCurve((b - 1.84) / 0.05);
    else m.outer.scale.y = b >= 15.94 ? sCurve((b - 15.94) / 0.14) : 1;
  }
  for (const m of pool) if (m.used !== t) m.g.visible = false;
}
