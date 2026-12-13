// East annex shares the upper-level walkway and ships at grade.
const east = group(annex),
  mint = "#009988",
  blueGrey = "#809ab7",
  indigo = "#6054ca";
function addEast(x, y, z, w, h, d, c, tilt = 0) {
  const m = box(x, y, z, w, h, d, c, east);
  m.rotation.x = tilt;
  return m;
}
const doors = [49.7, 55.1, 60.5];
addEast(60.25, -0.25, 15, 27.5, 0.6, 60, "#657e9a");
addEast(60.25, 0.07, 15, 27.45, 0.09, 59.95, "#c4d3e3");
for (let z = -14; z <= 44; z += 2)
  addEast(60.25, 0.124, z, 27.4, 0.012, 0.022, "#a6bace");
for (let x = 47; x < 74; x += 2)
  addEast(x, 0.124, 15, 0.022, 0.012, 59.8, "#a6bace");
addEast(58.5, 4.28, 32.5, 26, 0.24, 24, blueGrey);
addEast(42, 4.28, 25.5, 7, 0.24, 3.9, blueGrey);
for (let z of [23.7, 27.3]) addEast(42, 5.35, z, 7, 0.09, 0.09, rail);
for (let x = 46; x <= 71; x += 5) {
  for (let z of [21, 32, 44]) {
    addEast(x, 2.07, z, 0.34, 4.15, 0.34, steel);
    addEast(x, 0.55, z, 0.46, 0.9, 0.46, rail);
  }
  addEast(x, 3.93, 32.5, 0.2, 0.43, 23.9, frameSteel);
}
for (let z of [20.7, 44.2]) {
  for (let x = 46; x <= 71; x += 2.5)
    addEast(x, 4.95, z, 0.08, 1.1, 0.08, rail);
  for (let y of [4.96, 5.5]) {
    addEast(54.7, y, z, 18.4, 0.075, 0.075, rail);
    addEast(68.6, y, z, 5.4, 0.075, 0.075, rail);
  }
}
for (let z = 21; z <= 44; z += 2.5)
  addEast(71.15, 4.96, z, 0.08, 1.1, 0.08, rail);
