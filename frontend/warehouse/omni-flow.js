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
  // Project each join onto the actual filleted path, including its bends.
  function nearest(target) {
    let best = Infinity,
      d = 0;
    for (let j = 1; j < pts.length; j++) {
      const a = pts[j - 1],
        b = pts[j],
        len = lengths[j] - lengths[j - 1];
      if (!len) continue;
      const dot = target.reduce(
        (sum, x, k) => sum + (x - a[k]) * (b[k] - a[k]),
        0,
      );
      const f = Math.min(1, Math.max(0, dot / (len * len))),
        error = distance(target, mix(a, b, f));
      if (error < best) {
        best = error;
        d = lengths[j - 1] + len * f;
      }
    }
    return d;
  }
  return { length, at, nearest };
}

// The ground plan uses its own drawing units; every other level uses metres.
// North is -Z. West/east are -X/+X. One record drives all camera views.
const groundScale = 0.65,
  omniDock = (k) => -31 + 9 * k,
  omniDoor = (j) => -53 + 4.55 * j,
  northLine = (k) => 4.5 - 2.2 * k,
  aisleX = (j) => (j - 8.5) * 2.82,
  srmPort = 6 + (4 * 1.35) / 1.55,
  ringZ = 15.1,
  sendHeight = 3.55,
  linkX = (side, out) => side * (12 + (out ? 0.91 : -0.91));
