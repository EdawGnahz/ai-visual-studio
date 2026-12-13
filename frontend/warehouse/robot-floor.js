const plant = new TransferNetwork(cranes);
const linkHall = group(annex),
  robotHall = group(annex);
const accents = ["#008f94", "#6655be", "#1377d4"];
function caseBox(x, y, z, small = false) {
  const w = small ? 0.69 : 0.86,
    h = small ? 0.48 : 0.7,
    d = small ? 0.76 : 1.12;
  eastPart(x, y + h / 2, z, w, h, d, "#ce965e");
  eastPart(x, y + h + 0.008, z, 0.13, 0.018, d, "#ffe3ae");
  eastPart(x, y + h * 0.55, z + d / 2 + 0.006, 0.13, h * 0.9, 0.017, "#f9d89f");
  eastPart(
    x + w * 0.27,
    y + h * 0.49,
    z + d / 2 + 0.013,
    0.22,
    0.17,
    0.022,
    "#fff8ed",
  );
}
function rollerBed(g, x, y, z, length, along = false, color = mint) {
  const part = (u, v, w, h, d, c) =>
    slab(
      g,
      x + (along ? u : 0),
      y + v,
      z + (along ? 0 : u),
      along ? w : d,
      h,
      along ? d : w,
      c,
    );
  part(0, -0.21, 1.34, 0.33, length, frameSteel);
  for (let s of [-1, 1]) part(s * 0.64, -0.012, 0.08, 0.12, length, color);
  for (let i = 0.16; i < length; i += 0.32)
    slab(
      g,
      x + (along ? 0 : i - length / 2),
      y - 0.043,
      z + (along ? i - length / 2 : 0),
      along ? 1.18 : 0.255,
      0.087,
      along ? 0.255 : 1.18,
      "#c1cfde",
    );
}
{
  const g = group(linkHall),
    add = (...a) => slab(g, ...a);
  add(77.75, 4.22, 40.3, 13.5, 0.38, 6.4, "#718ca7");
  for (const z of [37.3, 43.3]) {
    for (const x of [72, 75, 78, 81, 83.4]) {
      add(x, 5.88, z, 0.13, 3.28, 0.13, steel);
      add(x, 2, z, 0.34, 4, 0.34, frameSteel);
      add(x, 0.4, z, 0.43, 0.8, 0.43, rail);
    }
    for (const y of [5, 5.52, 7.45]) add(77.75, y, z, 13.5, 0.11, 0.13, steel);
    for (let i = 0; i < 4; i++)
      add(73.5 + i * 3, 5.86, z, 0.12, 4.15, 0.12, steel).rotation.z =
        (i % 2 ? 1 : -1) * 0.78;
  }
  for (const [x, z, col, from] of [
    [80, 41.6, mint, 59],
    [78, 39, indigo, 73],
  ]) {
    rollerBed(g, (x + from) / 2, 5.38, z, x - from, false, col);
    for (const y of [1, 21])
      rollerBed(g, (x + 86) / 2, y, z, 86 - x, false, col);
    for (const s of [-1, 1])
      for (const d of [-1, 1])
        add(x + s * 0.82, 10.86, z + d * 0.79, 0.11, 21.7, 0.11, steel);
    add(x, 21.68, z, 1.9, 0.31, 1.85, col);
    for (let y = 1; y <= 21; y += 2)
      add(x + 0.84, y, z, 0.12, 0.08, 1.56, rail);
  }
  for (let z of [41.6])
    for (let x = 60; x < 72; x += 2.7) {
      add(x, 4.82, z, 0.21, 0.91, 1.12, steel);
    }
  add(58, 5, 41.6, 2.02, 0.74, 1.32, frameSteel);
  for (let i = 0; i < 3; i++)
    carton(56.7, 4.45 + i * 0.69, 41.6, 1.18, 0.68, 1, "#ce965e", g);
  rollerBed(g, 73, 5.38, 56, 34, true, indigo);
  for (let z = 42; z < 74; z += 4) add(73, 2.53, z, 0.42, 5.06, 1.1, steel);
  const slope = add(73, 3.02, 76, 1.4, 0.33, 7.42, blueGrey);
  slope.rotation.x = Math.atan(4.38 / 6);
  for (let s of [-1, 1])
    add(73 + s * 0.68, 3.19, 76, 0.1, 0.15, 7.42, indigo).rotation.x =
      slope.rotation.x;
  bakeParts(g);
  floorTag(linkHall, "A   >   B    /    IN", 64, 4.46, 42.98, 7.8, 0.87, mint);
  floorTag(linkHall, "B   >   A", 75, 5.72, 43.4, 5.6, 0.95, indigo, false);
  floorTag(linkHall, "A   >   C", 73, 0.2, 59, 2.1, 0.8, indigo);
}
const yellowBots = [],
  robotWorkers = [];
{
  const g = group(robotHall),
    add = (...a) => slab(g, ...a);
  add(117, -0.32, 100, 96, 0.82, 49, "#637a93");
  add(117, 0.108, 100, 95.95, 0.05, 48.9, "#cedcea");
  for (let x = 70; x < 165; x += 2)
    add(x, 0.142, 100, 0.02, 0.01, 48.6, "#a3bbcf");
  for (let z = 76; z < 125; z += 2)
    add(117, 0.142, z, 95.7, 0.01, 0.02, "#a3bbcf");
  rollerBed(g, 116, 1, 79, 86);
  for (let x = 73; x < 160; x += 3) add(x, 0.5, 79, 0.23, 0.85, 1.1, steel);
  for (let b = 0; b < 3; b++) {
    const x = 91.5 + 27.6 * b;
    add(
      x,
      0.153,
      94.5,
      27.4,
      0.012,
      24.3,
      ["#b2d7d6", "#c7c6ea", "#b8d2eb"][b],
    );
    floorTag(
      robotHall,
      ["01    /    CLIMB", "02   /   MULTI SHUTTLE", "03    /    4-WAY"][b],
      x,
      0.19,
      81.15,
      18,
      1.55,
      accents[b],
    );
    floorTag(
      robotHall,
      ["S01   -   S06", "S07   -   S12", "S13   -   S18"][b],
      x,
      0.18,
      122,
      18,
      1.65,
      frameSteel,
    );
  }
  bakeParts(g);
}
for (const cell of plant.cells) {
  const { x, type, i } = cell,
    col = accents[type],
    g = group(robotHall),
    add = (...a) => slab(g, ...a);
  rollerBed(g, x, 1, 81, 4, true, col);
  rollerBed(g, x, 1, 104.5, 3, true, col);
  const layers = type === 2 ? 1 : 6;
  for (let k = 0; k < layers; k++) {
    const y = type === 2 ? 1 : 2.35 + 1.34 * k;
    add(x - 1.27, y - 0.13, 93, 1.31, 0.16, 16, steel);
    for (let j = 0; j < 9; j++) {
      if (type === 2 || j % 3 === 1)
        carton(x - 1.27, y, 86 + j * 1.75, 0.86, 0.7, 1.12, "#cc9869", g);
    }
    if (type === 1 || type === 2)
      for (let s of [-1, 1])
        add(x + 0.53 * s, y - 0.43, 93, 0.09, 0.12, 20, col);
  }
  for (let b = 0; b < 10; b++) {
    const z = 85.13 + b * 1.75,
      h = type === 2 ? 1.8 : 10;
    for (const s of [-1, 1])
      add(x - 1.27 + s * 0.61, h / 2, z, 0.075, h, 0.083, steel);
    if (type === 0) add(x - 0.6, 5, z, 0.12, 10, 0.093, col);
    if (type === 2)
      for (const s of [-1, 1])
        add(x + 0.54, 0.54, z + s * 0.54, 2.5, 0.14, 0.09, col);
  }
  if (type === 1)
    for (let z of [83, 103]) {
      for (let s of [-1, 1]) add(x + s * 0.8, 5, z, 0.11, 10, 0.13, steel);
      add(x, 10, z, 1.77, 0.21, 1, col);
    }
  if (type === 0)
    for (let j = 0; j < 9; j++)
      for (let s of [-1, 1])
        add(x - 0.41, 4.96, 86 + j * 1.75 + s * 0.51, 0.09, 9.88, 0.08, rail);
  if (type === 2)
    for (let s of [-1, 1])
      add(x + 1.05 + s * 0.45, 0.53, 93, 0.11, 0.16, 17.8, frameSteel);
  for (const s of [-1, 1]) {
    add(x + s * 0.74, 1.36, 105, 0.1, 2.5, 0.12, steel);
    add(x + s * 0.95, 0.158, 113, 0.06, 0.024, 13.9, "#f7fbff");
  }
  add(x, 2.65, 105, 1.58, 0.21, 0.26, col);
  add(x, 2.51, 105, 1.36, 0.08, 0.23, "#60ffce");
  add(x - 1.48, 1.52, 104.4, 0.12, 0.53, 0.67, frameSteel);
  add(x - 1.4, 1.52, 104.4, 0.03, 0.42, 0.53, "#37dad1");
  for (let b = 0; b < 3; b++) {
    const z = 110 + 4 * b;
    add(x + 1.45, 0.3, z, 1.07, 0.32, 1.4, frameSteel);
    for (let s of [-1, 1])
      add(x + 1.45, 0.62, z + s * 0.73, 1.13, 0.75, 0.1, col);
    for (let k = 0; k < 4; k++)
      add(x + 2.69, 0.158, z + k * 0.92, 0.115, 0.02, 0.49, "#31a295");
    for (let k = 0; k < 3; k++)
      add(x, 0.17, z + k * 0.48, 0.14, 0.02, 0.25, "#ffffff");
  }
  add(x - 1.57, 0.48, 108, 0.14, 0.8, 1.36, frameSteel);
  add(x - 1.48, 0.56, 108, 0.05, 0.12, 0.65, "#39e9a8");
  add(x - 1, 0.172, 108, 1.04, 0.04, 1.46, blueGrey);
  bakeParts(g);
  const w = worker();
  robotHall.add(w.g);
  bakeParts(w.g);
  w.g.rotation.y = Math.PI / 2;
  w.g.position.set(x - 1.03, 0.16, 105.32);
  robotWorkers.push(w);
  const body = group(robotHall);
  box(0, 0.43, 0, 1.05, 0.4, 1.18, "#ffba13", body);
  box(0, 0.28, 0, 0.92, 0.21, 1.25, frameSteel, body);
  box(0, 0.45, 0.601, 0.68, 0.157, 0.045, frameSteel, body);
  for (let s of [-1, 1]) {
    wheel(s * 0.51, 0.31, 0, 0.174, body, true);
    box(s * 0.22, 0.46, 0.63, 0.115, 0.069, 0.028, "#3bffde", body);
  }
  bakeParts(body);
  const tray = group(body);
  tray.position.set(0, 0.71, 0);
  box(0, 0, 0, 1.24, 0.16, 1.16, "#f3a800", tray);
  box(0, 0.089, 0, 1.16, 0.035, 1.09, "#ffd947", tray);
  bakeParts(tray);
  yellowBots.push({ body, tray });
}
const depot = group(robotHall);
slab(depot, 117, -0.32, 129, 96, 0.82, 10, "#677d95");
slab(depot, 117, 0.109, 129, 96, 0.05, 10, "#bccfdc");
for (const { x, i } of plant.collectors) {
  for (let s of [-1, 1]) {
    slab(depot, x + s * 1.51, 0.16, 128, 0.075, 0.02, 5.6, mint);
    slab(depot, x + s * 1.4, 0.53, 131, 0.22, 0.86, 1.4, frameSteel);
  }
  slab(depot, x, 1.59, 131.66, 3.33, 1.05, 0.12, steel);
  slab(depot, x + 1.32, 0.93, 128, 0.39, 1.64, 1.28, frameSteel);
  slab(depot, x + 1.11, 1.36, 128, 0.05, 0.18, 0.75, mint);
  slab(depot, x, 0.89, 131, 3.25, 0.18, 1.53, blueGrey);
  for (let k = -1; k <= 1; k++)
    carton(x + k, 0.98, 131, 0.86, 0.7, 1.06, "#cc9964", depot);
  floorTag(robotHall, "AMR  /  0" + (i + 1), x, 0.18, 132.9, 6, 1, frameSteel);
}
bakeParts(depot);
function drawRobots() {
  for (const amr of plant.collectors) {
    const [x, y, z] = collectorPosition(amr, plant.time);
    eastPart(x, 0.35, z, 1.02, 0.36, 1.36, steel);
    eastPart(x, 0.59, z, 1.07, 0.13, 1.46, mint);
    eastPart(x, 0.39, z + 0.695, 0.66, 0.09, 0.04, "#46ffb0");
    eastPart(
      amr.x + 1.096,
      1.37,
      128.37 - (0.37 * amr.battery) / 100,
      0.06,
      0.13,
      (0.74 * amr.battery) / 100,
      amr.charging ? rail : "#4ff5b6",
    );
    if (amr.task?.items.length)
      for (let k = 0; k < 3; k++) caseBox(x, y + k * 0.71, z);
  }
  for (const c of plant.cells) {
    const { x, type, i, job: o, clock: a } = c,
      p = robotPose(c),
      [bx, by, bz] = p.box;
    const paint = c.frozen ? "#ed5143" : accents[type];
    const lift = (u, v, w) => {
      eastPart(u, v - 0.28, w, 1.01, 0.38, 1.29, paint);
      eastPart(u, v - 0.06, w, 1.1, 0.11, 1.22, steel);
      eastPart(u + 0.52, v - 0.22, w, 0.04, 0.11, 0.55, "#7efbde");
    };
    const back = Math.min(1, Math.max(0, (a - 18) / 13)),
      z = a >= 18 ? 103 - 20 * back : bz;
    if (type === 0) {
      lift(x, a >= 18 ? 1 : by, z);
      eastPart(x - 0.46, (a >= 18 ? 1 : by) - 0.07, z, 0.16, 0.83, 1.18, paint);
    } else if (type === 1) {
      for (let k = 0; k < 6; k++) {
        const active = k === p.l;
        const pos = active
          ? a < 3
            ? 83
            : a < 15
              ? bz
              : 103 - 20 * Math.min(1, (a - 15) / 11)
          : 83;
        lift(x, 2.35 + k * 1.34, pos);
      }
      for (let u of [83, 103]) {
        const h =
          u === 83
            ? a < 3
              ? by
              : 1 + (p.y - 1) * Math.max(0, 1 - (a - 3) / 4)
            : a < 15
              ? 1 + (p.y - 1) * Math.max(0, (a - 11) / 4)
              : a < 18
                ? by
                : 1;
        eastPart(x, h - 0.53, u, 1.37, 0.16, 1.48, rail);
      }
    } else lift(a >= 18 ? x : bx, 1, z);
    if (o && a < 28) caseBox(bx, by, bz);
    const { body, tray } = yellowBots[i];
    body.position.set(p.bot[0], 0, p.bot[2]);
    tray.rotation.z = -p.tip * 0.79;
    const hand = robotWorkers[i];
    hand.arms.forEach(
      (r) =>
        (r.rotation.x =
          -0.23 -
          (a > 18 && a < 22 ? 0.53 * Math.sin(((a - 18) * Math.PI) / 4) : 0)),
    );
    for (let b = 0; b < 3; b++)
      for (let k = 0; k < c.loads[b].length; k++)
        caseBox(x + 1.43, 0.46 + 0.71 * k, 110 + b * 4);
    for (let n = 0; n < Math.min(3, c.queue.length); n++)
      caseBox(x, 1, 82 - n * 1.2);
  }
}