for (let y of [4.96, 5.5]) addEast(71.15, y, 32.5, 0.07, 0.07, 23.4, rail);
const operators = [];
for (const [x, caption] of [
  [49, "CHECK"],
  [57, "PACK"],
]) {
  for (let dir of [-1, 1]) {
    addEast(x, 5, 25.5 + dir * 0.73, 0.16, 2.6, 0.16, frameSteel);
    addEast(x + 2, 5.22, 25.5 + dir * 1.58, 3, 0.18, 1.42, "#e8eef5");
    for (let dx of [1, 3])
      addEast(x + dx, 4.85, 25.5 + dir * 1.58, 0.16, 0.85, 1, steel);
    for (let dx of [0.95, 1.68, 2.41, 3.14])
      addEast(
        x + dx,
        5.52,
        25.5 + dir * 1.84,
        0.64,
        0.42,
        0.58,
        dir === 1 ? "#be9056" : violet,
      );
  }
  addEast(x, 6.38, 25.5, 1.12, 0.25, 1.79, indigo);
  signboard(caption, x, 6.52, 25.5, 1.08, 0.54, indigo);
  signboard(caption, x, 4.43, 29.7, 3.7, 0.79, indigo);
  const w = worker();
  annex.add(w.g);
  bakeParts(w.g);
  w.g.position.set(x, deck, 26.71);
  w.g.rotation.y = Math.PI;
  operators.push(w);
}
for (let row of [33, 37]) {
  for (let x of [49.5, 56, 62.5, 69]) {
    for (let s of [-1, 1])
      addEast(x + 2.05 * s, 5.48, row, 0.13, 2.16, 1, steel);
    for (let j = 0; j < 3; j++) {
      addEast(x, 4.6 + j * 0.69, row, 4.1, 0.09, 1.23, frameSteel);
      for (let k = 0; k < 5; k++) {
        const u = x - 1.56 + 0.78 * k;
        addEast(
          u,
          4.88 + j * 0.69,
          row,
          0.69,
          0.43,
          1,
          (k + j) % 3 ? indigo : mint,
        );
        addEast(u, 4.89 + j * 0.69, row + 0.51, 0.38, 0.18, 0.018, "#fcf6df");
      }
    }
  }
}
signboard("PARCEL   /   2F", 58, 4.43, 41.3, 11, 1.55, indigo);
function eastBelt(a, b, n) {
  const dx = b[0] - a[0],
    dz = b[2] - a[2],
    dy = b[1] - a[1],
    len = Math.hypot(dx, dz, dy);
  const x = (a[0] + b[0]) / 2,
    y = (a[1] + b[1]) / 2,
    z = (a[2] + b[2]) / 2;
  const tilt = dz ? -Math.atan(dy / dz) : 0;
  addEast(
    x,
    y - 0.14,
    z,
    dx ? len : 1.1,
    0.21,
    dx ? 1.1 : len,
    frameSteel,
    tilt,
  );
  for (let s of [-1, 1])
    addEast(
      x + (dx ? 0 : s * 0.55),
      y,
      z + (dx ? s * 0.55 : 0),
      dx ? len : 0.085,
      0.16,
      dx ? 0.085 : len,
      indigo,
      tilt,
    );
  for (let i = 0; i < n; i++) {
    const f = (i + 0.5) / n;
    addEast(
      a[0] + f * dx,
      a[1] + f * dy,
      a[2] + f * dz,
      dx ? (len / n) * 0.85 : 1,
      0.052,
      dx ? 1 : (len / n) * 0.85,
      "#9aacbf",
      tilt,
    );
    if (i % 10 === 0 && a[2] + f * dz < 20.5) {
      const h = a[1] + f * dy - 0.21;
      addEast(a[0] + f * dx, h / 2, a[2] + f * dz, 0.4, h, 0.42, steel);
    }
  }
}
const parcelPath = [
  [33, 5.38, 25.5],
  [65, 5.38, 25.5],
  [65, 5.38, 20.5],
  [65, 1.17, 2],
  [65, 1.17, -7.6],
];
for (let k = 1; k < parcelPath.length; k++)
  eastBelt(
    parcelPath[k - 1],
    parcelPath[k],
    Math.ceil(
      Math.hypot(...parcelPath[k].map((v, i) => v - parcelPath[k - 1][i])) * 3,
    ),
  );
for (const [i, x] of [...doors, 65].entries()) {
  const col = i === 3 ? indigo : mint;
  parkedTruck(x, -10.59, 3.84, 7.8, i === 3 ? 0 : 1);
  signboard(
    i === 3 ? "PARCEL" : "T0" + (i + 1),
    x,
    0.147,
    -20,
    3.55,
    0.91,
    col,
  );
  if (i === 3) continue;
  for (let s of [-1, 1]) {
    addEast(x + s * 1.91, 0.148, 2, 0.09, 0.014, 16.95, mint);
    for (let z of [5.7, 8.5, 11.3])
      addEast(x + s * 0.97, 0.147, z, 1.78, 0.016, 0.055, "#faaf33");
  }
  signboard("STAGE 0" + (i + 1), x, 0.15, 12.3, 3.37, 0.74, mint);
}
for (let x = 24; x < 61; x += 1.2) addEast(x, 0.15, 16, 0.7, 0.01, 0.08, mint);
signboard("DISPATCH", 55, 0.15, 18.29, 7.4, 0.95, frameSteel);
for (let z = 1; z <= 14; z += 3) {
  addEast(70, 0.16, z, 4, 0.018, 2.64, "#a1b9cc");
  addEast(71.91, 0.8, z, 0.17, 1.32, 1.5, steel);
  addEast(71.78, 1.18, z, 0.17, 0.32, 0.48, mint);
}
signboard("AMR", 70, 0.16, 15, 2.9, 0.75, mint);
// Conveyor feed and the two packing machines.
for (let q = 0; q < 9; q++)
  addEast(33, 5.27, 23.1 + q * 0.255, 1.08, 0.13, 0.22, "#9cabc3");
