const apparel = new ApparelOrders();
fleet.apparel = apparel;
const fashion = group(annex);
let fashionFloor = -1;
const swatches = [
  "#f66b54",
  "#27b7ac",
  "#af82e9",
  "#ffc348",
  "#3a81ed",
  "#e66296",
];
function apparelBelt(g, x, z, y, len, alongZ) {
  const part = (dx, dy, w, h, d, color) =>
    slab(
      g,
      x + (alongZ ? dx : 0),
      y + dy,
      z + (alongZ ? 0 : dx),
      alongZ ? w : d,
      h,
      alongZ ? d : w,
      color,
    );
  part(0, -0.16, 1.26, 0.23, len, frameSteel);
  part(0, -0.025, 1.1, 0.06, len, "#859cb4");
  for (const s of [-1, 1]) part(s * 0.61, 0, 0.06, 0.1, len, "#3cbed2");
  for (let i = 0; i < len; i += 0.66) {
    const q = i - len / 2;
    slab(
      g,
      x + (alongZ ? 0 : q),
      y + 0.011,
      z + (alongZ ? q : 0),
      alongZ ? 1.07 : 0.04,
      0.018,
      alongZ ? 0.04 : 1.07,
      "#b6c7dc",
    );
  }
}
const workTeams = [];
const pickDecks = [0, 1].map((f) => {
  const level = group(fashion),
    frame = group(level),
    y = deck + 5 * f;
  const add = (...a) => slab(frame, ...a);
  const width = f ? 17 : 47,
    cx = f ? 33.5 : 48.5;
  if (f) {
    add(32.55, y - 0.18, 58, 15.1, 0.36, 28, "#b6ccdf");
    add(41.05, y - 0.18, 60.95, 1.9, 0.36, 22.1, "#b6ccdf");
    add(41.05, y - 0.18, 46.05, 1.9, 0.36, 4.1, "#b6ccdf");
  } else add(cx, y - 0.18, 58, width, 0.36, 28, "#b6ccdf");
  for (let x = 26; x < cx + width / 2; x += 5)
    for (let z of [45, 58, 71]) {
      add(x, y - 2.54, z, 0.29, 4.86, 0.29, steel);
      add(x, y - 4.36, z, 0.4, 0.91, 0.4, rail);
    }
  for (const z of [44.2, 71.8]) {
    for (let k = 0; k < width; k += 2)
      add(25.2 + k, y + 0.55, z, 0.07, 1.1, 0.07, rail);
    for (const h of [0.57, 1.07]) {
      add(33.5, y + h, z, 16.9, 0.072, 0.075, rail);
      if (!f) add(58.6, y + h, z, 26.6, 0.072, 0.075, rail);
    }
  }
  for (let b = 0; b < 4; b++) {
    const z = 52 + b * 4;
    for (let r = 0; r < 4; r++) {
      const x = 26.5 + 3 * r;
      for (let sign of [-1, 1])
        add(x, y + 1.23, z + sign * 1.77, 0.97, 2.46, 0.086, steel);
      for (let l = 0; l < 4; l++) {
        add(x, y + 0.16 + l * 0.61, z, 1.06, 0.09, 3.57, steel);
      }
    }
    for (let s of [-1, 1])
      add(39.47, y + 0.45, z + s * 1.16, 1.29, 0.9, 0.12, steel);
    add(39.47, y + 0.92, z, 1.5, 0.13, 2.7, "#f9fbfd");
    add(39.8, y + 1.36, z - 1, 0.08, 0.75, 0.08, steel);
    add(39.8, y + 1.67, z - 1, 0.16, 0.6, 0.82, frameSteel);
    add(39.7, y + 1.67, z - 1, 0.06, 0.46, 0.66, "#4bffce");
    add(39.46, y + 1.13, z + 0.94, 1.04, 0.27, 0.59, indigo);
    floorTag(
      level,
      "W0" + (b + 1),
      37.48,
      y + 0.025,
      z + 1.38,
      1.98,
      0.57,
      frameSteel,
    );
    const w = worker();
    level.add(w.g);
    bakeParts(w.g);
    workTeams.push({ w, f, b, y, z });
  }
  apparelBelt(frame, 41, 57, y + 0.98, 16, true);
  floorTag(
    level,
    "PICK   /   " + (f + 2) + "F",
    33.5,
    y + 0.04,
    69,
    11,
    2.07,
    indigo,
  );
  for (let z of [47, 51, 55, 59, 63, 67])
    for (let x of [28, 31, 34, 37.3])
      add(x, y + 0.016, z, 0.065, 0.02, 1.45, "#fff2ba");
  bakeParts(frame);
  // One instanced stack and ticket per slot. The pick face is always the row nearest W01–W04.
  const stacks = new THREE.InstancedMesh(
      geo,
      new THREE.MeshStandardMaterial(),
      256,
    ),
    tickets = new THREE.InstancedMesh(geo, material("#fffefe"), 256);
  for (const m of [stacks, tickets]) {
    m.castShadow = m.receiveShadow = true;
    m.frustumCulled = false;
    level.add(m);
  }
  const last = Array(256).fill(-1);
  level.userData.refreshBins = () => {
    let changed = false;
    for (let v = 0; v < 64; v++) {
      const c = apparel.inventory.cells[64 * f + v];
      const z = 52 + c.bench * 4 + (c.size - 1.5) * 0.85;
      for (let r = 0; r < 4; r++) {
        const index = v * 4 + r,
          count = r === 3 ? c.face : Math.max(0, Math.min(6, c.back - r * 6));
        const labeled =
          r === 3 && skuTarget?.floor === f && skuTarget?.bench === c.bench;
        const state = labeled ? 10 + count : count;
        if (last[index] === state) continue;
        last[index] = state;
        changed = true;
        const h = count * 0.07,
          x = 26.5 + 3 * r,
          center = y + 0.21 + 0.61 * c.color + h / 2;
        shipPart(stacks, index, x, center, z, 0.92, h, 0.76);
        shipPart(
          tickets,
          index,
          x + 0.47,
          center,
          z,
          0.025,
          labeled ? 0 : Math.min(h * 0.66, 0.14),
          0.34,
        );
        stacks.setColorAt(index, tone.set(garmentPaint[c.color]));
      }
    }
    if (changed) {
      stacks.instanceMatrix.needsUpdate =
        tickets.instanceMatrix.needsUpdate = true;
      stacks.instanceColor.needsUpdate = true;
    }
  };
  return level;
});
const ringRadius = 10 / Math.PI;
function fashionLoop(t) {
  const a = ((t % 52) + 52) % 52;
  if (a < 16) return [50 + a, 56, 0];
  if (a < 26) {
    const v = (a - 16) / ringRadius;
    return [
      66 + ringRadius * Math.sin(v),
      56 + ringRadius * (1 - Math.cos(v)),
      -v,
    ];
  }
  if (a < 42) return [66 - (a - 26), 56 + ringRadius * 2, -Math.PI];
  const v = (a - 42) / ringRadius;
  return [
    50 - ringRadius * Math.sin(v),
    56 + ringRadius * (1 + Math.cos(v)),
    -Math.PI - v,
  ];
}
const sorterDeck = group(pickDecks[0]);
function fashionFixture(...args) {
  return slab(sorterDeck, ...args);
}

