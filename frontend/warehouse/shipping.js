const shipping = new ShippingSorter(
    (tick, free, lanes) => outbound.step(tick, free, lanes),
    fleet,
  ),
  annex = group(),
  frameSteel = "#263f60",
  cyan = "#1387ec",
  coral = "#ed8031";
const shipStatic = group(annex);
function fixture(x, y, z, w, h, d, c, rot = 0) {
  const m = box(x, y, z, w, h, d, c, shipStatic);
  m.rotation.y = rot;
  return m;
}
function signboard(text, x, y, z, width, height, bg, flat = true) {
  tag(text, x, y, z, width, height, "#ffffff", bg, flat);
  const m = scene.children.at(-1);
  annex.add(m);
  return m;
}
fixture(31, -0.25, 1.5, 31, 0.6, 33, "#6a7f9b");
fixture(31, 0.07, 1.5, 30.88, 0.09, 32.9, "#cadae6");
for (let z = -14; z < 18; z += 2)
  fixture(31, 0.12, z, 30.7, 0.009, 0.02, "#a9bfce");
for (let x = 16; x < 47; x += 2)
  fixture(x, 0.12, 1.5, 0.02, 0.009, 32.7, "#a9bfce");
for (let i = 0; i < 144; i++) {
  const { x, z, yaw } = loopAt(i / 3);
  fixture(x, 1.48, z, 0.45, 0.26, 1.55, frameSteel, yaw);
  for (let sign of [-1, 1])
    fixture(
      x + sign * 0.735 * Math.sin(yaw),
      1.59,
      z + sign * 0.735 * Math.cos(yaw),
      0.45,
      0.11,
      0.075,
      "#a0bacc",
      yaw,
    );
  if (i % 6 === 0) {
    fixture(x, 0.8, z, 0.24, 1.4, 0.8, "#637890", yaw);
    fixture(x, 0.19, z, 0.5, 0.1, 1.05, frameSteel, yaw);
  }
}
signboard("SHIPPING  /  01", 31, 0.15, 1.6, 8, 1.25, frameSteel);
signboard("LIVE  LOADING", 31, 0.15, -0.1, 5.6, 0.78, cyan);
signboard("PALLETIZE", 31, 0.15, 3.35, 5.6, 0.78, coral);
const carriers = new THREE.InstancedMesh(geo, material("#526d85"), 48);
carriers.receiveShadow = true;
annex.add(carriers);
const packages = new THREE.InstancedMesh(
  geo,
  new THREE.MeshStandardMaterial({ roughness: 0.72 }),
  7500,
);
packages.castShadow = packages.receiveShadow = true;
packages.frustumCulled = carriers.frustumCulled = false;
annex.add(packages);
const matrixPart = new THREE.Object3D(),
  tone = new THREE.Color();
function shipPart(mesh, n, x, y, z, w, h, d, yaw = 0) {
  matrixPart.position.set(x, y, z);
  matrixPart.rotation.y = yaw;
  matrixPart.scale.set(w, h, d);
  matrixPart.updateMatrix();
  mesh.setMatrixAt(n, matrixPart.matrix);
}
let packageIndex = 0;
function cargo(x, y, z, yaw, color) {
  shipPart(packages, packageIndex, x, y + 0.21, z, 0.49, 0.42, 0.56, yaw);
  packages.setColorAt(packageIndex++, tone.set("#ca9960"));
  shipPart(packages, packageIndex, x, y + 0.426, z, 0.105, 0.014, 0.56, yaw);
  packages.setColorAt(packageIndex++, tone.set(color));
  shipPart(
    packages,
    packageIndex,
    x + 0.136 * Math.cos(yaw),
    y + 0.427,
    z - 0.136 * Math.sin(yaw),
    0.116,
    0.015,
    0.18,
    yaw,
  );
  packages.setColorAt(packageIndex++, tone.set("#fff9e9"));
}
// Induction belt and scanner arch.
fixture(17.25, 1.48, 2, 3.3, 0.24, 1.32, frameSteel);
for (let i = 0; i < 16; i++)
  fixture(15.72 + i * 0.195, 1.63, 2, 0.16, 0.085, 1.2, "#91a7bb");