for (const x of [49, 57]) {
  addEast(x, 5.99, 25.5, 0.19, 0.59, 0.45, steel);
  addEast(x, 5.92, 26.25, 0.5, 0.19, 0.13, "#44e5c7");
}
for (const x of doors) {
  addEast(x, 0.48, -4.9, 3.65, 0.14, 3.5, blueGrey, 0.215);
  for (let j = 0; j < 6; j++)
    addEast(x, 0.86 - 0.125 * j, -6.5 + 0.55 * j, 3.68, 0.04, 0.07, rail);
}
bakeParts(east);
function eastPart(x, y, z, w, h, d, color) {
  shipPart(packages, packageIndex, x, y, z, w, h, d);
  packages.setColorAt(packageIndex++, tone.set(color));
}
function parcelBox(x, y, z, sealed) {
  eastPart(x, y + 0.17, z, 0.65, 0.34, 0.54, sealed ? "#be8d55" : violet);
  if (sealed) eastPart(x, y + 0.35, z, 0.26, 0.016, 0.21, "#fffada");
  else
    for (let k = -1; k < 2; k++)
      eastPart(x + 0.184 * k, y + 0.36, z, 0.147, 0.125, 0.26, "#e3b77f");
}
function vanPos(n) {
  return [
    65 + ((n % 4) - 1.5) * 0.75,
    0.91 + Math.floor(n / 28) * 0.38,
    -13.7 + Math.floor((n % 28) / 4) * 0.68,
  ];
}
function cargoPallet(x, y, z) {
  eastPart(x, y + 0.1, z, 1.55, 0.18, 1.26, "#aa7d53");
  for (let k = 0; k < 12; k++)
    cargo(
      x + ((k % 3) - 1) * 0.5,
      y + 0.2 + Math.floor(k / 6) * 0.43,
      z + ((Math.floor(k / 3) % 2) - 0.5) * 0.57,
      0,
      coral,
    );
}
function vehicle(x, z, loaded) {
  eastPart(x, 0.31, z, 1.72, 0.34, 1.46, frameSteel);
  eastPart(x, 0.5, z, 1.63, 0.09, 1.39, mint);
  eastPart(x, 0.34, z + 0.735, 1.19, 0.095, 0.036, "#54ffd0");
  if (loaded) cargoPallet(x, 0.55, z);
}
function dockPos3(i, k) {
  return [
    doors[i] + (k % 2 ? 0.85 : -0.85),
    0.91,
    -13.32 + Math.floor(k / 2) * 1.77,
  ];
}
function drawEast(t) {
  for (const [i, w] of operators.entries())
    w.arms.forEach(
      (arm, k) => (arm.rotation.x = -0.31 + 0.53 * Math.sin(t * 2.2 + k + i)),
    );
  for (const p of fleet.parcels) {
    const a = t - p.start;
    if (a < 0) {
      if (a >= -2)
        parcelBox(
          33,
          5.38 + 0.2 * Math.sin(((a + 2) * Math.PI) / 2),
          lerp(22.8, 25.5, (a + 2) / 2),
          false,
        );
      continue;
    }
    let x = 33 + Math.min(a, 32),
      z = 25.5,
      y = conveyor;
    if (a > 32) {
      z = 25.5 - ((Math.min(a, 48) - 32) * 33.1) / 16;
      y = 1.17 + 4.21 * between(z, 2, 20.5);
    }
    if (a > 48) {
      const pos = vanPos((fleet.loaded + fleet.parcels.indexOf(p)) % 56),
        u = between(a, 48, 50);
      x = lerp(x, pos[0], u);
      y = lerp(y, pos[1], u) + Math.sin(u * Math.PI) * 0.4;
      z = lerp(z, pos[2], u);
    }
    if (p.garment && a < 24) shirt(x, y, z, p.lane);
    else parcelBox(x, y, z, a >= 24);
  }
  for (let k = 0; k < fleet.loaded % 56; k++) parcelBox(...vanPos(k), true);
  for (const [i, n] of fleet.docks.entries())
    for (let k = 0; k < n % 6; k++) cargoPallet(...dockPos3(i, k));
  const busy = new Set();
  for (const m of fleet.moves) {
    const dir = m.index,
      i = dir,
      source =
        laneModels[i + 3].x +
        (Math.floor((m.items[0].seq || 0) / 12) % 2 ? 0.93 : -0.93),
      dest = doors[i];
    const age = t - m.start;
    if (age < 0) {
      cargoPallet(source, 0.38, 13.35);
      continue;
    }
    if (age < 14) {
      busy.add(i);
      const park = laneModels[i + 3].x;
      if (age < 1.5) {
        vehicle(
          lerp(park, source, age / 1.5),
          lerp(15.1, 13.35, age / 1.5),
          false,
        );
        cargoPallet(source, 0.38, 13.35);
      } else if (age < 8) {
        const u = between(age, 1.5, 8);
        vehicle(
          lerp(source, dest, between(u, 0.14, 0.79)),
          lerp(13.35, 16.5, between(u, 0, 0.14)) - 8 * between(u, 0.79, 1),
          true,
        );
      } else
        vehicle(
          lerp(dest, park, between(age, 9.4, 13.25)),
          lerp(8.5, 17.2, between(age, 8, 9.4)) - 2.1 * between(age, 13.25, 14),
          false,
        );
    }
    if (age >= 8 && age < 24) cargoPallet(dest, 0.16, 8.5);
    if (age >= 24) {
      const [x, y, z] = dockPos3(i, fleet.docks[i] % 6),
        u = between(age, 24, 32);
      const px = lerp(dest, x, u),
        pz = lerp(8.5, z, u),
        py = lerp(0.53, y, between(u, 0.38, 0.68));
      eastPart(px, py - 0.19, pz, 1.64, 0.36, 1.42, steel);
      cargoPallet(px, py, pz);
    }
  }
  for (let i = 0; i < 3; i++)
    if (!busy.has(i)) vehicle(laneModels[i + 3].x, 15.1, false);
  vehicle(70, 1, false);
  for (let k = 1; k <= 4; k++) vehicle(70, 1 + 3 * k, false);
}

