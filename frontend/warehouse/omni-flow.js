// Plan coordinates use metres, with +Z toward the front of the building.
// Sample one polyline for both belt construction and carton motion.
function omniPath(nodes, bend = 1.5) {
  const pts = [nodes[0]],
    mix = (a, b, f) => a.map((n, i) => n + (b[i] - n) * f);
  const distance = (a, b) => Math.hypot(...a.map((n, i) => n - b[i]));
  for (let i = 1; i < nodes.length - 1; i++) {
    const a = nodes[i - 1],
      b = nodes[i],
      c = nodes[i + 1];
    const u = distance(a, b),
      v = distance(b, c);
    if (!u || !v) continue;
    const n = Math.min(bend, u * 0.49, v * 0.49);
    if (!n) {
      pts.push(b);
      continue;
    }
    const p = mix(b, a, n / u),
      q = mix(b, c, n / v);
    pts.push(p);
    for (let k = 1; k <= 10; k++) {
      const f = k / 10;
      pts.push(mix(mix(p, b, f), mix(b, q, f), f));
    }
  }
  pts.push(nodes.at(-1));
  const lengths = [0];
  for (let i = 1; i < pts.length; i++)
    lengths.push(lengths[i - 1] + distance(pts[i - 1], pts[i]));
  const length = lengths.at(-1);
  function at(d) {
    if (d <= 0) return pts[0].slice();
    if (d >= length) return pts.at(-1).slice();
    let a = 0,
      b = pts.length - 1;
    while (b > a + 1) {
      const m = (a + b) >> 1;
      if (lengths[m] < d) a = m;
      else b = m;
    }
    return mix(pts[a], pts[b], (d - lengths[a]) / (lengths[b] - lengths[a]));
  }
  return { length, at };
}

