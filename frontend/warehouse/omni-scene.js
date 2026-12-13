// OMNI 1F is a single continuous model. The exploded deck, plan, closeups
// and carton camera all reference the same transforms and path distances.
function buildOmniFloor({ group, batch, cube, owner }) {
  const T = THREE,
    plan = group(owner),
    flow = createOmniFlow(),
    scale = 0.608;
  plan.scale.setScalar(scale);
  plan.position.y = 0.409;
  const navy = 0x15263d,
    ink = 0x0d1b31,
    blue = 0x234bc4,
    indigo = 0x435fad,
    silver = 0xafc3df,
    steel = 0x475f83,
    white = 0xdfe9f7,
    wall = 0xbecde6,
    cyan = 0x45dfff,
    amber = 0xff824c,
    gold = 0xffb84c,
    tan = 0xc99e68;
  const tube = new T.CylinderGeometry(0.5, 0.5, 1, 10),
    trim = group(plan),
    facades = [],
    projected = new T.Vector3();
  const axis = new T.Object3D();
  // Local graphic textures remain available in the standalone file.
  function texture(w, h, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d"), w, h);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    return map;
  }
  function sign(
    text,
    x,
    y,
    z,
    w,
    h,
    angle = 0,
    color = "#193358",
    fg = "#f1fbff",
    flat = false,
  ) {
    const map = texture(512, 96, (c, W, H) => {
      c.fillStyle = color;
      c.fillRect(0, 0, W, H);
      c.fillStyle = fg;
      c.font = "700 59px Arial";
      c.textAlign = "center";
      c.textBaseline = "middle";
      c.fillText(text, 256, 51, 482);
    });
    const s = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    s.position.set(x, y, z);
    s.rotation.y = angle;
    if (flat) s.rotation.x = -Math.PI / 2;
    trim.add(s);
    return s;
  }
  const floorMap = texture(1024, 1536, (c, w, h) => {
    c.fillStyle = "#344160";
    c.fillRect(0, 0, w, h);
    for (let j = 0; j < 6; j++)
      for (let k = 0; k < 4; k++) {
        let x = 128 + k * 256,
          z = 121 + j * 256;
        const light = c.createRadialGradient(x, z, 3, x, z, 165);
        light.addColorStop(0, "#adbcdc33");
        light.addColorStop(1, "#adcfff00");
        c.fillStyle = light;
        c.fillRect(x - 165, z - 165, 330, 330);
      }
    c.fillStyle = "#1d304640";
    for (let x = 0; x < w; x += 64) c.fillRect(x, 0, 1, h);
    for (let y = 0; y < h; y += 64) c.fillRect(0, y, w, 1);
    const edge = c.createLinearGradient(0, 0, w, 0);
    edge.addColorStop(0, "#040f24a0");
    edge.addColorStop(0.06, "#040f2400");
    edge.addColorStop(0.94, "#040f2400");
    edge.addColorStop(1, "#040f2499");
    c.fillStyle = edge;
    c.fillRect(0, 0, w, h);
  });
  const floor = new T.Mesh(
    new T.PlaneGeometry(90, 130.8),
    new T.MeshStandardMaterial({
      map: floorMap,
      roughness: 0.52,
      metalness: 0.09,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  plan.add(floor);
  // The two dock banks face west. The lintels and jambs leave actual openings.
  const doors = [-55, -49, -43, -37, ...flow.dockZ.map((z) => z + 1.5)];
  const west = group(plan);
  batch(west, (b) => {
    let prev = -65;
    for (const [i, z] of doors.entries()) {
      const x = -44.6,
        lo = z - 1.94,
        hi = z + 1.94;
      b(x, 4.17, (prev + lo) / 2, 0.74, 8.34, lo - prev, wall);
      prev = hi;
      b(x, 6.69, z, 0.71, 3.32, 3.89, wall);
      b(x - 0.49, 2.5, z, 0.13, 5.04, 3.92, ink);
      b(x + 0.18, 4.22, z, 0.21, 1.49, 3.84, steel);
      for (let j = 0; j < 13; j++)
        b(x + 0.31, 3.54 + j * 0.116, z, 0.07, 0.057, 3.81, silver);
      b(x + 0.37, 3.48, z, 0.1, 0.11, 3.94, navy);
      for (const side of [-1, 1]) {
        b(x + 0.45, 2.49, z + side * 1.96, 0.22, 4.98, 0.21, steel);
        b(x + 1.12, 0.7, z + side * 1.72, 0.22, 1.4, 0.22, gold, tube);
        b(x + 1.12, 1.12, z + side * 1.72, 0.226, 0.24, 0.226, ink, tube);
        b(-42, 0.03, z + side * 2.12, 5, 0.04, 0.077, white);
      }
      b(x + 0.6, 2.69, z + 2.23, 0.28, 0.81, 0.31, navy);
      b(x + 0.76, 2.9, z + 2.23, 0.08, 0.19, 0.16, 0x28ffbf);
    }
    b(-44.6, 4.17, (65 + prev) / 2, 0.74, 8.34, 65 - prev, wall);
    for (let k = -60; k < 64; k += 12) {
      b(-44.18, 7.17, k, 0.14, 1.28, 6.9, steel);
      for (let j = 0; j < 6; j++)
        b(-44.04, 6.64 + j * 0.213, k, 0.21, 0.075, 6.94, white);
    }
    b(-44.15, 8.32, 0, 0.47, 0.28, 130, white);
  });
  facades.push([west, -1, 0]);
  for (const [i, z] of doors.entries()) {
    const label = sign(
      (i < 4 ? "R  " : "S  ") + String(i < 4 ? i + 1 : i - 3).padStart(2, "0"),
      -44.12,
      5.63,
      z,
      2.55,
      0.82,
      Math.PI / 2,
      i < 4 ? "#1648a0" : "#293d58",
    );
    west.add(label);
  }
  for (let [sx, sz] of [
    [0, -1],
    [0, 1],
    [1, 0],
  ]) {
    const g = group(plan);
    facades.push([g, sx, sz]);
    batch(g, (b) => {
      const x = 44.65 * sx,
        z = 65 * sz,
        len = sx ? 130 : 89;
      b(x, 4.2, z, sx ? 0.6 : len, 8.4, sx ? len : 0.6, wall);
      b(x, 8.38, z, sx ? 0.88 : len, 0.21, sx ? len : 0.91, white);
      b(x, 0.46, z, sx ? 0.82 : len, 0.88, sx ? len : 0.82, steel);
      for (let u = -len / 2 + 4; u < len / 2; u += 8) {
        b(
          x - sx * 0.41 + (sz ? u : 0),
          4.2,
          z - sz * 0.41 + (sx ? u : 0),
          sx ? 0.17 : 0.085,
          8.35,
          sx ? 0.085 : 0.17,
          0x9caed0,
        );
        for (let j = 0; j < 4; j++)
          b(
            x - sx * 0.45 + (sz ? u : 0),
            6.6 + j * 0.22,
            z - sz * 0.45 + (sx ? u : 0),
            sx ? 0.07 : 3.43,
            0.087,
            sx ? 3.43 : 0.07,
            steel,
          );
      }
    });
  }
  sign("OMNI   /   INBOUND", -15, 5.3, -64.43, 12, 1.55);
  sign("01    /    RECEIVING SORTER", 10, 5.55, -64.43, 13.3, 1.35);
  sign("AS/RS      ↑", 36, 6.62, -64.37, 6, 1.04, 0, "#143c61", "#6de8fe");
  function stair(b, x, y, z, count) {
    for (let j = 0; j < count; j++) {
      const t = (j + 0.5) / count;
      b(x, y * (1 - t), z + j * 0.32, 1.51, 0.13, 0.34, steel);
      b(x, y * (1 - t) + 0.065, z + j * 0.32 + 0.14, 1.5, 0.041, 0.047, white);
      if (j % 3 === 0)
        for (const s of [-1, 1])
          b(
            x + s * 0.75,
            y * (1 - t) + 0.49,
            z + j * 0.32,
            0.065,
            1,
            0.065,
            silver,
          );
    }
    for (const s of [-1, 1])
      b(x + s * 0.75, y / 2 + 1, z + count * 0.16, 0.067, 0.07, 0.07, silver);
    for (let j = 0; j < count; j++)
      for (const s of [-1, 1])
        b(
          x + s * 0.75,
          y * (1 - (j + 0.5) / count) + 1.01,
          z + j * 0.32,
          0.39,
          0.082,
          0.082,
          gold,
          cube,
          -Math.PI / 2,
          -Math.atan2(y, count * 0.32),
        );
  }
  function platform(b, x, z, w, d, y, stairAt = null) {
    b(x, y - 0.29, z, w, 0.52, d, steel);
    b(x, y - 0.012, z, w, 0.06, d, 0x98abc5);
    for (let i = -w / 2 + 0.3; i < w / 2; i += 0.36)
      b(x + i, y + 0.03, z, 0.026, 0.035, d, silver);
    for (const s of [-1, 1]) {
      for (let k = 0; k < 4; k++)
        b(
          x + s * (w / 2 - 0.29),
          y / 2,
          z + (k / 3 - 0.5) * (d - 1),
          0.24,
          y,
          0.24,
          ink,
        );
      const edges =
        s > 0 && stairAt != null
          ? [
              [x - w / 2, stairAt - 0.8],
              [stairAt + 0.8, x + w / 2],
            ]
          : [[x - w / 2, x + w / 2]];
      for (const [lo, hi] of edges) {
        const count = Math.ceil((hi - lo) / 1.5);
        for (let j = 0; j <= count; j++)
          b(
            lo + (j * (hi - lo)) / count,
            y + 0.5,
            z + (s * d) / 2,
            0.077,
            1,
            0.077,
            silver,
          );
        for (const h of [0.18, 0.57, 1])
          b(
            (lo + hi) / 2,
            y + h,
            z + (s * d) / 2,
            hi - lo,
            0.071,
            0.068,
            h === 1 ? gold : white,
          );
      }
      b(x, y - 0.4, z + s * (d / 2 - 0.01), w, 0.24, 0.18, navy);
    }
  }
  function scan(b, x, z, label) {
    const color = label ? amber : cyan;
    for (const s of [-1, 1]) {
      b(x, 5.18, z + s * 1.08, 0.88, 2.67, 0.27, navy);
      b(x - 0.03, 5.34, z + s * 1.08, 0.71, 2.42, 0.3, white);
      b(x - 0.03, 5.35, z + s * 0.91, 0.34, 1.9, 0.066, color);
      b(x + 0.47, 5.86, z + s * 1.1, 0.12, 0.38, 0.32, ink);
      b(x + 0.55, 5.86, z + s * 1.1, 0.046, 0.17, 0.17, cyan);
    }
    b(x, 6.47, z, 1.27, 0.41, 2.62, white);
    b(x, 6.14, z, 0.53, 0.35, 1.02, ink);
    b(x, 6.01, z, 0.28, 0.15, 0.76, color);
    b(x, 6.8, z + 0.88, 0.14, 0.54, 0.14, navy, tube);
    b(x, 7.04, z + 0.88, 0.18, 0.25, 0.18, 0x28ffbe, tube);
    if (label) {
      b(x - 1.7, 5.91, z + 0.98, 1.98, 1.38, 0.92, white);
      b(x - 1.49, 5.95, z + 1.47, 1, 0.67, 0.08, ink);
      b(x - 1.49, 5.95, z + 1.52, 0.84, 0.49, 0.03, blue);
      b(x - 1.71, 5.56, z + 0.17, 0.56, 0.42, 0.92, steel);
    }
  }
  function pallet(b, x, z, qty) {
    b(x, 0.18, z, 2.22, 0.34, 1.87, blue);
    for (let i = 0; i < qty; i++)
      for (let j = 0; j < 4; j++) {
        const a = x + ((j % 2) - 0.5) * 1.03,
          c = z + (Math.floor(j / 2) - 0.5) * 0.86;
        b(a, 0.73 + i * 0.78, c, 0.98, 0.74, 0.81, tan);
        b(a, 1.11 + i * 0.78, c, 0.985, 0.026, 0.113, 0xf0d8a3);
        b(a + 0.23, 0.76 + i * 0.78, c + 0.415, 0.26, 0.22, 0.026, white);
      }
  }
  batch(trim, (b) => {
    for (let i = 0; i < 4; i++) {
      const z = doors[i];
      for (let j = 0; j < 3; j++) {
        b(
          -39.12 + 3.4 * j,
          0.6,
          z,
          3.48,
          0.75 - 0.08 * j,
          2.13 - 0.12 * j,
          blue,
        );
        b(-39.12 + 3.4 * j, 0.86, z, 3.37, 0.1, 2.18 - 0.12 * j, indigo);
      }
      for (let s of [-1, 1])
        b(-37.4, 0.04, z + s * 2.58, 12.9, 0.036, 0.089, silver);
    }
    for (const x of [-29, 0, 20]) {
      b(x, 4.15, -63.3, 5.9, 8.31, 2.38, white);
      b(x, 3.38, -62.06, 4.21, 6.64, 0.12, steel);
      for (let j = 0; j < 30; j++)
        b(x, 0.33 + j * 0.2, -61.97, 4.16, 0.071, 0.095, wall);
    }
    b(36, 4.97, -64.57, 4.3, 2.93, 0.26, navy);
    for (let k = 0; k < 6; k++)
      b(44.28, 4.84, -17 + k * 2.05, 0.29, 2.02, 1.94, ink);
    platform(b, -5.6, -46, 11.9, 19.3, 3.49, -8.9);
    stair(b, -8.9, 3.5, -36.28, 18);
    for (let k = 0; k < 2; k++) {
      let z = -52 + 12 * k;
      scan(b, -5.95, z, false);
      b(-3.76, 4.14, z + 1.55, 1.17, 1.11, 0.75, white);
      b(-3.76, 5.01, z + 1.55, 0.14, 0.93, 0.14, navy);
      b(-3.76, 5.28, z + 1.55, 1.04, 0.69, 0.11, ink);
      b(-3.76, 5.28, z + 1.63, 0.9, 0.54, 0.05, blue);
      for (let i = 0; i < 4; i++) {
        b(-9 + i * 2.56, 4.09, z - 1.01, 0.48, 0.45, 0.44, blue);
        b(-8.9 + i * 2.56, 4.09, z - 1.23, 0.23, 0.39, 0.18, steel, tube);
      }
    }
    for (let x of [10, 16, 22]) {
      b(x, 0.53, -26, 2.83, 1.05, 1.73, white);
      b(x, 1.1, -26, 2.85, 0.11, 1.76, steel);
      b(x + 0.91, 1.73, -26.58, 0.12, 1.32, 0.13, navy);
      b(x + 0.91, 2.12, -26.45, 1.06, 0.65, 0.14, ink);
      b(x + 0.91, 2.12, -26.37, 0.91, 0.54, 0.04, blue);
      pallet(b, x - 1.63, -29.6, 2);
    }
    for (let k = 0; k < 6; k++) {
      const z = -4 + 9 * k;
      platform(b, -4.95, z, 9.27, 4.84, 3.5, k % 2 === 1 ? -8.1 : null);
      scan(b, -4.45, z, true);
      if (k % 2 === 1) stair(b, -8.1, 3.5, z + 2.49, 18);
    }
    for (let k = 0; k < 10; k++) {
      const z = flow.dockZ[k] + 1.5;
      b(-41, 0.64, z, 6.26, 0.67, 2.14, blue);
      b(-41, 0.91, z, 6.22, 0.14, 2.19, indigo);
      for (let s of [-1, 1])
        b(-39.3, 0.024, z + s * 2.2, 10.1, 0.032, 0.091, white);
    }
    // Consolidation and packing islands on the east side.
    for (let i = 0; i < 6; i++) {
      const z = 1.2 + i * 7.54;
      for (let j = 0; j < 5; j++) {
        const x = 25 + j * 3.13;
        for (let s of [-1, 1])
          b(x + s * 1.35, 0.03, z, 0.063, 0.044, 3.43, silver);
        b(x, 0.03, z - 1.71, 2.69, 0.035, 0.063, silver);
        if ((i * 5 + j * 3) % 7 < 4) pallet(b, x, z, 1 + ((i + j) % 3));
      }
      b(40.8, 0.6, z, 2.03, 1.18, 4.2, white);
      b(40.8, 1.25, z, 2.26, 0.18, 4.3, navy);
      b(41.5, 1.78, z - 1.34, 0.14, 1.25, 0.12, silver);
      b(41.47, 2.37, z - 1.34, 0.27, 0.75, 1.08, blue);
      b(40.31, 1.79, z + 0.85, 1.1, 0.94, 1.27, tan);
    }
    for (let x of [22.74, 38.6, 43]) b(x, 0.025, 19, 0.12, 0.028, 48, gold);
    for (let j = -2; j < 44; j += 4) b(23.28, 0.035, j, 0.081, 0.033, 2, white);
    for (const [x, z, w, d] of [
      [31, 55, 25, 19],
      [-2, 59, 17, 11],
      [-38, 59, 12, 9],
    ]) {
      b(x, 2.55, z, w, 5.1, d, wall);
      b(x, 5.24, z, w + 0.21, 0.31, d + 0.21, white);
      for (let k = -w / 2 + 1; k < w / 2; k += 2)
        b(x + k, 2.41, z - d / 2, 1.72, 1.86, 0.12, steel);
    }
  });
  for (let j = 0; j < 3; j++)
    sign("QA   0" + (j + 1), 22 - j * 6, 1.05, -25.11, 2.65, 0.58);
  for (let j = 0; j < 6; j++)
    sign(
      "AL   /   0" + (j + 1),
      -4.44,
      6.49,
      -2.76 + j * 9,
      1.53,
      0.38,
      0,
      "#e65b24",
    );
  sign(
    "OMNI    01    /    PACKING",
    31,
    0.041,
    43.1,
    14,
    1.47,
    0,
    "#31435f",
    "#e4edff",
    true,
  );
  // Extrude the continuous top ribbon along the sampled centreline. Path
  // normals are shared at joins, so the rail stays flush around bends.
  const arrows = texture(512, 128, (c, w, h) => {
    c.lineCap = "round";
    c.lineJoin = "round";
    c.shadowBlur = 14;
    c.shadowColor = "#45eaff";
    c.strokeStyle = "#b3fcff";
    c.lineWidth = 12;
    for (let x of [158, 210, 262]) {
      c.beginPath();
      c.moveTo(x, 22);
      c.lineTo(x + 33, 64);
      c.lineTo(x, 106);
      c.stroke();
    }
  });
  arrows.wrapS = T.RepeatWrapping;
  const paths = {};
  const ribbons = group(plan);
  function strip(type, a, b, c, d, u, v) {
    const p = (paths[type] ??= { p: [], uv: [], indices: [] });
    const k = p.p.length / 3;
    p.p.push(...a, ...b, ...c, ...d);
    p.uv.push(u, 0, u, 1, v, 1, v, 0);
    p.indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  function side(track, d, w, h) {
    const [x, y, z] = track.at(d),
      a = track.at(d - 0.075),
      b = track.at(d + 0.075);
    const angle = Math.atan2(b[2] - a[2], b[0] - a[0]);
    return [x - Math.sin(angle) * w, y + h, z + Math.cos(angle) * w];
  }
  function between(b, p, q, w, h, offset, color) {
    const dx = q[0] - p[0],
      dy = q[1] - p[1],
      dz = q[2] - p[2],
      r = Math.hypot(dx, dz);
    b(
      (p[0] + q[0]) / 2,
      (p[1] + q[1]) / 2 + offset,
      (p[2] + q[2]) / 2,
      Math.hypot(r, dy) + 0.016,
      h,
      w,
      color,
      cube,
      Math.atan2(-dz, dx),
      Math.atan2(dy, r),
    );
  }
  batch(ribbons, (b) => {
    for (const track of flow.tracks) {
      const { style, length, at } = track,
        tray = style === "tray",
        hot = style === "amber",
        qa = style === "qa",
        ext = style === "extend";
      const w = tray ? 1.19 : ext ? 0.974 : 0.85;
      const n = Math.ceil(length / 0.58);
      for (let i = 0; i < n; i++) {
        const a = (i * length) / n,
          c = ((i + 1) * length) / n;
        const band = (name, l, r, h) =>
          strip(
            name,
            side(track, a, l, h),
            side(track, a, r, h),
            side(track, c, r, h),
            side(track, c, l, h),
            a / 5.92,
            c / 5.92,
          );
        band(tray ? "tray" : ext ? "extend" : "belt", -w, w, 0);
        if (!tray && !ext) band("arrows", -0.69, 0.69, 0.029);
        if (hot) {
          band("orange", -0.7, -0.62, 0.013);
          band("orange", 0.62, 0.7, 0.013);
        }
        if (tray) {
          const d = (a + c) * 0.5;
          const from = side(track, d, -w + 0.05, 0),
            to = side(track, d, w - 0.05, 0);
          between(b, from, to, 0.063, 0.047, 0.012, ink);
        }
        const p = at(a),
          q = at(c);
        between(b, p, q, w * 2, 0.24, -0.17, tray ? navy : steel);
        for (let s of [-1, 1]) {
          const l = side(track, a, w * s, 0),
            r = side(track, c, w * s, 0);
          between(
            b,
            l,
            r,
            0.107,
            0.28,
            -0.047,
            hot ? amber : qa ? white : silver,
          );
          if (!tray && !ext)
            between(b, l, r, 0.065, 0.065, 0.174, hot ? amber : white);
        }
      }
      if (qa) {
        // Closely spaced rollers at the low end of each gravity chute.
        for (let d = length - 2.55; d < length - 0.05; d += 0.19) {
          between(
            b,
            side(track, d, -w + 0.04, 0.04),
            side(track, d, w - 0.04, 0.04),
            0.154,
            0.074,
            0.0,
            silver,
          );
        }
      }
      if (ext) continue;
      for (let d = 1; d < length - 0.12; d += 3.9) {
        for (let s of [-1, 1]) {
          const [x, y, z] = side(track, d, s * (w - 0.095), 0);
          b(x, y * 0.48, z, 0.109, y - 0.18, 0.12, steel);
          b(x, 0.079, z, 0.36, 0.15, 0.38, navy);
          b(x, y - 0.56, z, 0.164, 0.42, 0.164, navy);
        }
        for (const off of [-0.37, -0.98]) {
          between(
            b,
            side(track, d, -w, 0),
            side(track, d, w, 0),
            0.104,
            0.087,
            off,
            steel,
          );
        }
      }
    }
  });
  for (const [key, data] of Object.entries(paths)) {
    const g = new T.BufferGeometry();
    g.setAttribute("position", new T.Float32BufferAttribute(data.p, 3));
    g.setAttribute("uv", new T.Float32BufferAttribute(data.uv, 2));
    g.setIndex(data.indices);
    g.computeVertexNormals();
    const m =
      key === "arrows"
        ? new T.MeshBasicMaterial({
            map: arrows,
            transparent: true,
            depthWrite: false,
            side: T.DoubleSide,
          })
        : new T.MeshStandardMaterial({
            color: {
              tray: 0x40548c,
              extend: 0x2237a5,
              belt: 0x263f6b,
              orange: 0xff884c,
            }[key],
            roughness: 0.6,
            side: T.DoubleSide,
          });
    const mesh = new T.Mesh(g, m);
    mesh.receiveShadow = key !== "arrows";
    ribbons.add(mesh);
  }
  // Slotted safety fences, scanner curtains, and threshold markings.
  const beams = group(plan);
  const beamMaterial = new T.MeshBasicMaterial({
    color: 0x46e8ff,
    transparent: true,
    opacity: 0.31,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  for (let z of [-52, -40]) {
    const screen = new T.Mesh(cube, beamMaterial);
    screen.position.set(-5.95, 5.24, z);
    screen.scale.set(0.064, 1.83, 1.8);
    beams.add(screen);
  }
  // Printed side labels and taped folding seams on the six carton faces.
  const cartonMap = texture(1024, 512, (c, w, h) => {
    c.fillStyle = "#c8965c";
    c.fillRect(0, 0, w, h);
    c.fillStyle = "#edbf84";
    c.fillRect(3, 3, 506, 506);
    c.fillRect(515, 3, 506, 506);
    c.fillStyle = "#ffdd9d";
    c.fillRect(222, 0, 66, 73);
    c.fillRect(512, 223, 512, 66);
    c.fillStyle = "#976137";
    c.fillRect(514, 253, 510, 4);
    c.fillRect(253, 0, 4, 58);
    c.fillStyle = "#fff9e9";
    c.fillRect(272, 163, 196, 281);
    c.fillRect(551, 44, 174, 140);
    c.fillStyle = "#213450";
    c.font = "bold 37px Arial";
    c.fillText("OMNI", 285, 211);
    c.font = "bold 22px Arial";
    c.fillText("LPN   /   01", 286, 248);
    for (let i = 0; i < 41; i++) {
      c.fillRect(289 + 4 * i, 282, (i % 3) + 1, 80);
      c.fillRect(567 + 3.4 * i, 92, (i % 2) + 1, 69);
    }
    c.fillRect(289, 383, 146, 7);
    c.fillRect(289, 402, 101, 5);
    c.fillRect(28, 31, 58, 32);
    c.fillRect(568, 66, 100, 8);
  });
  const original = new T.BoxGeometry(1.14, 0.88, 0.91),
    uv = original.attributes.uv;
  for (let i = 0; i < uv.count; i++)
    uv.setX(i, uv.getX(i) * 0.5 + (i >= 8 && i < 16 ? 0.5 : 0));
  const boxes = new T.InstancedMesh(
    original,
    new T.MeshStandardMaterial({ map: cartonMap, roughness: 0.82 }),
    160,
  );
  boxes.frustumCulled = false;
  boxes.boundingSphere = new T.Sphere(new T.Vector3(), 85);
  boxes.instanceMatrix.setUsage(T.DynamicDrawUsage);
  boxes.receiveShadow = true;
  plan.add(boxes);
  const shade = new T.InstancedMesh(
    new T.BoxGeometry(1.23, 0.012, 0.99),
    new T.MeshBasicMaterial({
      color: 0x08182e,
      transparent: true,
      opacity: 0.56,
    }),
    160,
  );
  shade.frustumCulled = false;
  plan.add(shade);
  const marker = new T.LineSegments(
    new T.EdgesGeometry(new T.BoxGeometry(1.27, 1.01, 1.04)),
    new T.LineBasicMaterial({ color: 0x4affff }),
  );
  plan.add(marker);
  marker.visible = false;
  const tints = [0xfffcf3, 0xffecd9, 0xfffaf0, 0xe7e1e6].map(
    (c) => new T.Color(c),
  );
  // Operators stay on the service side, clear of ramps and moving trays.
  const crew = [];
  function operatorAt(x, z, rotation) {
    const person = worker();
    bakeParts(person.g);
    plan.add(person.g);
    person.g.position.set(x, 0.02, z);
    person.g.rotation.y = rotation;
    crew.push({ person, rotation });
  }
  for (let i = 0; i < 3; i++) operatorAt(10 + i * 6, -24.75, Math.PI);
  for (let i = 0; i < 6; i++) operatorAt(39.24, 1.2 + i * 7.54, Math.PI / 2);
  let items = [],
    stamp = -1;
  function update(t, focused, camera, tracking) {
    if (stamp !== t) {
      stamp = t;
      items = flow.active(t);
      for (const [i, { person, rotation }] of crew.entries()) {
        const inspection =
          i < 3
            ? items.find(
                (item) =>
                  !item.out && item.dest === 3 - i && item.seg === "台面复核",
              )
            : null;
        const stretch =
          i < 3
            ? inspection
              ? Math.sin((Math.PI * (inspection.end - t)) / 2.15)
              : 0
            : 0.5 + 0.5 * Math.sin(t * 2.8 + i * 1.9);
        person.g.rotation.y = rotation + 0.4 * (stretch - 0.5);
        person.arms[0].rotation.x = -0.2 - 0.39 * stretch;
        person.arms[1].rotation.x = -0.27 - 0.2 * stretch;
      }

      boxes.count = shade.count = items.length;
      items.forEach((item, i) => {
        const [x, y, z] = item.p;
        axis.rotation.set(0, item.yaw, item.rise, "YXZ");
        axis.position.set(x, y, z);
        axis.translateY(0.051);
        axis.updateMatrix();
        shade.setMatrixAt(i, axis.matrix);
        axis.translateY(0.46);
        axis.updateMatrix();
        boxes.setMatrixAt(i, axis.matrix);
        boxes.setColorAt(i, tints[item.n % 4]);
      });
      boxes.instanceMatrix.needsUpdate =
        shade.instanceMatrix.needsUpdate =
        boxes.instanceColor.needsUpdate =
          true;
      arrows.offset.x = -((t * flow.rate) / 5.92) % 1;
      beamMaterial.opacity = 0.24 + 0.11 * Math.sin(t * 4);
    }
    marker.visible = !!tracking && t < tracking.end;
    if (tracking) {
      marker.position.set(...tracking.p);
      marker.position.y += 0.49;
      marker.rotation.set(0, tracking.yaw, tracking.rise, "YXZ");
    }
    const eye = projected.copy(camera.position);
    plan.worldToLocal(eye);
    for (let [g, x, z] of facades)
      g.visible = focused && eye.x * x + eye.z * z < (x ? 43 : 64);
  }
  function pick(ray) {
    const hit = ray.intersectObject(boxes, false)[0];
    return hit ? items[hit.instanceId] : null;
  }
  return {
    plan,
    flow,
    update,
    pick,
    get items() {
      return items;
    },
  };
}