const eastShots = [
  ["东区总览", 57, 2, 14, 35, 10, 59, 24],
  ["小件复核", 49, 5, 26, 7, 18, 41, 8],
  ["封箱下行", 62, 4.7, 22, 10, -16, 42, 10],
  ["整托转运", 43, 1.5, 13, 12, 0, 49, 23],
  ["集货装车", 56, 1, 0, 19, 15, 48, 14],
];
function eastSelect(k) {
  const [label, x, y, z, size, angle, tilt, width] = eastShots[k];
  tourState(false);
  moveTo({ x, y, z, size, angle, tilt, width });
  $("title").textContent = label;
  [...$("eastViews").children].forEach((b, i) =>
    b.classList.toggle("active", i === k),
  );
}
eastShots.forEach(([label], i) => btn("eastViews", label, () => eastSelect(i)));
$("eastEnter").onclick = () => view(9);
const eastMetrics = ["已拣选", "已复核", "已封箱", "已装车"].map((label) => {
  const el = document.createElement("div");
  el.innerHTML = "<small>" + label + " / 单</small><b></b>";
  $("eastCounts").append(el);
  return el.lastChild;
});
const eastLoads = [
  "待集货与转运",
  "集货位待装",
  "T01 已装",
  "T02 已装",
  "T03 已装",
].map((label) => metric("dockCounts", label));
let latestParcel;
function eastPanel() {
  const active = mode === 9;
  document.body.classList.toggle("east", active);
  $("eastUI").hidden = !active;
  if (!active) return;
  [fleet.picked, fleet.checked, fleet.sealed, fleet.loaded].forEach((n, i) =>
    write(eastMetrics[i], n),
  );
  const staged = fleet.moves.filter(
    (m) => shipping.tick >= m.stage && shipping.tick < m.load,
  ).length;
  [fleet.moves.length - staged, staged, ...fleet.docks].forEach((n, i) =>
    eastLoads[i](n + " 托"),
  );
  if (latestParcel === fleet.latest[0]) return;
  latestParcel = fleet.latest[0];
  $("parcels").replaceChildren();
  for (const p of fleet.latest) {
    const el = document.createElement("div");
    el.innerHTML =
      "<b>" +
      p.id +
      " · " +
      p.units +
      " 件</b><small>CTN-" +
      p.source +
      (p.sku ? " · " + p.sku : "") +
      "　/　" +
      (typeof p.pallet === "number" ? "PLT-" + p.pallet : p.pallet) +
      "</small>";
    $("parcels").append(el);
  }
}

