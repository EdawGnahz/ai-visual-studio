// OMNI is north-up on the ground plan. Overhead steelwork can be peeled
// away to inspect the two physically separate shipping batches.
function omniLines(k, deck) {
  const {
    belt,
    b,
    carton,
    motions,
    part,
    tag,
    orange,
    blue,
    navy,
    steel,
    white,
    overhead,
  } = k;
  const tracks = omniFlow.tracks.filter((t) => t.deck === deck);
  const paint = () => {
    for (const { nodes, style, r } of tracks) {
      const color = { sorter: navy, orange, blue: 0x4261a1, chute: steel }[
        style
      ];
      belt(
        nodes,
        color,
        style === "sorter" ? 2.1 : style === "chute" ? 1.52 : 1.29,
        r,
      );
    }
  };
  if (deck === "G") overhead(paint);
  else paint();
  motions.push((t, on, kind) => {
    if (kind === "staging") return;
    if (deck === "G")
      for (const path of [omniFlow.receiving, omniFlow.shipping]) {
        const count = Math.floor(path.length / 1.55);
        for (let j = 0; j < count; j++) {
          const d = ((j * path.length) / count + t * 5) % path.length;
          const [x, y, z] = path.at(d),
            [u, , v] = path.at(d + 0.08);
          tag(null);
          part(
            x,
            y + 0.075,
            z,
            1.98,
            0.13,
            1.36,
            j % 5 ? 0x647eac : blue,
            Math.atan2(u - x, v - z),
          );
        }
      }
    function display(o, out) {
      const m = out
        ? omniFlow.outgoing(o, plant.time)
        : omniFlow.incoming(o, plant.time);
      if (m.deck !== deck) return;
      if (deck === "G" && m.state.includes("分拣")) m.p[1] += 0.14;
      const shoe =
        deck.startsWith("P") &&
        out &&
        o.outSide > 0 &&
        plant.time - o.sent >= 21 &&
        plant.time - o.sent < 26;
      carton(
        o.id,
        m.p,
        m.state,
        deck === "G" ? 1.18 : 0.9,
        shoe ? orange : undefined,
        shoe,
      );
    }
    for (const o of plant.inbox) if (o) display(o, false);
    for (const o of plant.transfers) display(o, true);
  });
}
function verseOmni(k) {
  if (!k.i) omniGround(k);
  else if (k.i <= 2) omniEach(k);
  else omniPallets(k);
}
function omniGround(k) {
  const {
    b,
    plan,
    sign,
    gate,
    person,
    bench,
    overhead,
    white,
    steel,
    blue,
    navy,
    gold,
    orange,
    ink,
    green,
    sides,
    beam,
  } = k;
  const slots = omniStaging();
  // The plan denotes boundaries and capacity. The floor itself stays neutral.
  function zone(x, z, w, d, title) {
    for (const s of sides) {
      b(x + (s * w) / 2, 0.029, z, 0.075, 0.012, d, white);
      b(x, 0.029, z + (s * d) / 2, w, 0.012, 0.075, white);
    }
    const width = Math.min(w - 1, Math.max(5, title.length * 0.92));
    sign(
      title,
      x,
      0.054,
      z - d / 2 + (title === "RFID" || title === "NFC" ? 3.85 : 1.21),
      width,
      1.62,
      0,
      "#536577",
      true,
    );
  }
  zone(-29, -48, 45, 7, "DFK  /  物料耗材");
  zone(-34.5, -9, 34, 17, "NFC");
  zone(-8.5, -9, 17, 17, "RFID");
  zone(31, -15, 44, 28, "FC");
  zone(-44, 15, 21, 22, "QA  /  质量复核");
  zone(11.75, 16, 85.5, 22, "PH");
  zone(9.5, 43, 90, 29, "SHIPPING   /   88 — 97");
  zone(-46, 43, 18.6, 29, "RECEIVING");
  // The 8 x 5 column grid stays outside the pallet footprints.
  for (const [x, z] of omniColumns()) {
    b(x, 4.62, z, 0.39, 9.14, 0.39, white);
    b(x, 0.61, z, 0.54, 1.2, 0.54, gold);
    b(x, 0.77, z, 0.56, 0.19, 0.56, ink);
  }
  for (let s of sides) {
    const x = s * 42;
    b(x, 2.81, 0, 7, 0.33, 0.45, gold);
    for (let q of sides) b(x + q * 3.44, 1.4, 0, 0.25, 2.8, 0.47, gold);
    sign("EXIT", x, 3.32, 0.25, 3.16, 0.72, 0, "#107653");
  }
  for (const [x, w] of [
    [-50.4, 11],
    [0, 76.9],
    [50.4, 11],
  ])
    b(x, 1.43, 0, w, 2.86, 0.29, white);
  // Short white alignment marks leave the walking surface unobstructed.
  function pad(x, z, w, d, loaded) {
    for (const s of sides) {
      b(x + s * (w / 2 - 0.16), 0.02, z + d / 2, 0.32, 0.008, 0.041, 0xe6e9e8);
      b(x + (s * w) / 2, 0.02, z + d / 2 - 0.12, 0.041, 0.008, 0.24, 0xe6e9e8);
    }
    if (!loaded) return;
    const u = Math.min(w, 1.65),
      v = Math.min(d, 1.28);
    for (let j = -1; j <= 1; j++)
      b(x + j * 0.39 * u, 0.066, z, 0.12, 0.114, v, 0xa8815f);
    b(x, 0.148, z, u, 0.065, v, 0xcfad7b);
    const layers = 2 + (Math.round(3 * x + z) & 1);
    for (let j = 0; j < layers; j++)
      for (let s of sides) {
        const a = x + u * 0.243 * s,
          y = 0.38 + j * 0.405;
        b(a, y, z, 0.474 * u, 0.389, v * 0.92, 0xd7b487);
        b(a, y + 0.196, z, 0.055, 0.009, v * 0.93, 0xf7dea7);
        b(a - 0.1, y, z + 0.463 * v, 0.187, 0.11, 0.012, white);
      }
  }
  slots.chutes.forEach(([x, z], n) => pad(x, z, 1.49, 0.91, n % 71 < 2));
  slots.rear.forEach(([x, z], n) =>
    pad(x, z, 2.64, 1.77, n === 6 || n === 7 || n === 56),
  );
  slots.fc.forEach(([x, z], n) => pad(x, z, 2.56, 1.13, n >= 183 && n <= 186));
  slots.ph.forEach(([x, z], n) => pad(x, z, 3.16, 1.08, n >= 68 && n <= 70));
  for (let j = 0; j < 3; j++) pad(-47 + j * 1.84, -46.67, 1.62, 1.37, true);
  for (let j = 0; j < 6; j++) {
    bench(-50 + (j % 3) * 5.95, 11 + 8 * Math.floor(j / 3), "QA 0" + (j + 1));
  }
  function door(x, n, out) {
    b(x, 2.1, 57.5, 3.95, 4.2, 0.42, ink);
    for (let j = 0; j < 6; j++)
      b(x, 3.52 + j * 0.16, 57.21, 3.89, 0.146, 0.2, white);
    for (let s of sides) b(x + s * 1.99, 0.81, 57.06, 0.16, 1.62, 0.22, gold);
    sign(n, x, 4.95, 57.12, 3.8, 0.78, Math.PI, out ? "#176857" : "#285ba8");
    sign(
      n,
      x,
      0.14,
      56.28,
      out ? 5.2 : 3.87,
      1.8,
      0,
      out ? "#176857" : "#285ba8",
      true,
    );
  }
  for (let j = 0; j < 4; j++) {
    const x = omniDoor(j);
    door(x, "R0" + (j + 1), false);
    person(x - 1.28, 47, Math.PI / 2);
    for (let side of sides)
      b(x + side * 1.69, 0.038, 45, 0.068, 0.018, 19.3, gold);
    sign("IN", x, 0.053, 42, 2.61, 1.38, 0, "#42648a", true);
  }
  for (let j = 0; j < 10; j++) {
    const x = omniDock(j);
    for (let side of sides)
      b(x + side * 1.16, 0.038, 47, 0.076, 0.018, 15.35, gold);
    sign(
      String(8310 - j),
      x,
      0.053,
      47,
      4.79,
      1.38,
      Math.PI / 2,
      "#536577",
      true,
    );
    door(x, "门 " + (88 + j), true);
  }
  omniLines(k, "G");
  overhead((p) => {
    for (let j = 0; j < 6; j++) {
      const x = northLine(j);
      gate(x, 4.9, -25, "L0" + (j + 1));
      gate(30 - j * 7, 5.69, 24.6, "LABEL  0" + (j + 1));
    }
    for (let j = 0; j < 10; j++) {
      const x = omniDock(j);
      for (let s of sides) {
        p(x + s * 0.91, 5.08, 38.98, 0.09, 0.38, 3.59, white);
        p(x + s * 0.77, 1.04, 54, 0.11, 0.36, 5.89, blue);
      }
    }
    for (const x of [-41, -47]) gate(x, 4.9, 30, "INBOUND");
    for (let j = 0; j < 4; j++) {
      const x = omniDoor(j);
      p(x, 0.58, 51.73, 1.65, 0.48, 8.76, blue);
      p(x, 0.935, 51.73, 1.8, 0.11, 8.78, navy);
    }
  });
}
function omniEach(k) {
  const {
    ink,
    i,
    b,
    plan,
    bench,
    sign,
    gate,
    person,
    motions,
    part,
    tag,
    white,
    steel,
    blue,
    navy,
    orange,
    gold,
    green,
    sides,
  } = k;
  const prefix = i + 1 + "F";
  omniLines(k, "P" + i);
  for (let s of sides) {
    const x = linkX(s, true);
    sign(
      s < 0 ? "WEST   /   整箱" : "EAST   /   零拣",
      x,
      3.66,
      -36.45,
      5.8,
      0.92,
    );
    gate(x, 1, -34, s < 0 ? "CASE" : "EACH");
  }
  for (let j = 0; j < 4; j++) {
    const x = -21 + j * 14;
    sign(
      prefix + "   /   PICK 0" + (j + 1),
      x,
      0.057,
      4,
      4.65,
      0.79,
      0,
      "#20425a",
      true,
    );
    for (let s of sides) {
      bench(x + s * 2.66, 13, "PICK   0" + (j + 1), true);
      bench(x + s * 2.66, 22, "PACK   0" + (j + 1));
    }
    gate(x, 1, 18, "VERIFY");
    motions.push(() => {
      const job = plant.transfers.find(
        (o) =>
          Math.floor(o.index / 18) === i - 1 &&
          o.outSide > 0 &&
          o.cell % 4 === j &&
          plant.time - o.sent >= 21 &&
          plant.time - o.sent < 30,
      );
      const z = job && plant.time - job.sent >= 26 ? 22 : 13;
      tag(null);
      for (let s of sides)
        part(
          x + 2.66 * s,
          2.13,
          z - 0.48,
          2.46,
          0.091,
          0.13,
          job ? green : steel,
        );
    });
  }
  omniRacks(k);
  for (let n = 0; n < 6; n++) {
    const z = -21 + n * 4.75;
    bench(32.93, z, "REPL  0" + (n + 1));
    b(28, 1, z, 2.01, 0.11, 1.15, steel);
    for (let r = 0; r < 3; r++)
      b(27.23 + 0.74 * r, 1.38, z, 0.67, 0.62, 0.94, 0xdfb985);
  }
  gate(-31, 1, -6, "FULL CASE");
  gate(30, 1, -18, "REPLENISH");
  b(0, 2.57, 32.87, 5.1, 5.13, 2.66, white);
  b(0, 1.38, 31.49, 3.4, 2.73, 0.16, ink);
  sign("↓  1F    SHIPPING", 0, 3.69, 31.38, 4, 0.78, Math.PI);
}
function omniPallets(k) {
  const {
    i,
    b,
    beam,
    motions,
    part,
    tag,
    sign,
    white,
    steel,
    blue,
    gold,
    navy,
    orange,
    paper,
    sides,
  } = k;
  const prefix = i + 1 + "F",
    slot = (a, r, n, l) => [a * 10.6 + 2.28 * r, 0.32 + l * 1.73, -30 + n * 3];
  const loads = omniPalletState(i);
  for (let a = -3; a <= 3; a++) {
    const x = a * 10.6;
    for (let r of sides) {
      const u = x + 2.28 * r;
      for (let n = 0; n < 18; n++) {
        for (let l = 0; l < 3; l++) {
          const [px, y, z] = slot(a, r, n, l);
          for (let s of sides)
            b(px + s * 1.02, y - 0.1, z, 0.13, 0.16, 3, orange);
          const index = ((a + 3) * 2 + (r + 1) / 2) * 54 + n * 3 + l;
          if (!loads[index]) continue;
          b(px, y + 0.081, z, 2.06, 0.16, 2.58, 0x3b6fb7);
          for (let m of [-1, 1]) {
            b(px + m * 0.47, y + 0.83, z, 0.91, 1.25, 2.35, paper);
            b(px + m * 0.47, y + 1.47, z, 0.134, 0.045, 2.34, white);
          }
          b(px - r * 0.94, y + 0.82, z, 0.028, 0.37, 0.88, white);
        }
        for (let s of sides)
          b(u + s * 1.02, 2.69, -31.5 + n * 3, 0.117, 5.31, 0.15, blue);
        if (n % 3 === 0)
          beam(
            [u - 1, 0, -31.5 + n * 3],
            [u + 1, 5.2, -31.5 + n * 3],
            0.08,
            0.09,
            steel,
          );
      }
      for (let s of sides) b(u + s * 1.02, 2.69, 22.5, 0.117, 5.31, 0.15, blue);
    }
    b(x, 0.024, -4, 0.11, 0.04, 55, gold);
    sign(prefix + "   /   P0" + (a + 4), x, 4.95, 22.65, 4.48, 0.88);
    motions.push((t) => {
      const f = (t * 0.024 + (a + 3) * 0.17 + i * 0.2) % 1,
        travel = Math.min(1, f * 2.5, (1 - f) * 2.5);
      const z = 29 - 46 * travel,
        y =
          0.24 +
          2.92 * Math.max(0, Math.min(1, (f - 0.36) * 15, (0.65 - f) * 15));
      tag(
        prefix + "  FL-0" + (a + 4),
        [x, y + 1, z],
        travel === 1 ? "托盘存取" : f < 0.5 ? "载托入巷" : "空车回程",
        10,
        null,
        0.03,
        0.29,
      );
      part(x, 0.68, z + 1.22, 1.61, 1.18, 1.93, gold);
      part(x, 1.51, z + 1.52, 1.34, 0.7, 1.16, navy);
      for (const s of sides) {
        part(x + s * 0.71, 2.41, z + 0.29, 0.125, 4.79, 0.16, navy);
        part(x + s * 0.56, y, z - 0.47, 0.16, 0.11, 1.73, steel);
        part(x + s * 0.78, 0.36, z + 1.73, 0.23, 0.59, 0.64, navy);
      }
      if (f < 0.5) {
        part(x, y + 0.16, z - 0.83, 1.86, 0.19, 1.97, blue);
        part(x, y + 0.84, z - 0.83, 1.69, 1.16, 1.79, paper);
      }
    });
  }
  for (let n = -5; n <= 5; n++) {
    const x = n * 6;
    b(x, 0.041, 34, 4.92, 0.06, 3.8, gold);
    b(x, 0.082, 34, 4.66, 0.04, 3.54, navy);
    for (let s of sides) {
      b(x + 1.11 * s, 0.24, 34, 1.94, 0.23, 2.74, blue);
      if ((n + s + i) % 3) b(x + 1.11 * s, 1, 34, 1.86, 1.31, 2.55, paper);
    }
  }
}
function omniPalletState(i) {
  return Array.from(
    { length: 7 * 2 * 18 * 3 },
    (_, n) => (n * 31 + i * 17) % 13 >= (i === 3 ? 2 : 3),
  );
}