function createOmniFlow() {
  const tracks = [],
    height = 4.35;
  function line(name, points, style = "belt", radius = 1.6) {
    const part = { ...omniPath(points, radius), name, style };
    tracks.push(part);
    return part;
  }
  // Reference point for inbound slot timing is the first common straight.
  const inputs = Array.from({ length: 4 }, (_, i) => {
    const z = -55 + i * 6,
      join = i < 2 ? -52 : -40;
    return [
      line(
        "伸缩卸货",
        [
          [-45, 1.03, z],
          [-34, 1.03, z],
        ],
        "extend",
      ),
      line(
        "爬坡合流",
        [
          [-34, 1.03, z],
          [-32, 1.03, z],
          [-22, height, z],
          [-20, height, z],
          [-15, height, join],
        ],
        "belt",
        1.45,
      ),
    ];
  });
  const through = [-52, -40].map((z) =>
    line(
      "通道读码",
      [
        [-15, height, z],
        [1, height, z],
        [4, height, z + 3],
      ],
      "scan",
      1.9,
    ),
  );
  const r1 = line(
    "收货分拣",
    [
      [4, height, -49],
      [4, height, -37],
    ],
    "tray",
  );
  const r2 = line(
    "收货分拣",
    [
      [4, height, -37],
      [4, height, -20],
      [29, height, -20],
      [29, height, -43],
    ],
    "tray",
    5,
  );
  const r3 = line(
    "收货分拣",
    [
      [29, height, -43],
      [29, height, -58],
      [22, height, -58],
    ],
    "tray",
    4,
  );
  const r4 = line(
    "收货分拣",
    [
      [22, height, -58],
      [16, height, -58],
    ],
    "tray",
  );
  const r5 = line(
    "收货分拣",
    [
      [16, height, -58],
      [10, height, -58],
    ],
    "tray",
  );
  line(
    "回流",
    [
      [10, height, -58],
      [4, height, -58],
      [4, height, -49],
    ],
    "tray",
    4,
  );
  const asrs = line(
    "AS/RS 连廊",
    [
      [29, height, -43],
      [36, height, -46],
      [36, height, -65.1],
    ],
    "amber",
    3,
  );
  const qa = [22, 16, 10].map((x) =>
    line(
      "QA 质检",
      [
        [x, height, -58],
        [x, height, -54],
        [x, height, -51],
        [x, 1.05, -35],
        [x, 1.05, -27],
      ],
      "qa",
      2,
    ),
  );
  // Unloaded carriers return along the eastern run. The west run feeds ten
  // downhill chutes. Six inductions share its discharge slots.
  const feeds = Array.from({ length: 6 }, (_, k) => {
    const x = 5 + k * 3.23,
      z = -4 + k * 9;
    return [
      line(
        "跨区供箱",
        [
          [44.8, height, -17 + k * 2.05],
          [x, height, -17 + k * 2.05],
          [x, height, z],
          [0.5, height, z],
        ],
        "amber",
        2.7,
      ),
      line(
        "自动贴标",
        [
          [0.5, height, z],
          [-10, height, z],
          [-15, height, z - 2.8],
        ],
        "label",
        1.5,
      ),
    ];
  });
  const trunks = feeds.slice(0, -1).map((_, i) =>
    line(
      "出货分拣",
      [
        [-15, height, -6.8 + (i + 1) * 9],
        [-15, height, -6.8 + i * 9],
      ],
      "tray",
    ),
  );
  const top = line(
    "出货分拣",
    [
      [-15, height, -6.8],
      [-15, height, -14],
      [-24, height, -14],
      [-24, height, -6],
    ],
    "tray",
    4,
  );
  const dockZ = Array.from({ length: 10 }, (_, i) => -6 + i * 5.85);
  const west = dockZ.slice(1).map((z, k) =>
    line(
      "出货分拣",
      [
        [-24, height, dockZ[k]],
        [-24, height, z],
      ],
      "tray",
    ),
  );
  line(
    "回流",
    [
      [-24, height, dockZ.at(-1)],
      [-24, height, 54],
      [-15, height, 54],
      [-15, height, 38.2],
    ],
    "tray",
    4,
  );
  const loads = dockZ.map((z) => [
    line(
      "滑道分流",
      [
        [-24, height, z],
        [-27, height, z + 1.5],
        [-29, height, z + 1.5],
        [-38, 1.05, z + 1.5],
      ],
      "qa",
    ),
    line(
      "装车月台",
      [
        [-38, 1.05, z + 1.5],
        [-45, 1.05, z + 1.5],
      ],
      "extend",
    ),
  ]);
  const rate = 2.8;
  function route(before, after, origin, dest) {
    const start = -before.reduce((v, p) => v + p.length, 0);
    let end = start;
    const segments = [...before, ...after].map((track) => {
      const from = end;
      end += track.length;
      return { track, from, to: end };
    });
    const sample = (d) => {
      const segment = segments.find((s) => d < s.to) || segments.at(-1);
      return { p: segment.track.at(d - segment.from), seg: segment.track.name };
    };
    return { start, end, segments, origin, dest, sample };
  }
  const inbound = inputs.map((input, i) =>
    [asrs, ...qa].map((exit, k) =>
      route(
        [...input, through[i >> 1], ...(i < 2 ? [r1] : [])],
        [r2, ...[r3, r4, r5].slice(0, k), exit],
        i,
        k,
      ),
    ),
  );
  const outbound = feeds.map((feed, i) =>
    loads.map((load, k) =>
      route(
        [...feed, ...trunks.slice(0, i).reverse()],
        [top, ...west.slice(0, k), ...load],
        i,
        k,
      ),
    ),
  );
  // The common clock freezes overnight. Distinct time slots at the merge
  // keep the same box on the same tray when switching cameras or seeking.
  function ticket(out, n) {
    const origin = out ? n % 6 : [0, 2, 1, 3][n % 4];
    const dest = out
      ? (n * 7 + Math.floor(n / 10) * 3) % 10
      : n % 5 < 2
        ? 1 + (Math.floor(n / 5 + (n % 5)) % 3)
        : 0;
    const path = (out ? outbound : inbound)[origin][dest];
    const interval = out ? 1.46 : 1.23;
    const center = n * interval - 140;
    const pad = (x) => String(x + 1).padStart(2, "0");
    return {
      out,
      n,
      id: (out ? "OB-" : "IB-") + String(n + 1).padStart(6, "0"),
      path,
      center,
      origin,
      dest,
      start: center + path.start / rate,
      // Three minutes at a QA bench include deceleration and the operator's check.
      end: center + path.end / rate + (!out && dest ? 3 : 0),
      source: (out ? "AL" : "R") + pad(origin),
      target: out ? "S" + pad(dest) : dest ? "QA 0" + dest : "AS/RS",
    };
  }
  function locate(t, time) {
    const d = (time - t.center) * rate,
      path = t.path;
    const { p, seg } = path.sample(d),
      a = path.sample(d - 0.32).p,
      b = path.sample(d + 0.32).p;
    if (!t.out && t.dest && d >= path.end) {
      const age = time - (t.end - 3);
      const fraction = Math.max(0, Math.min(1, age / 0.85));
      const position = path.sample(path.end).p;
      position[2] += 1.31 * (1 - (1 - fraction) ** 2);
      position[1] += 0.08 * fraction;
      return {
        ...t,
        p: position,
        seg: age < 0.85 ? "质检接箱" : "台面复核",
        yaw: -Math.PI / 2,
        rise: 0,
        progress: Math.min(1, (time - t.start) / (t.end - t.start)),
      };
    }
    return {
      ...t,
      p,
      seg,
      yaw: Math.atan2(a[2] - b[2], b[0] - a[0]),
      rise: Math.atan2(b[1] - a[1], Math.hypot(b[0] - a[0], b[2] - a[2])),
      progress: Math.max(0, Math.min(1, (time - t.start) / (t.end - t.start))),
    };
  }
  function active(time) {
    const list = [];
    for (const out of [false, true]) {
      const k = Math.floor((time + 140) / (out ? 1.46 : 1.23));
      for (let n = Math.max(0, k - 60); n <= k + 65; n++) {
        const t = ticket(out, n);
        if (t.start <= time && time < t.end) list.push(locate(t, time));
      }
    }
    return list;
  }
  function counts(base, time, out) {
    const first = Math.max(
      0,
      Math.floor((base + 140) / (out ? 1.46 : 1.23)) - 60,
    );
    const last = Math.ceil((time + 140) / (out ? 1.46 : 1.23)) + 65;
    const sources = Array(out ? 6 : 4).fill(0),
      targets = Array(out ? 10 : 4).fill(0),
      hours = Array(9).fill(0);
    let started = 0,
      finished = 0,
      carry = 0;
    for (let i = first; i <= last; i++) {
      const t = ticket(out, i);
      if (t.start < base && t.end >= base) carry++;
      if (t.start >= base && t.start <= time) {
        started++;
        sources[t.origin]++;
      }
      if (t.end >= base && t.end <= time) {
        finished++;
        targets[t.dest]++;
        hours[Math.min(8, Math.floor((t.end - base) / 60))]++;
      }
    }
    return { sources, targets, hours, started, finished, carry };
  }
  return {
    tracks,
    rate,
    active,
    ticket,
    locate,
    counts,
    dockZ,
    inbound,
    outbound,
  };
}
if (typeof module !== "undefined" && module.exports)
  module.exports = { createOmniFlow, omniPath };