let resumeManifest = false;
function renderManifest() {
  const q = $("manifestFilter").value.trim().toUpperCase();
  const list = $("manifestRows");
  list.replaceChildren();
  for (const r of fleet.log) {
    const boxes = r.boxes.map((n) => "CTN-" + n).join(" · ");
    const pallets = [
      ...new Set(
        [r.pallet].flat().map((p) => (typeof p === "number" ? "PLT-" + p : p)),
      ),
    ].join(" · ");
    if (
      ![
        boxes,
        pallets,
        r.bill,
        r.chute,
        r.truck,
        r.door,
        r.sku,
        r.origin,
        r.task,
        r.sourceSlot,
        r.slot,
        ...r.tags,
      ]
        .join(" ")
        .toUpperCase()
        .includes(q)
    )
      continue;
    const el = btn("manifestRows", "", () => {
      $("manifest").close();
      if (r.door.startsWith("L")) focusLane(Number(r.door.slice(1)) - 1);
      else {
        view(9);
        eastSelect(4);
      }
    });
    el.innerHTML =
      "<b>" +
      r.bill +
      "</b><span>" +
      stamp(r.tick * pitchTime) +
      "</span><span>" +
      r.door +
      " ›</span><small>" +
      (r.truck ? r.truck + "　/　" : "") +
      (r.sku
        ? (r.lines ? r.lines.length + " 箱" : r.sku) +
          " · " +
          r.units +
          " 件　/　"
        : "") +
      (r.slot ? r.slot + "　/　" : "") +
      (r.origin && !r.lines ? r.origin + "　/　" : "") +
      (r.task ? r.task + "　/　" : "") +
      (r.chute ? "服装滑道 " + r.chute : boxes) +
      "　/　" +
      pallets +
      (r.lines
        ? "<br>" +
          r.lines
            .map(
              (x) =>
                "CTN-" +
                x.id +
                " · " +
                x.caseId +
                " · " +
                x.sku +
                " × " +
                x.units,
            )
            .join("<br>")
        : "") +
      "</small>";
  }
  if (!list.children.length) list.textContent = "没有匹配的装车记录";
  list.scrollTop = 0;
}
$("manifestFilter").oninput = renderManifest;
$("manifestOpen").onclick = () => {
  resumeManifest = !paused;
  paused = true;
  $("manifestFilter").value = "";
  renderManifest();
  $("manifest").showModal();
};
$("manifestClose").onclick = () => $("manifest").close();
$("manifest").onclose = () => {
  paused = !resumeManifest;
  prev = performance.now();
};