for (let x of [40.23, 41.77])
  for (let z of [48.26, 49.74])
    fashionFixture(x, 7.72, z, 0.13, 6.55, 0.13, steel);
apparelBelt(sorterDeck, 45.5, 49, 5.38, 9, false);
apparelBelt(sorterDeck, 50, 52.5, 5.38, 7, true);
apparelBelt(sorterDeck, 54, 68, 5.38, 20, false);
apparelBelt(sorterDeck, 44, 46.75, 5.38, 42.5, true);
fashionFixture(43.84, 4.23, 34.8, 2.14, 0.3, 19.2, blueGrey);
for (let z of [28.5, 36, 43])
  fashionFixture(44, 2.1, z, 0.38, 4.2, 0.36, steel);
for (let i = 0; i < 52; i++) {
  const [x, z, r] = fashionLoop(i);
  fashionFixture(x, 5.19, z, 1.03, 0.24, 1.36, frameSteel).rotation.y = r;
  if (i % 3 === 0) fashionFixture(x, 4.82, z, 0.23, 0.85, 0.23, steel);
}
for (let i = 0; i < 6; i++) {
  const x = 54 + i * 2;
  apparelBelt(sorterDeck, x, 65.2, 5.38, 5.6, true);
  for (let s of [-1, 1])
    fashionFixture(x + s * 0.64, 5.51, 65.4, 0.08, 0.25, 4.8, swatches[i]);
  floorTag(
    pickDecks[0],
    "F0" + (i + 1),
    x,
    4.46,
    69.43,
    1.77,
    0.7,
    swatches[i],
  );
}
floorTag(
  pickDecks[0],
  "FASHION   SORT",
  58,
  4.44,
  59.2,
  10.2,
  1.98,
  frameSteel,
);
bakeParts(sorterDeck);
function shirt(x, y, z, k, r = 0) {
  function piece(a, b, dy, w, d, col) {
    shipPart(
      packages,
      packageIndex,
      x + a * Math.cos(r) + b * Math.sin(r),
      y + dy,
      z + b * Math.cos(r) - a * Math.sin(r),
      w,
      0.082,
      d,
      r,
    );
    packages.setColorAt(packageIndex++, tone.set(col));
  }
  piece(0, 0, 0.049, 0.53, 0.79, garmentPaint[k]);
  piece(0, -0.19, 0.054, 0.87, 0.29, garmentPaint[k]);
  piece(0, -0.313, 0.062, 0.17, 0.15, "#f2f6ff");
  piece(0.12, -0.096, 0.069, 0.102, 0.07, "#fffaf4");
}
// A single, reusable texture labels the four-by-four section in local shelf coordinates.
const rackLegend = (() => {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 1280;
  const ctx = canvas.getContext("2d"),
    map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const plane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.84, 3.2),
    new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false }),
  );
  plane.rotation.y = Math.PI / 2;
  plane.visible = false;
  fashion.add(plane);
  let previous = "";
  function update(target) {
    plane.visible = !!target;
    if (!target) return;
    const start = target.i - (target.i % 16);
    const group = apparel.inventory.cells.slice(start, start + 16);
    const key =
      target.i +
      "/" +
      group.map((c) => c.face + ":" + apparel.inventory.available(c)).join(",");
    if (key === previous) return;
    previous = key;
    plane.position.set(
      36.1,
      deck + target.floor * 5 + 1.32,
      52 + target.bench * 4,
    );
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "#173454";
    ctx.fillRect(52, 40, 1432, 120);
    ctx.fillStyle = "#ffffff";
    ctx.textBaseline = "middle";
    ctx.textAlign = "left";
    ctx.font = "bold 65px Arial,Microsoft YaHei";
    ctx.fillText(
      target.slot.slice(0, 6) + "   /   " + apparelStyles[target.bench],
      114,
      100,
    );
    ctx.fillStyle = "#a5d9ff";
    ctx.textAlign = "right";
    ctx.font = "bold 48px Arial,Microsoft YaHei";
    ctx.fillText("尺码  ·  可用件数", 1420, 100);
    ctx.textAlign = "center";
    for (const c of group) {
      const x = 768 + (1.5 - c.size) * 340,
        y = (2.92 - 0.46 - 0.61 * c.color) * 400;
      ctx.fillStyle = c === target ? "#ffbf34" : "#f5f8fc";
      ctx.fillRect(x - 100, y - 37, 200, 74);
      ctx.fillStyle = "#183549";
      ctx.font = "bold 48px Arial";
      ctx.fillText(
        apparelSizes[c.size] + "  ·  " + apparel.inventory.available(c),
        x,
        y + 2,
      );
    }
    map.needsUpdate = true;
  }
  function hit(event) {
    const rect = surface.getBoundingClientRect(),
      ray = new THREE.Raycaster();
    ray.setFromCamera(
      {
        x: (2 * (event.clientX - rect.left)) / rect.width - 1,
        y: 1 - (2 * (event.clientY - rect.top)) / rect.height,
      },
      cam,
    );
    const uv = ray.intersectObject(plane, false)[0]?.uv;
    if (!uv) return null;
    const col = Math.round(1.5 + ((0.5 - uv.x) * 3.84) / 0.85);
    const row = Math.round((uv.y * 3.2 - 0.74) / 0.61);
    if (col < 0 || col > 3 || row < 0 || row > 3) return null;
    return Math.floor(skuTarget.i / 16) * 16 + row * 4 + col;
  }
  return { update, hit };
})();
function drawFashion(t) {
  const visible = [0, 5, 11].includes(mode);
  fashion.visible = visible;
  if (!visible) return;
  pickDecks[1].visible = fashionFloor !== 0;
  pickDecks[0].visible = fashionFloor !== 1;
  for (const level of pickDecks)
    if (level.visible) level.userData.refreshBins();
  rackLegend.update(skuTarget);
  if (skuTarget) {
    const c = skuTarget,
      y = deck + 5 * c.floor,
      z = 52 + 4 * c.bench;
    eastPart(34.95, y + 1.26, z, 0.09, 2.48, 3.58, "#203348");
    for (let k = 1; k < 4; k++)
      eastPart(35.53, y + 1.28, z + 0.85 * (k - 2), 1.06, 2.44, 0.04, steel);
    for (let i = 0; i < 16; i++) {
      const slot = apparel.inventory.cells[Math.floor(c.i / 16) * 16 + i];
      for (let j = 1; j < slot.face; j++)
        eastPart(
          35.972,
          y + 0.21 + slot.color * 0.61 + j * 0.07,
          z + (slot.size - 1.5) * 0.85,
          0.016,
          0.009,
          0.73,
          "#183554",
        );
    }
  }
  for (const c of apparel.inventory.cells) {
    if (!pickDecks[c.floor].visible) continue;
    const z = 52 + 4 * c.bench + (c.size - 1.5) * 0.85,
      y = deck + 5 * c.floor + 0.46 + c.color * 0.61;
    if (c === skuTarget || c.held || c.moving || c.count) {
      const col =
        c === skuTarget
          ? "#ffb51c"
          : c.count
            ? "#c86ffa"
            : c.moving
              ? "#27dbea"
              : "#6dfe8b";
      for (const sign of [-1, 1]) {
        eastPart(36.06, y + sign * 0.258, z, 0.056, 0.046, 0.84, col);
        eastPart(36.06, y, z + sign * 0.395, 0.056, 0.516, 0.045, col);
      }
    }
  }
  const lower = fashionFloor !== 1;
  for (const { w, f, b, y, z } of workTeams) {
    const task = apparel.active.find(
      (o) => o.floor === f && o.bench === b && t - o.start < 24,
    );
    const age = task ? t - task.start : 23.99;
    const walk = smooth(between(age, 3, 9)) - smooth(between(age, 15, 22));
    const reach = smooth(between(age, 0, 2)) - smooth(between(age, 3, 9));
    w.g.position.set(
      36.62 + 1.69 * walk,
      y,
      z + 0.39 + reach * ((task ? task.cell.size : 1) - 1.5) * 0.85,
    );
    w.g.rotation.y =
      -Math.PI / 2 -
      Math.PI * (smooth(between(age, 1, 3)) - smooth(between(age, 14, 16)));
    stride(w, walk * 9, Math.sin(walk * Math.PI));
    w.arms.forEach(
      (a) => (a.rotation.x = -0.33 + 0.24 * Math.sin(walk * Math.PI)),
    );
  }
  if (lower)
    for (let i = 0; i < 52; i++) {
      const [x, z, rot] = fashionLoop(t + i);
      shipPart(packages, packageIndex, x, 5.37, z, 0.91, 0.127, 1.23, rot);
      packages.setColorAt(
        packageIndex++,
        tone.set(i % 4 ? "#8296ab" : "#4ca1c7"),
      );
    }
  for (const o of apparel.active) {
    const a = t - o.start,
      s = t - o.induct,
      station = 52 + 4 * o.bench;
    let x = 41,
      y = 5.38 + 5 * o.floor,
      z = station,
      r = 0;
    if (o.floor === 1 && fashionFloor === 0 && a < 31) continue;
    if (!lower && (o.floor !== 1 || a >= 29)) continue;
    if (a < 3) continue;
    if (a < 12) {
      const reach = smooth(between(a, 3, 5)),
        walk = smooth(between(a, 3, 9));
      x =
        lerp(35.94, 36.62, reach) +
        1.69 * walk +
        1.12 * smooth(between(a, 9, 12));
      z += (o.cell.size - 1.5) * 0.85 * (1 - walk);
      y =
        lerp(
          deck + 5 * o.floor + 0.29 + 0.61 * o.cell.color + o.cell.face * 0.07,
          y,
          reach,
        ) +
        0.15 * Math.sin(walk * Math.PI);
    } else if (a < 28) {
      const out = 28 - (station - 49);
      x = lerp(39.43, 41, between(a, out - 2, out));
      z = lerp(station, 49, between(a, out, 28));
    } else if (a < 31) {
      z = 49;
      y -= 5 * o.floor * smooth(between(a, 28, 31));
      eastPart(x, y - 0.13, z, 1.36, 0.23, 1.34, indigo);
    } else if (s < 0) {
      y = 5.38;
      x = 41 + Math.min(9, a - 31);
      z = 49 + Math.max(0, a - 40);
    } else {
      y = 5.38;
      const exit = 38 - 2 * o.lane;
      if (s < exit) {
        [x, z, r] = fashionLoop(s);
        y = 5.45;
      } else if (s < exit + 5) {
        x = 54 + o.lane * 2;
        z = lerp(56 + 2 * ringRadius, 68, (s - exit) / 5);
      } else if (s < 53) {
        x = 44 + 53 - s;
        z = 68;
      } else {
        x = 44;
        z = lerp(68, 25.5, between(s, 53, 66));
      }
    }
    shirt(x, y, z, o.cell.color, r);
  }
}
