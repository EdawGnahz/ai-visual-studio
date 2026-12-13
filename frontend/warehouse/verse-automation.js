// Project the simulation's actual slots and moving forks into the campus aisle pitch.
function verseCranes({
  i,
  b,
  plan,
  cube,
  beam,
  belt,
  gate,
  sign,
  tag,
  part,
  carton,
  motions,
  sides,
  white,
  steel,
  blue,
  navy,
  ink,
  orange,
  gold,
  paper,
  green,
}) {
  const bank = cranes.slice(i * 18, i * 18 + 18),
    ax = (j) => (j - 8.5) * 2.82,
    z0 = 6 + (4 * 1.35) / 1.55,
    high = 3.45;
  const label = document.createElement("canvas");
  label.width = 256;
  label.height = 160;
  const ctx = label.getContext("2d");
  ctx.fillStyle = "#d9b785";
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = "#efcea0";
  ctx.fillRect(110, 0, 36, 160);
  ctx.fillStyle = "#fcfbef";
  ctx.fillRect(18, 54, 77, 58);
  ctx.fillStyle = "#39352b";
  ctx.fillRect(26, 61, 53, 5);
  for (let n = 0; n < 60; n += 4) ctx.fillRect(26 + n, 74, 1 + (n % 3), 26);
  const map = new THREE.CanvasTexture(label);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const stored = new THREE.InstancedMesh(
    cube,
    new THREE.MeshStandardMaterial({ map }),
    bank.length * 768,
  );
  const m = new THREE.Object3D(),
    versions = new Map();
  stored.frustumCulled = false;
  stored.castShadow = true;
  stored.receiveShadow = true;
  plan.add(stored);
  function stockFace(c, x) {
    const version = c.seq * 2 + Number(c.changed);
    if (versions.get(c) === version) return;
    versions.set(c, version);
    c.slots.forEach((value, k) => {
      const side = k < 384 ? -1 : 1;
      m.position.set(
        x + side,
        1.38 + Math.floor((k % 384) / 24) * 1.1,
        6 - (k % 24) * 1.35,
      );
      if (value) m.scale.set(0.69, 0.64, 1.05);
      else m.scale.setScalar(0);
      m.updateMatrix();
      stored.setMatrixAt(c.column * 768 + k, m.matrix);
    });
    stored.instanceMatrix.needsUpdate = true;
  }
  const port = (z) => 1 + (high - 1) * Math.max(0, (z - z0) / 5.6);
  for (const c of bank) {
    const x = ax(c.column);
    for (const s of sides) {
      const a = x + s;
      for (let l = 0; l < 16; l++) {
        b(a, 0.94 + l * 1.1, -9.525, 0.84, 0.14, 32.4, steel);
        b(a - s * 0.41, 0.96 + l * 1.1, -9.525, 0.05, 0.13, 32.4, white);
      }
      for (let k = 0; k <= 24; k += 2) {
        const z = 6.675 - k * 1.35;
        for (let t of sides) b(a + 0.393 * t, 9.35, z, 0.072, 18, 0.09, white);
        if (k < 24 && k % 6 === 0)
          for (let l = 0; l < 4; l++)
            beam(
              [a + s * 0.39, 0.5 + l * 4.4, z],
              [a + s * 0.39, 4.9 + l * 4.4, z - 2.7],
              0.08,
              0.12,
              steel,
            );
      }
      b(a, 18.4, -9.525, 0.87, 0.11, 32.47, white);
    }
    b(x, 0.12, -8, 0.18, 0.23, 37, navy);
    b(x, 18.7, -8, 0.16, 0.16, 37, steel);
    b(x, 18.67, 8.6, 2.82, 0.18, 0.53, white);
    sign(c.id, x, 17.66, 6.87, 2, 0.6);
    belt(
      [
        [x, high, z0 + 5.6],
        [x, 1, z0],
      ],
      orange,
      1,
      0,
    );
    belt(
      [
        [x, 1, z0],
        [x, 1, z0 + 3],
      ],
      navy,
      1,
      0,
    );
    motions.push(() => {
      stockFace(c, x);
      const p = c.pose(),
        z = 6 + ((p.z - 32) * 1.35) / 1.55,
        y = p.y - c.base,
        f = p.fork / 1.46;
      tag(
        "SRM " + c.id,
        [x, y + 0.33, z],
        p.state +
          " · " +
          (c.put ? "入" : "出") +
          "库 " +
          (c.level + 1) +
          " 层 " +
          (c.bay + 1) +
          " 列",
        6,
        c,
        0,
        0.16,
      );
      part(x, 0.47, z, 0.95, 0.42, 2.45, blue);
      for (let d of sides) {
        for (let s of sides)
          part(x + s * 0.38, 9.61, z + d * 0.84, 0.105, 18, 0.19, orange);
        part(x + 0.44, 9.61, z + d * 0.84, 0.042, 17.9, 0.07, white);
      }
      part(x, 18.45, z, 0.52, 0.27, 2.11, navy);
      part(x, y - 0.26, z, 1, 0.26, 1.61, blue);
      part(x + f * 0.5, y - 0.085, z, 0.89 + Math.abs(f), 0.125, 0.88, white);
      part(x, y + 1.05, z + 0.835, 0.48, 0.19, 0.24, c.frozen ? orange : green);
      if (p.loaded)
        carton(
          c.id + "-" + c.box,
          [x + f, y + (c.put ? port(z + p.port) - 1 : 0), z + p.port],
          p.state,
          0.86,
        );
    });
  }
  // Conveyor ends at the same induction coordinates as the crane ports.
  const enter = belt(
    [
      [-1.6, high, 30],
      [-1.6, high, 20],
      [-26.3, high, 20],
      [-26.3, high, z0 + 5.6],
      [ax(0) - 0.17, high, z0 + 5.6],
    ],
    orange,
    1.44,
    2.3,
  );
  const leave = belt(
    [
      [ax(0) - 0.17, 1, z0 + 3],
      [-26.3, 1, z0 + 3],
      [-26.3, 1, 23.5],
      [1.6, 1, 23.5],
      [1.6, 1, 30],
    ],
    navy,
    1.44,
    2.8,
  );
  belt(
    [
      [ax(0) - 0.17, high, z0 + 5.6],
      [24.7, high, z0 + 5.6],
    ],
    orange,
  );
  belt([
    [24.7, 1, z0 + 3],
    [ax(0) - 0.17, 1, z0 + 3],
  ]);
  for (let s of sides) {
    b(s * 3.28, 2.89, 27.6, 0.13, 5.7, 6.6, steel);
    for (let z = 24.6; z <= 30.7; z += 2)
      b(s * 3.17, 2.89, z, 0.14, 5.7, 0.16, white);
    for (let y of [0.27, 2.8, 5.63]) b(s * 3.1, y, 27.6, 0.2, 0.16, 6.4, white);
  }
  b(0, 5.68, 30, 6.5, 0.21, 0.33, white);
  sign("OMNI    /    LINK", 0, 5.87, 29.78, 4.57, 0.59, Math.PI);
  gate(-1.6, high, 25, "INBOUND");
  gate(1.6, 1, 26, "OUTBOUND");
  for (let x = -24; x < 25; x += 3) {
    b(x, 2.55, 17.2, 3, 0.19, 1.3, steel);
    for (let s of sides) {
      b(x, 3.02, 17.2 + s * 0.62, 0.07, 1, 0.07, white);
      b(x, 3.55, 17.2 + s * 0.62, 3, 0.072, 0.072, white);
      b(x, 1.27, 17.2 + s * 0.61, 0.12, 2.52, 0.11, white);
    }
  }
  motions.push(() => {
    for (const o of plant.inbox) {
      if (!o || Math.floor(o.index / 18) !== i) continue;
      const [x] = plant.position(o);
      const p =
        x < 80
          ? enter.at(((x - 59) / 21) * enter.length)
          : [
              ax(0) -
                0.17 +
                ((x - 80) * (ax(o.cell) - ax(0) + 0.17)) / (8 + 4.1 * o.cell),
              high,
              z0 + 5.6,
            ];
      carton(o.id, p, "连廊供箱", 0.87);
    }
    for (const o of plant.road) {
      if (Math.floor(o.index / 18) !== i) continue;
      const [x, , z] = plant.position(o);
      if (z > 73) continue;
      const p =
        x > 78
          ? [
              ax(0) -
                0.17 +
                ((x - 78) * (ax(o.cell) - ax(0) + 0.17)) / (10 + 4.1 * o.cell),
              1,
              z0 + 3,
            ]
          : leave.at((leave.length * (78 - x + z - 39)) / 39);
      carton(o.id, p, "出库回传", 0.87);
    }
  });
}
function verseRobots({
  i,
  b,
  beam,
  belt,
  gate,
  sign,
  tag,
  part,
  carton,
  motions,
  sides,
  white,
  steel,
  blue,
  navy,
  ink,
  cyan,
  orange,
  gold,
  green,
  paper,
}) {
  function bot(x, y, z, tone, tilt = 0) {
    part(x, y - 0.3, z, 1.33, 0.41, 1.5, tone);
    part(x, y - 0.46, z, 1.21, 0.18, 1.58, ink);
    for (let s of sides) {
      part(x + s * 0.67, y - 0.42, z, 0.13, 0.39, 0.47, navy);
      part(x + s * 0.42, y - 0.27, z + 0.76, 0.25, 0.08, 0.03, cyan);
    }
    part(x, y - 0.04, z, 1.5, 0.12, 1.56, white, 0, tilt);
  }
  if (i === 1) {
    const col = (n) => ((n % 6) - 2.5) * 8,
      row = (n) => (Math.floor(n / 6) - 1) * 20;
    for (const c of plant.cells) {
      const x = col(c.i),
        z = row(c.i);
      b(x + 1, 0.028, z, 6.4, 0.045, 16.4, 0x425573);
      for (let s of sides)
        b(x + 1 + 3.2 * s, 0.06, z, 0.072, 0.01, 16.41, white);
      belt(
        [
          [x, 1, z - 8],
          [x, 0.83, z - 3],
        ],
        navy,
        1.24,
      );
      gate(x, 1, z - 5, "BOT " + String(c.i + 1).padStart(2, "0"));
      for (let j = 0; j < 3; j++) {
        const v = z + 3 * j;
        b(x + 1.9, 0.37, v, 1.6, 0.64, 1.86, blue);
        b(x + 1.9, 0.7, v, 1.64, 0.1, 1.9, white);
        b(x + 1.9, 0.76, v, 1.48, 0.05, 1.76, ink);
        b(x, 0.09, v, 0.52, 0.02, 0.5, steel);
      }
      motions.push(() => {
        const r = robotPose(c),
          u = x + (r.bot[0] - c.x),
          v =
            c.clock >= 22 && c.clock < 31
              ? z -
                3 +
                (3 + 3 * c.job.bin) *
                  (between(c.clock, 22, 26) - between(c.clock, 28, 31))
              : z - 3 + (r.bot[2] - 107) * 0.82;
        tag(
          "BOT " + (c.i + 1),
          [u, 0.87, v],
          c.frozen
            ? "暂停"
            : c.clock < 18
              ? "等待供箱"
              : c.job?.phase || "待命",
          9,
          c,
        );
        bot(u, 0.82, v, gold, -r.tip * 0.63);
        if (c.job && c.clock >= 18 && c.clock < 28) {
          const goal = z + 3 * c.job.bin,
            q = Math.max(0, c.clock - 27);
          carton(
            c.job.id,
            [
              (c.clock < 22 ? x : u) + 1.9 * q,
              0.83 + r.tip * 0.26,
              c.clock < 22
                ? z - 8 + 1.25 * (c.clock - 18)
                : c.clock < 26
                  ? v
                  : goal,
            ],
            c.job.phase,
            0.84,
          );
        }
        c.loads.forEach((bin, j) =>
          bin.forEach((o, k) =>
            carton(
              o.id,
              [x + 1.9, 0.79 + k * 0.46, z + 3 * j],
              "格口集货",
              0.71,
            ),
          ),
        );
      });
    }
    for (const a of plant.collectors) {
      const x = col(a.i);
      b(x, 0.05, 33, 3.4, 0.07, 5.5, navy);
      b(x, 0.76, 35.58, 2.4, 1.45, 0.4, white);
      b(x, 1.1, 35.36, 1.61, 0.2, 0.11, green);
      sign("AMR 0" + (a.i + 1), x, 1.68, 35.3, 2, 0.42, Math.PI);
      motions.push(() => {
        const r = a.task,
          pick = r?.items[0] || r?.pick[0];
        let u = x,
          z = 33;
        if (pick) {
          const dest = col(pick.cell) + 3.6,
            end = row(pick.cell) + 3 * pick.bin;
          const f = Math.min(
            1,
            Math.max(
              0,
              Math.min(plant.time - r.start, r.end - plant.time + r.start) /
                r.at,
            ),
          );
          u = x + (dest - x) * Math.min(1, f * 3);
          z = 33 + (end - 33) * Math.max(0, (f - 1 / 3) * 1.5);
        }
        tag(
          "AMR 0" + (a.i + 1),
          [u, 0.9, z],
          (a.charging ? "充电" : r ? "集货" : "待命") +
            " · " +
            Math.round(a.battery) +
            "%",
          11,
        );
        bot(u, 0.83, z, 0x0db7ae);
        r?.items.forEach((o, n) =>
          carton(o.id, [u, 0.85 + n * 0.47, z], "AMR 回程", 0.73),
        );
      });
    }
    return;
  }
  const kind = 4 - i;
  for (const c of plant.cells.filter((c) => c.type === kind)) {
    const x = ((c.i % 3) - 1) * 16,
      z = Math.floor((c.i % 6) / 3) * 33 - 19;
    for (const s of sides) {
      const u = x + 2 * s;
      for (let j = 0; j <= 9; j++) {
        const v = z - 9 + j * 2;
        for (let q of sides)
          b(
            u + q * 0.81,
            2.48,
            v,
            0.087,
            4.94,
            0.096,
            kind === 0 ? blue : white,
          );
        if (kind === 0) b(u - s * 0.95, 2.51, v, 0.1, 4.97, 0.09, orange);
        if (j < 9)
          for (let l = 0; l < 6; l++) {
            const h = 0.8 + l * 0.69;
            b(u, h - 0.05, v + 1, 1.7, 0.1, 2, steel);
            if (kind === 1) b(u - s * 0.88, h, v + 1, 0.13, 0.12, 2, orange);
            if (s === 1 && kind === 2 && l === 0) continue;
            if ((j * 3 + l + c.i) % 4 === 0 || (s < 0 && j % 3 !== 1)) continue;
            b(u, h + 0.27, v + 1, 1.04, 0.52, 1.36, paper);
            b(u, h + 0.27, v + 1.69, 0.51, 0.25, 0.03, white);
          }
      }
    }
    for (const s of sides)
      b(x + s * 0.69, 0.25, z, 0.092, 0.22, 22, kind === 2 ? orange : steel);
    if (kind === 2)
      for (let j = -9; j < 9; j += 2)
        for (let s of sides)
          b(x + 1.4, 0.31, z + j + s * 0.52, 4.39, 0.1, 0.081, gold);
    if (kind === 1)
      for (let end of sides)
        for (let s of sides)
          b(x + s * 0.9, 2.44, z + end * 10, 0.19, 4.85, 0.25, blue);
    belt(
      [
        [x, 0.8, z + 10],
        [x, 0.8, z + 15],
      ],
      navy,
    );
    gate(x, 0.8, z + 13, "SCAN " + (c.i + 1));
    sign(robotKinds[kind] + "  /  " + (c.i + 1), x, 4.96, z + 9.17, 4.12, 0.58);
    motions.push(() => {
      const r = robotPose(c),
        [px, py, pz] = r.box;
      const v =
          pz < 86
            ? z - 11 + (pz - 83)
            : pz <= 100
              ? z - 8 + ((pz - 86) * 2) / 1.75
              : z + 8 + (pz - 100) * 0.8,
        u = x + (px - c.x) * 1.57,
        h = 0.8 + (Math.max(0, py - 2.35) * 0.69) / 1.34;
      const y = kind === 2 ? 0.8 : h;
      const pos = c.job
        ? [kind === 2 ? u : x, y, Math.min(z + 10, v)]
        : [x, 0.8, z - 11];
      tag(
        robotKinds[kind] + " " + (c.i + 1),
        pos,
        c.frozen ? "暂停" : c.job?.phase || "等待任务",
        9,
        c,
        0.06,
        0.27,
      );
      bot(...pos, [orange, blue, gold][kind]);
      if (kind === 0)
        for (let s of sides)
          part(x + s * 0.81, y + 0.14, pos[2], 0.18, 1.04, 0.31, orange);
      if (kind === 1)
        for (let l = 0; l < 6; l++)
          if (l !== r.l)
            part(x, 0.6 + l * 0.69, z - 6 + 2 * l, 1.58, 0.23, 1.2, blue);
      if (c.job && c.clock < 22) carton(c.job.id, [u, y, v], c.job.phase, 0.92);
    });
  }
}