function omniColumns() {
  return Array.from({ length: 40 }, (_, n) => [
    -50 + Math.floor(n / 5) * 14,
    -53 + (n % 5) * 12.5,
  ]);
}
function omniStaging() {
  const groups = { chutes: [], rear: [], fc: [], ph: [] };
  for (let k = 0; k < 10; k++)
    for (let s of [-1, 1])
      for (let n = 0; n < 15; n++)
        groups.chutes.push([omniDock(k) + s * 2.22, 40 + n * 1.01, k]);
  for (let k = 0; k < 28; k++)
    for (let n = 0; n < 3; n++)
      groups.rear.push([-31.4 + 3.02 * k, 31 + n * 2.18]);
  for (let k = 0; k < 14; k++)
    for (let n = 0; n < 18; n++)
      groups.fc.push([
        [
          10.6, 13.23, 15.86, 18.49, 21.59, 24.3, 27, 29.7, 32.4, 35.6, 38.3,
          41, 43.7, 46.4,
        ][k],
        -24.6 + 1.26 * n,
      ]);
  for (let k = 0; k < 17; k++)
    for (let n = 0; n < 15; n++) groups.ph.push([-28 + 4.68 * k, 9 + n * 1.24]);
  return groups;
}
function omniSpiral(side, p) {
  const theta = p * Math.PI * 16;
  return [
    22 * side + side * 2.33 * Math.sin(theta),
    1 + 20 * p,
    25 - 2.33 * Math.cos(theta),
  ];
}
// Start on the rear straight, next to the first crane. The same closed
// stadium supplies the lower intake loop and the upper shipping loop.
function frontRing(y) {
  const r = 2.5,
    end = 24,
    arc = Math.PI * r,
    half = 2 * end + arc,
    length = 2 * half;
  function at(d) {
    d = ((d % length) + length) % length;
    const s = d < half ? 1 : -1,
      a = d % half;
    if (a <= 2 * end) return [s * (a - end), y, ringZ + r * (1 - s)];
    const u = (a - 2 * end) / r;
    return [s * (end + r * Math.sin(u)), y, ringZ + r - s * r * Math.cos(u)];
  }
  return { length, at, back: (x) => x + end, front: (x) => half + end - x };
}
function createOmniFlow() {
  const receive = frontRing(1),
    send = frontRing(sendHeight),
    tracks = [];
  function line(deck, style, nodes, r = 1.4) {
    const path = omniPath(nodes, r);
    tracks.push({ deck, style, nodes, r, path });
    return path;
  }
  const range = (n, f) => Array.from({ length: n }, (_, k) => f(k));
  const south = range(4, (k) => {
    const x = omniDoor(k),
      u = k < 2 ? -47 : -41;
    return line("G", "blue", [
      [x, 1, 57],
      [x, 1, 47],
      [x, 4.9, 34],
      [u, 4.9, 30],
      [u, 4.9, 24],
    ]);
  });
  // All four approaches reach the same induction before the six branches.
  const sorterNodes = [
    [-41, 4.9, 24],
    [-51, 4.9, 24],
    [-51, 4.9, 5],
    [-15, 4.9, 5],
    [-15, 4.9, 24],
    [-41, 4.9, 24],
  ];
  const receiving = line("G", "sorter", sorterNodes, 3.5);
  const north = range(6, (k) => {
    const x = -19 - k * 5,
      u = northLine(k);
    return line(
      "G",
      "blue",
      [
        [x, 4.9, 5],
        [x, 4.9, -2 - k * 2.13],
        [u, 4.9, -9.1 - k * 2.13],
        [u, 4.9, -26],
        [u, 6.4 / groundScale, -46],
      ],
      2.2,
    );
  });
  const receiveStart = south.map((p) => receiving.nearest(p.at(p.length)));
  const receiveExit = north.map((p) => receiving.nearest(p.at(0)));
  // Six inductions merge onto a transverse diverter, with one throat per corridor.
  for (const side of [-1, 1]) {
    const x = linkX(side, false);
    line(
      "P1",
      "blue",
      [
        [0, 1, -34.9],
        [x, 1, -34.9],
        [x, 1, -37.7],
      ],
      1,
    );
  }
  const split = range(6, (k) => {
    const x = northLine(k) * groundScale;
    const throat = [
      [x, 0, -29.9],
      [x, 1, -32],
      [x, 1, -34.9],
    ];
    line("P1", "blue", throat, 1);
    return [-1, 1].map((side) => {
      const u = linkX(side, false);
      return omniPath([...throat, [u, 1, -34.9], [u, 1, -37.7]], 1);
    });
  });
  const corridors = [-1, 1].map((side) => {
    const x = linkX(side, false);
    return line("A0", "blue", [
      [x, 7.4, 42],
      [x, 7.4, 40],
      [x, 1, 28],
      [x, 1, 26],
    ]);
  });
  const direct = [-1, 1].map((s) =>
    line("A0", "blue", [
      [linkX(s, false), 1, 26],
      [linkX(s, false), 1, ringZ + 5],
    ]),
  );
  const transfer = line("A0", "blue", [
    [linkX(-1, false), 1, 26],
    [-16, 1, 26],
    [-19, 1, 22.67],
    [-22, 1, 22.67],
  ]);
  const lifted = line("A1", "blue", [
    [-22, 1, 22.67],
    [-22, 1, ringZ + 5],
  ]);
  const returns = [0, 1].map((f) =>
    [-1, 1].map((side) => {
      const x = linkX(side, true),
        height = 6.4 * (f + 1) + 1 - f * 20;
      return line("A" + f, "orange", [
        [x, sendHeight, ringZ + 5],
        [x, sendHeight, 27],
        [x, height, 40],
        [x, height, 42],
      ]);
    }),
  );
  const order = [1, 2].map((f) => {
    const deck = "P" + f;
    const full = line(deck, "orange", [
      [linkX(-1, true), 1, -37.7],
      [linkX(-1, true), 1, -28],
      [-31, 1, -24],
      [-31, 1, 24],
      [-8, 1, 31],
      [0, 1, 31],
    ]);
    const replenish = line(deck, "blue", [
      [linkX(1, true), 1, -37.7],
      [linkX(1, true), 1, -27],
      [30, 1, -23],
      [30, 1, 6],
    ]);
    const picks = range(4, (k) => {
      const x = -21 + 14 * k;
      return line(
        deck,
        "blue",
        [
          [30, 1, 6],
          [x, 1, 6],
          [x, 1, 13],
          [x, 1, 22],
        ],
        1.4,
      );
    });
    const pack = range(4, (k) =>
      line(deck, "orange", [
        [-21 + 14 * k, 1, 22],
        [-21 + 14 * k, 1, 27],
        [0, 1, 31],
      ]),
    );
    return { full, replenish, picks, pack };
  });
  // A common overhead spine feeds six labellers. Only draw the trunk once.
  const spine = [
    [0, 8.1, 31 / groundScale],
    [0, 8.1, 43],
    [-10, 7.6, 43],
    [-10, 7.6, 14],
  ];
  line("G", "orange", [...spine, [30, 7.6, 14], [30, 4.9, 29]], 2);
  const feeds = range(6, (k) => {
    const x = 30 - 7 * k;
    if (k)
      line(
        "G",
        "orange",
        [
          [x - 4.2, 7.6, 14],
          [x, 7.6, 14],
          [x, 4.9, 29],
        ],
        2,
      );
    return omniPath([...spine, [x, 7.6, 14], [x, 4.9, 29]], 2);
  });
  const shipping = line(
    "G",
    "sorter",
    [
      [-6, 4.9, 29],
      [54, 4.9, 29],
      [54, 4.9, 37],
      [-34.5, 4.9, 37],
      [-34.5, 4.9, 29],
      [-6, 4.9, 29],
    ],
    2,
  );
  const chutes = range(10, (k) =>
    line("G", "chute", [
      [omniDock(k), 4.9, 37],
      [omniDock(k), 4.9, 40],
      [omniDock(k), 1, 51],
      [omniDock(k), 1, 57],
    ]),
  );
  const shipStart = feeds.map((p) => shipping.nearest(p.at(p.length)));
  const shipExit = chutes.map((p) => shipping.nearest(p.at(0)));
  function point(deck, p, state) {
    return { deck, p, state };
  }
  function move(deck, path, q, state) {
    return point(deck, path.at(path.length * q), state);
  }
  function along(ring, a, b, q) {
    return ring.at(
      a + (b >= a ? b - a : b - a + ring.length) * Math.min(1, Math.max(0, q)),
    );
  }
  function incoming(o, time) {
    const t = time - o.born,
      side = o.inSide < 0 ? 0 : 1,
      k = o.line,
      h = o.upper ? 40 : 30;
    const via = side
      ? "东廊直入 1F"
      : o.upper
        ? "西廊螺旋至 2F"
        : "西廊直入 1F";
    if (t < 4)
      return move("G", south[o.door], t / 4, "收货门 R0" + (o.door + 1));
    if (t < 9) {
      const start = receiveStart[o.door],
        exit = receiveExit[k];
      return point(
        "G",
        receiving.at(start + ((exit - start) * (t - 4)) / 5),
        "收货分拣 · L0" + (k + 1),
      );
    }
    if (t < 18)
      return move(
        "G",
        north[k],
        (t - 9) / 9,
        "北区 L0" + (k + 1) + " → OMNI 2F",
      );
    if (t < 23)
      return move("P1", split[k][side], (t - 18) / 5, "二楼分流 · " + via);
    if (t < 26)
      return move("A0", corridors[side], (t - 23) / 3, "下层 · " + via);
    if (t < 30)
      return move("A0", o.upper ? transfer : direct[side], (t - 26) / 4, via);
    if (o.upper && t < 39)
      return point("A0", omniSpiral(-1, (t - 30) / 9), via);
    if (o.upper && t < 40) return move("A1", lifted, t - 39, "螺旋出口 · 2F");
    const u = (t - h) / (o.route.at(-1)[0] - h);
    return point(
      o.upper ? "A1" : "A0",
      along(
        receive,
        receive.front(o.upper ? -22 : linkX(o.inSide, false)),
        receive.back(aisleX(o.cell)),
        u,
      ),
      u >= 1 ? "等待堆垛机" : "下层收货环线 · " + via,
    );
  }
  function outgoing(o, time) {
    const t = time - o.sent,
      f = Math.floor(o.index / 18),
      s = o.outSide,
      side = s < 0 ? 0 : 1;
    const way = s < 0 ? "西廊整箱" : "东廊零拣",
      deck = "P" + (f + 1),
      n = o.cell % 4,
      job = order[f];
    if (t < 12)
      return point(
        "A" + f,
        along(
          send,
          send.back(aisleX(o.cell)),
          send.front(linkX(s, true)),
          t / 12,
        ),
        "上层出货环线 · " + way,
      );
    if (t < 15)
      return move(
        "A" + f,
        returns[f][side],
        (t - 12) / 3,
        way + " → OMNI " + (f + 2) + "F",
      );
    if (t >= 29 && t < 30) {
      const y = 1 + (t - 29) * (8.1 * groundScale - (f + 1) * 6.4 - 1);
      return point(deck, [0, y, 31], "下送发运 · OMNI 1F");
    }
    if (t < 29) {
      if (s < 0)
        return move(deck, job.full, (t - 15) / 14, "整箱直通 · 下送发运");
      if (t < 21)
        return move(deck, job.replenish, (t - 15) / 6, "东廊 · 鞋盒补货");
      if (t < 26)
        return move(
          deck,
          job.picks[n],
          (t - 21) / 5,
          "零拣 · 工位 0" + (n + 1),
        );
      return move(deck, job.pack[n], (t - 26) / 3, "包装复核 · 下送发运");
    }
    const k = o.cell % 6;
    if (t < 35) return move("G", feeds[k], (t - 30) / 5, "整单贴标");
    if (t < 42) {
      const start = shipStart[k],
        end = shipExit[o.dock];
      return point(
        "G",
        shipping.at(start + ((end - start) * (t - 35)) / 7),
        "发货分拣 · " + (8310 - o.dock),
      );
    }
    return move(
      "G",
      chutes[o.dock],
      (t - 42) / 5,
      8310 - o.dock + " → 门 " + (88 + o.dock),
    );
  }
  return { tracks, receive, send, incoming, outgoing, receiving, shipping };
}
const omniFlow = createOmniFlow();
if (typeof module !== "undefined" && module.exports)
  module.exports = {
    omniPath,
    omniFlow,
    omniStaging,
    omniSpiral,
    omniDock,
    omniDoor,
    omniColumns,
    linkX,
    frontRing,
    aisleX,
  };