for (const side of [-1, 1]) {
  fixture(17.35, 1.33, 2 + side * 0.79, 0.18, 2.45, 0.16, frameSteel);
  fixture(16, 0.8, 2 + side * 0.48, 0.15, 1.4, 0.15, frameSteel);
}
fixture(17.35, 2.53, 2, 0.32, 0.16, 1.75, cyan);
fixture(17.35, 2.42, 2, 0.15, 0.06, 1.32, "#42f7c6");
signboard("RFID", 17.2, 0.16, 3.5, 2.4, 0.65, frameSteel);
const yardRoad = { free: -Infinity };
const laneModels = shipping.lanes.map((lane, index) => {
  const { x, z } = loopAt(lane.exit),
    dir = lane.live ? -1 : 1,
    color = lane.live ? cyan : coral;
  const ramp = (dx, y, dz, w, h, len, c) => {
    const m = fixture(x + dx, y, z + dir * dz, w, h, len, c);
    m.rotation.x = dir * Math.atan(0.8 / 5);
    return m;
  };
  ramp(0, 1.18, 3.25, 1.38, 0.15, 5.14, "#8299b3");
  for (let n = 0; n < 24; n++)
    ramp(
      0,
      1.28 - 0.16 * (n - 11.5) * 0.207,
      3.25 + (n - 11.5) * 0.207,
      1.22,
      0.07,
      0.168,
      "#becfdc",
    );
  for (let side of [-1, 1]) {
    ramp(side * 0.698, 1.36, 3.25, 0.108, 0.32, 5.22, color);
    for (const offset of [1.2, 5.2]) {
      const h = 1.6 - 0.16 * offset;
      fixture(
        x + side * 0.54,
        0.125 + h / 2,
        z + dir * offset,
        0.1,
        h,
        0.14,
        frameSteel,
      );
    }
  }
  const lamp = box(
    x + 0.87,
    2.02,
    z + dir * 1.05,
    0.19,
    0.31,
    0.19,
    "#1ad9ac",
    annex,
  );
  fixture(x + 0.87, 1.02, z + dir * 1.05, 0.095, 1.84, 0.095, frameSteel);
  signboard(
    lane.id,
    x,
    0.145,
    z + dir * 3 + dir * 0.08,
    1.36,
    0.62,
    color,
  ).position.x = x - 1.51;
  const hand = worker();
  annex.add(hand.g);
  bakeParts(hand.g);
  hand.g.position.set(x + 1.05, 0.13, z + dir * 5.74);
  hand.g.rotation.y = -Math.PI / 2;
  if (lane.live) {
    lane.dock = new YardDock(index, yardRoad);
    const firstPart = shipStatic.children.length;
    fixture(x, 0.54, -11, 3.62, 0.7, 7.72, "#455b74");
    const trailer = group(annex);
    trailer.add(...shipStatic.children.slice(firstPart));
    addTractor(trailer, x, index);
    const shutter = boxBody(trailer, x, -11, 3.62, 7.74);
    const standby = group(annex);
    const emptyTruck = trailer.clone();
    const waitDoor = emptyTruck.children[trailer.children.indexOf(shutter)];
    emptyTruck.position.set(-x, 0, 12.5);
    standby.add(emptyTruck);
    hand.g.position.y = 0.93;
    const extension = group(annex);
    extension.position.set(x, 0, -7.7);
    box(0, 0.991, -0.5, 1.15, 0.14, 1, frameSteel, extension);
    for (let r = 0; r < 16; r++)
      box(0, 1.08, -(r + 0.5) / 16, 1.09, 0.055, 0.039, "#a1b4c6", extension);
    bakeParts(extension);
    return {
      x,
      z,
      dir,
      color,
      lamp,
      hand,
      extension,
      trailer,
      standby,
      shutter,
      waitDoor,
    };
  } else {
    for (let side of [-1, 1]) {
      const px = x + side * 0.93;
      pallet(px, 0.13, 13.35, shipStatic);
      for (let k of [-1, 1]) {
        fixture(px + k * 0.81, 0.15, 13.35, 0.052, 0.02, 1.48, "#ed993c");
        fixture(px, 0.15, 13.35 + k * 0.74, 1.65, 0.02, 0.052, "#ed993c");
      }
    }
    signboard(lane.id + "  /  PALLET", x, 0.16, 15.19, 3.23, 0.68, coral);
  }
  return { x, z, dir, color, lamp, hand };
});
bakeParts(shipStatic);
function destination(lane, m, n) {
  if (lane.live) {
    const k = n % 60;
    return {
      x: m.x + ((k % 5) - 2) * 0.56,
      y: 0.93 + Math.floor((k % 10) / 5) * 0.43,
      z: -14.35 + Math.floor(k / 10) * 0.66,
    };
  }
  const k = n % 12;
  return {
    x: m.x + (Math.floor(n / 12) % 2 ? 0.93 : -0.93) + ((k % 3) - 1) * 0.47,
    y: 0.38 + Math.floor(k / 6) * 0.43,
    z: 13.35 + ((Math.floor(k / 3) % 2) - 0.5) * 0.57,
  };
}
function renderShipping(t) {
  annex.visible = !story;
  if (story) return;

  packageIndex = 0;
  const clock = t / pitchTime;
  if (mode === 12) {
    drawHall(t);
    drawNetwork();
    packages.count = packageIndex;
    packages.instanceMatrix.needsUpdate = true;
    packages.instanceColor.needsUpdate = true;
    return;
  }
  for (let k = 0; k < 48; k++) {
    const p = loopAt(clock - k);
    shipPart(carriers, k, p.x, 1.68, p.z, 1.01, 0.14, 1.32, p.yaw);
    const item = shipping.carriers[k];
    if (item) cargo(p.x, 1.76, p.z, p.yaw, item.lane.live ? cyan : coral);
  }
  drawOutbound(t);
  drawEast(clock);
  drawHall(t);
  drawFashion(clock);
  drawNetwork();
  for (const [i, lane] of shipping.lanes.entries()) {
    const m = laneModels[i],
      { x, z, color, dir, hand } = m;
    m.lamp.material = material(canDivert(lane) ? "#1ad9ac" : "#fd4539");
    const offset = lane.live ? moveTrailer(m, lane.dock, clock) : 0;
    const n =
      lane.dock?.exit != null
        ? m.trailer.visible
          ? 60
          : 0
        : lane.count % (lane.live ? 60 : 12);
    for (let k = 0; k < n; k++) {
      const p = destination(lane, m, lane.live ? k : lane.count - n + k);
      cargo(p.x, p.y, p.z + offset, 0, color);
    }
    const point = destination(lane, m, lane.count);
    const pickup = lane.live ? point.z + 1.46 : z + 5.8;
    if (lane.live) m.extension.scale.z = -7.7 - pickup;
    const startX = x + (lane.live ? 1 : 0.51);
    let movement = 0;
    hand.g.position.x = startX;
    hand.g.position.z = lane.live ? pickup : 12.22;
    stride(hand, 0, 0);
    for (const [k, entry] of lane.flow.entries()) {
      const age = clock - entry.start,
        u = between(age, 0, 6),
        v = between(age, 6, 8);
      const end = destination(lane, m, lane.count + k);
      const out = lane.live ? between(age, 0, 4.2) : u;
      const along = between(age, 4.2, 6);
      const belt = lane.live ? lerp(-7.8, pickup, along) : pickup;
      const h = lane.live ? 1.11 : 0.91;
      const carry = smooth(between(v, 0, 0.58));
      const pick = carry * (1 - smooth(between(v, 0.58, 1)));
      if (v > 0) {
        hand.g.position.x = lerp(startX, end.x, pick);
        if (lane.live) hand.g.position.z = lerp(pickup, end.z + 0.7, pick);
        stride(hand, v * 4 * Math.PI, Math.sin(v * Math.PI));
      }
      cargo(
        lerp(x, end.x, carry),
        lerp(lerp(1.76, h, out), end.y, carry) +
          Math.sin(carry * Math.PI) * 0.63,
        lerp(lerp(z, belt, out), end.z, carry),
        0,
        color,
      );
      movement = Math.max(movement, pick);
    }
    hand.g.rotation.y = -Math.PI / 2 + dir * movement * 1.4;
    hand.arms.forEach((a) => (a.rotation.x = -0.22 - 0.56 * movement));
  }
  carriers.instanceMatrix.needsUpdate = true;
  packages.count = packageIndex;
  packages.instanceMatrix.needsUpdate = true;
  packages.instanceColor.needsUpdate = true;
}
