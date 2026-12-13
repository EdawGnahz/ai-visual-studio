const outbound = new OutboundLine(stock, fleet);
const platform = group(annex),
  deck = 4.4,
  conveyor = 5.38,
  sea = "#008b83",
  violet = "#7758c7",
  rail = "#f5ad32";
function beam2(x, y, z, w, h, length, col, tilt = 0) {
  const item = box(x, y, z, w, h, length, col, platform);
  item.rotation.x = tilt;
  return item;
}
beam2(31, -0.25, 31.5, 31, 0.6, 27, "#627899");
beam2(31, 0.07, 31.5, 30.9, 0.09, 26.9, "#c7d5e0");
beam2(27, 4.28, 31.5, 23, 0.24, 26.9, "#a6bfd3");
for (let x = 16; x <= 38; x += 5.5) {
  for (let z = 18.4; z < 45; z += 6.55) {
    beam2(x, 2.15, z, 0.31, 4.1, 0.31, frameSteel);
    beam2(x, 0.46, z, 0.45, 0.65, 0.45, rail);
    beam2(x, 4, z, 0.24, 0.41, 6.5, steel);
  }
}
for (let z = 18.4; z < 45; z += 3.275) {
  beam2(27, 3.95, z, 23, 0.45, 0.19, frameSteel);
  beam2(27, 4.412, z, 22.9, 0.014, 0.02, "#7895b2");
}
for (const z of [18.22, 44.72]) {
  for (const h of [0.56, 1.08]) beam2(28, deck + h, z, 20.7, 0.07, 0.07, rail);
  for (let x = 18; x <= 38; x += 2)
    beam2(x, deck + 0.55, z, 0.07, 1.1, 0.07, rail);
}
for (let z = 18.5; z < 44; z += 2) {
  if (z >= 23 && z < 27) continue;
  beam2(38.2, deck + 0.55, z, 0.07, 1.1, 0.07, rail);
  for (const h of [0.56, 1.08])
    beam2(38.2, deck + h, z + 0.94, 0.07, 0.07, 2, rail);
}
for (let i = 0; i < 22; i++) {
  const z = 31 + i * 0.36;
  beam2(39.6, deck - 0.2 * i, z, 2.1, 0.17, 0.38, steel);
  for (let s of [-1, 1])
    beam2(39.6 + s, deck + 0.95 - 0.2 * i, z, 0.08, 0.08, 0.44, rail, 0.507);
}
signboard("02   /   OUTBOUND", 30, deck + 0.04, 40, 10, 1.45, frameSteel);
signboard("FLOW   RACK", 19.3, deck + 0.04, 43.12, 5.6, 0.78, sea);
function belt2(x, z, len, c, across = false) {
  const dims = (off, y, w, h, l, color) =>
    beam2(
      x + (across ? 0 : off),
      y,
      z + (across ? off : 0),
      across ? l : w,
      h,
      across ? w : l,
      color,
    );
  dims(0, conveyor - 0.14, 1.12, 0.26, len, "#465a72");
  for (let side of [-1, 1]) dims(0.58 * side, conveyor, 0.075, 0.17, len, c);
  for (let q = -len / 2 + 0.15; q < len / 2; q += 0.29)
    beam2(
      x + (across ? q : 0),
      conveyor,
      z + (across ? 0 : q),
      across ? 0.22 : 1.05,
      0.036,
      across ? 1.05 : 0.22,
      "#8fa9bb",
    );
  for (let q = -len / 2 + 0.4; q < len / 2; q += 2)
    beam2(
      x + (across ? q : 0),
      4.86,
      z + (across ? 0 : q),
      0.32,
      0.94,
      0.32,
      steel,
    );
}
belt2(22, 31.45, 17.8, sea);
belt2(19, 22, 6, sea, true);
belt2(27.25, 22, 10.5, violet, true);
belt2(16, 20, 3.2, sea);
for (let s of [-1, 1]) {
  beam2(16 + s * 0.58, 3.57, 10.25, 0.075, 0.18, 16.9, sea, -0.219);
  for (let z = 4; z < 18; z += 3) {
    const h = 1.68 + (3.68 * (z - 2)) / 16.5;
    beam2(16 + 0.5 * s, h / 2, z, 0.13, h, 0.14, steel);
  }
}
beam2(16, 3.39, 10.25, 1.1, 0.26, 16.95, frameSteel, -0.219);
for (let i = 0; i < 66; i++)
  beam2(
    16,
    1.702 + (i * 3.68) / 66,
    2 + i * 0.25,
    1.06,
    0.06,
    0.19,
    "#8ba4bd",
    -0.219,
  );
signboard("AUTO LABEL", 19.3, deck + 0.04, 19.45, 4.4, 0.75, sea);
signboard("BREAK PACK", 31, deck + 0.04, 19.45, 5.7, 0.75, violet);
for (let side of [-1, 1])
  beam2(18, 5.85, 22 + side * 0.79, 0.25, 2.9, 0.23, frameSteel);
