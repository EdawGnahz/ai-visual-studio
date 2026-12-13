// Project the simulation's actual slots and moving forks into the campus aisle pitch.
function verseCranes(kit) {
  const {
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
  } = kit;
  const bank = cranes.slice(i * 18, i * 18 + 18),
    ax = aisleX,
    z0 = srmPort,
    high = sendHeight;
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
    for (const height of [1, high])
      belt(
        [
          [x, height, height === 1 ? ringZ : z0],
          [x, height, height === 1 ? z0 : ringZ],
        ],
        height === 1 ? navy : orange,
        1.01,
        0,
      );
    motions.push(() => {
      stockFace(c, x);
      const p = c.pose(),
        z = 6 + ((p.z - 32) * 1.35) / 1.55,
        y = p.y - c.base + (!c.put ? ((high - 1) * p.port) / 3 : 0),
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
          [x + f, y, z + ((ringZ - z0) * p.port) / (c.put ? 5.6 : 3)],
          p.state,
          0.86,
        );
    });
  }
  // Separate closed paths on both floors. Only the lower loop receives
  // inbound cartons. The elevated loop takes cases to the two outbound legs.
  for (const ring of [omniFlow.receive, omniFlow.send]) {
    const points = Array.from({ length: 281 }, (_, j) =>
      ring.at((ring.length * j) / 280),
    );
    belt(points, ring === omniFlow.send ? orange : navy, 1.42, 0);
  }
  omniLines(kit, "A" + i);
  for (let side of sides) {
    const x = side * 12;
    const name = side < 0 ? "WEST  /  整箱" : "EAST  /  零拣";
    sign(name, x, 6.26, 28, 5.14, 1);
    gate(linkX(side, true), high, 24, side < 0 ? "CASE" : "EACH");
    if (!i) gate(linkX(side, false), 1, 27, "INBOUND");
    const count = 15;
    for (let j = 0; j < count; j++) {
      const z = 27 + j;
      const h =
        j < 1
          ? high
          : high +
            (6.4 * (i + 1) + 1 - 20 * i - high) * Math.min(1, (z - 27) / 13);
      for (const s of sides) {
        b(x + s * 2.04, h + 0.5, z, 0.071, 1.11, 0.07, white);
        b(x + s * 2.04, h + 1.06, z, 0.092, 0.078, 1.1, steel);
      }
    }
    if (i) {
      const [u, , v] = omniSpiral(side, 1);
      for (let j = 0; j < 42; j++) {
        const p = omniSpiral(side, 1 - (42 - j) / 336),
          q = omniSpiral(side, 1 - (41 - j) / 336);
        p[1] -= 20;
        q[1] -= 20;
        beam(p, q, 0.12, 1.22, navy);
      }
      sign(side < 0 ? "W   /   2F IN" : "E   /   2F", u, 3.22, v, 4, 0.72);
    } else {
      // Eight full turns, including the handoff above the second slab.
      const u = 22 * side;
      b(u, 10.5, 25, 1.69, 20.78, 1.69, 0x496586);
      for (let j = 0; j < 8; j++) {
        const a = (j * Math.PI) / 4;
        b(
          u + 3.15 * Math.sin(a),
          10.51,
          25 + 3.15 * Math.cos(a),
          0.13,
          20.97,
          0.13,
          white,
        );
      }
      for (let j = 0; j < 336; j++) {
        const p = omniSpiral(side, j / 336),
          q = omniSpiral(side, (j + 1) / 336);
        beam(p, q, 0.16, 1.29, navy, 0.097);
        for (let s of sides) {
          const edge = ([x, y, z]) => [
            x + s * (x - u) * 0.265,
            y + 0.1,
            z + s * (z - 25) * 0.265,
          ];
          beam(edge(p), edge(q), 0.24, 0.084, white);
        }
        if (j % 7 === 0)
          beam(
            [u, p[1] - 0.19, 25],
            [p[0], p[1] - 0.19, p[2]],
            0.16,
            0.18,
            steel,
          );
      }
      sign(
        side < 0 ? "W   /   1F ↑ 2F" : "E   /   LIFT",
        u,
        4.86,
        28.2,
        3.95,
        0.77,
      );
    }
  }
  for (let x = -18; x <= 18; x += 3) {
    b(x, 2.79, 17.6, 3, 0.18, 1.49, steel);
    for (let s of sides) {
      b(x, 3.32, 17.6 + s * 0.72, 0.07, 1.05, 0.07, white);
      b(x, 3.84, 17.6 + s * 0.72, 3, 0.073, 0.076, white);
      b(x, 1.37, 17.6 + s * 0.71, 0.13, 2.72, 0.11, white);
    }
  }
}