beam2(18, 7.24, 22, 1.5, 0.27, 1.85, sea);
beam2(18, 6.75, 22, 0.48, 0.88, 0.45, steel);
signboard("LABEL", 18, 7.21, 22.94, 1.39, 0.27, sea, false);
const press = box(18, 6.28, 22, 0.46, 0.38, 0.45, "#f9fbff", annex);
const divider = box(22, 5.73, 22, 0.94, 0.2, 0.087, rail, annex);
for (const x of [32.7, 35]) {
  beam2(x, 5.25, 22, 2.1, 0.19, 2.35, "#eef4fa");
  for (let s of [-1, 1]) beam2(x + s * 0.87, 4.88, 22, 0.14, 0.88, 2, steel);
  for (let i = 0; i < 3; i++) {
    beam2(x - 0.7 + i * 0.7, 5.49, 21.26, 0.57, 0.26, 0.63, violet);
    for (let k = 0; k < 3; k++)
      beam2(
        x - 0.86 + i * 0.7 + 0.16 * k,
        5.69,
        21.3,
        0.135,
        0.18,
        0.22,
        "#e8b477",
      );
  }
}
const breakWorker = worker();
annex.add(breakWorker.g);
bakeParts(breakWorker.g);
breakWorker.g.position.set(32.9, deck, 23.43);
breakWorker.g.rotation.y = Math.PI;
const stations = aisleCenters.map((z, i) => {
  for (let s of [-1, 1]) {
    beam2(17.84, 4.87, z + s * 0.87, 4.72, 0.17, 0.12, sea);
    for (let x of [15.66, 17.85, 20.03])
      beam2(x, 4.67, z + s * 0.87, 0.13, 0.55, 0.13, steel);
  }
  for (let k = 0; k < 27; k++)
    beam2(15.58 + 0.17 * k, 4.91 - 0.007 * k, z, 0.13, 0.14, 1.62, "#657f9b");
  signboard("FR 0" + (i + 1), 18, 4.43, z + 1.48, 2.7, 0.62, sea);
  const w = worker();
  annex.add(w.g);
  bakeParts(w.g);
  w.g.position.set(20.86, deck, z + 0.48);
  const v = lift.clone();
  annex.add(v);
  const cabin = v.children[lift.children.indexOf(cab)],
    tower = v.children[lift.children.indexOf(mast)];
  const fork = cabin.children[cab.children.indexOf(turret)];
  return { w, v, cabin, tower, fork };
});
for (const sign of [-1, 1]) {
  beam2(17.35, 2.01, 2 + sign * 0.72, 1.13, 0.94, 0.06, "#183755");
  beam2(17.35, 2.62, 2 + sign * 0.76, 1.18, 0.12, 0.12, sea);
}
beam2(17.35, 2.65, 2, 1.23, 0.11, 1.65, frameSteel);
signboard("RFID", 17.35, 2.717, 2, 1.14, 0.62, sea);
const readPulse = box(17.35, 2.06, 2, 0.036, 0.87, 1.31, sea, annex);
readPulse.material = new THREE.MeshBasicMaterial({
  color: 0x23ffd1,
  opacity: 0.42,
  transparent: true,
});
// Parts totes and pack benches remain on the upper level.
for (let col = 0; col < 2; col++) {
  const x = 30.25 + col * 4.4;
  for (const z of [28.8, 33.4]) {
    for (const dx of [-1.38, 1.38])
      for (const dz of [-0.5, 0.5])
        beam2(x + dx, 5.46, z + dz, 0.1, 2.1, 0.1, frameSteel);
    for (let level = 0; level < 3; level++) {
      const h = 4.61 + level * 0.66;
      beam2(x, h, z, 2.9, 0.09, 1.17, steel);
      for (let q = -1; q <= 1; q++) {
        beam2(
          x + 0.91 * q,
          h + 0.24,
          z,
          0.79,
          0.36,
          0.95,
          level === 1 ? violet : "#758da8",
        );
        beam2(x + 0.91 * q, h + 0.24, z + 0.481, 0.36, 0.14, 0.02, "#fff6dd");
      }
    }
  }
}
signboard("PARTS", 32.4, 4.43, 36, 4, 0.75, violet);
const gateLamp = box(17.35, 2.77, 2.69, 0.7, 0.12, 0.12, sea, annex);
const openCarton = group(annex);
for (let side of [-1, 1]) {
  box(0.26 * side, 0.2, 0, 0.04, 0.38, 0.56, "#c49159", openCarton);
  box(0, 0.2, 0.26 * side, 0.55, 0.38, 0.04, "#dfab76", openCarton);
  box(0.37 * side, 0.38, 0, 0.2, 0.03, 0.56, "#e4b781", openCarton).rotation.z =
    side * 0.27;
}
const piece = box(0, 0, 0, 0.15, 0.2, 0.16, violet, annex);
bakeParts(openCarton);
bakeParts(platform);
function drawOutbound(t) {
  const q =
    outbound.clock +
    (outbound.blocked ? 0 : clamp(t / pitchTime - shipping.tick));
  readPulse.visible = false;
  openCarton.visible = piece.visible = false;
  gateLamp.material = material("#648a97");
  press.position.y = 6.35;
  for (const [i, { v, cabin, tower, fork, w }] of stations.entries()) {
    v.position.set(13, 0.13, aisleCenters[i]);
    cabin.position.y = 0.1;
    tower.position.y = 0;
    fork.rotation.y = 0;
    w.g.rotation.y = -Math.PI / 2;
    w.arms.forEach((a) => (a.rotation.x = -0.18));
  }
  breakWorker.arms.forEach(
    (a, k) => (a.rotation.x = -0.4 + 0.45 * Math.sin(q * 3 + k)),
  );
  for (const p of outbound.loads) {
    const age = q - p.start,
      l = p.loc,
      z = l.az;
    const { v, cabin, tower, fork, w } = stations[l.aisle];
    const pickup = between(age, 4, 6),
      travel = between(age, 6, 13);
    const y = lerp(l.y, 5.05, travel);
    const x = lerp(l.x, 16.27, travel);
    const pz = lerp(l.z, z, pickup);
    if (age < 16) {
      const px = lerp(13, l.x, between(age, 0, 4));
      v.position.set(
        lerp(lerp(px, 14.81, travel), 13, between(age, 13, 16)),
        0.13,
        z,
      );
      const h =
        lerp(0.1, y - 0.19, between(age, 0, 4)) * (1 - between(age, 13, 16));
      cabin.position.y = h;
      tower.position.y = h * 0.52;
      fork.rotation.y =
        ((-l.side * Math.PI) / 2) * between(age, 2, 4) * (1 - pickup);
    }
    const delay = 41 - (z - 22) / 1.25;
    const roll = between(age, 13, 17);
    const others = outbound.loads.filter(
      (o) =>
        o.start < p.start &&
        o.loc.aisle === l.aisle &&
        q - o.start < delay + 11,
    ).length;
    const px = lerp(x, 19.46 - others * 1.58, roll),
      py = y - 0.25 * roll;
    if (age < delay + 11) {
      shipPart(packages, packageIndex, px, py + 0.1, pz, 1.53, 0.2, 1.26);
      packages.setColorAt(packageIndex++, tone.set("#92613c"));
    }
    for (const b of p.boxes) {
      const a = age - b.n;
      if (b.loose && a >= 52 && a < 55.8) {
        openCarton.visible = true;
        openCarton.position.set(33, 5.37, 22);
        const f = between(a, 52, 55.8);
        piece.visible = true;
        piece.position.set(
          33 + 0.47 * f,
          5.74 + 0.6 * Math.sin(Math.PI * f),
          22 - 0.72 * f,
        );
      }
      if (a >= (b.loose ? 52 : 64)) continue;
      let bx,
        by,
        bz,
        c = "#fff0c9";
      if (a < delay) {
        const u = between(a, delay - 1, delay);
        const k = 11 - b.n;
        bx = lerp(px + ((k % 3) - 1) * 0.5, 22, u);
        by =
          lerp(py + 0.21 + Math.floor(k / 6) * 0.43, conveyor, u) +
          0.38 * Math.sin(u * Math.PI);
        bz = lerp(pz + ((Math.floor(k / 3) % 2) - 0.5) * 0.57, z, u);
        if (u > 0) {
          w.g.rotation.y =
            -Math.PI *
            (0.5 +
              smooth(between(u, 0, 0.7)) * (1 - smooth(between(u, 0.7, 1))));
          w.arms.forEach(
            (arm) => (arm.rotation.x = -0.34 - 0.48 * Math.sin(u * Math.PI)),
          );
        }
      } else if (a < 41) {
        bx = 22;
        by = conveyor;
        bz = 22 + (41 - a) * 1.25;
      } else if (b.loose) {
        bx = 22 + (a - 41);
        by = conveyor;
        bz = 22;
        c = violet;
        if (a < 42) divider.rotation.y = -0.62;
      } else {
        if (a < 42) divider.rotation.y = 0.62;
        if (a >= 44.3 && a <= 45.7)
          press.position.y = 5.99 + (0.36 * Math.abs(a - 45)) / 0.7;
        if (a >= 45) c = sea;
        if (a < 47) {
          bx = 22 - (a - 41);
          by = conveyor;
          bz = 22;
        } else if (a < 62) {
          bx = 16;
          bz = 22 - (20 * (a - 47)) / 15;
          by = 1.71 + 3.67 * between(bz, 2, 18.5);
        } else {
          bx = a < 63 ? 16 + 1.35 * (a - 62) : 17.35 + 1.65 * (a - 63);
          bz = 2;
          by = 1.72;
          readPulse.visible = Math.abs(a - 63) < 0.36;
          if (readPulse.visible) gateLamp.material = material("#40f5ac");
        }
      }
      cargo(bx, by, bz, 0, c);
    }
  }
}
