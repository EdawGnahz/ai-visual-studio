function addTractor(g, x, i) {
  const paint = ["#17519c", "#183457", "#fc651f"][i];
  box(x, 0.56, -17.99, 3.46, 0.29, 0.22, "#92a4b4", g);
  for (let n = 0; n < 4; n++)
    box(x, 0.74 + n * 0.16, -17.98, 1.94, 0.038, 0.07, "#adb8cb", g);
  box(x, 3.32, -15.97, 3.12, 0.31, 1.64, paint, g);
  for (const s of [-1, 1]) {
    box(x + s * 1.54, 2.39, -17.63, 0.14, 1.19, 0.18, paint, g);
    box(x + s * 1.7, 1.63, -16.27, 0.04, 0.08, 0.42, "#182938", g);
    box(x + s * 1.7, 0.73, -15.63, 0.11, 0.09, 0.92, "#dae1ec", g);
    box(x + s * 1.66, 2.46, -15.52, 0.13, 1.09, 0.44, paint, g);
  }
  box(x, 1.27, -16.45, 3.38, 2.1, 2.78, paint, g);
  box(x, 2.41, -16.4, 3.24, 1.15, 2.51, "#233953", g);
  box(x, 3.06, -16.4, 3.42, 0.23, 2.69, paint, g);
  box(x, 1, -17.9, 2, 0.66, 0.08, "#283b4d", g);
  for (const side of [-1, 1]) {
    box(x + side * 1.71, 1.32, -15.28, 0.04, 1.47, 0.035, "#33485a", g);
    box(x + side * 1.71, 1.86, -16.53, 0.04, 0.06, 2.49, "#dae9f7", g);
    box(x + side * 1.7, 2.2, -17.23, 0.39, 0.085, 0.08, "#343d47", g);
    wheel(x + side * 1.72, 0.6, -16.8, 0.5, g, true);
    box(x + side * 1.39, 1, -17.9, 0.44, 0.26, 0.1, "#fff5ca", g);
    box(x + side * 1.74, 2.2, -17.15, 0.24, 0.47, 0.34, "#1b3149", g);
  }
}
const lot = group(annex);
function paving(...args) {
  box(...args, lot);
}
paving(42, -0.2, -29, 60, 0.55, 28, "#506881");
paving(-2, -0.2, -21, 28, 0.55, 12, "#586e86");
for (let i = 0; i < 3; i++) {
  const x = dockX(i);
  parkedTruck(x, -16.27, 3.59, 7.75, i);
  for (const sign of [-1, 1])
    paving(x + sign * 2.34, 0.1, -20, 0.09, 0.03, 9.8, "#cfdae1");
  signboard("D0" + (i + 1), x, 0.14, -24, 3.25, 1.1, frameSteel);
}
for (const z of [-42.7, -26, -25.7])
  paving(39, 0.09, z, 53.8, 0.025, 0.1, "#ffc85f");
for (let x = 13; x < 66; x += 2)
  paving(x, 0.095, -30, 1.13, 0.03, 0.09, "#e8eff4");
for (const [i, m] of laneModels.slice(0, 3).entries()) {
  for (const side of [-1, 1]) {
    paving(m.x + side * 2.19, 0.1, -20, 0.09, 0.03, 9.8, "#b9d0e0");
    paving(m.x + 18 + side * 2.2, 0.1, -36.9, 0.09, 0.03, 10.8, "#c3d7e4");
  }
  signboard("L0" + (i + 1), m.x, 0.14, -22.1, 3.25, 1.36, cyan);
  signboard("Q0" + (i + 1), m.x + 18, 0.14, -32.05, 3.25, 1.1, mint);
}
for (let x of [14, 39, 63]) {
  paving(x, 2.6, -42.2, 0.15, 5.2, 0.15, frameSteel);
  paving(x, 5.2, -41.85, 1.4, 0.16, 0.88, "#eff6ff");
}
for (let x = 15; x < 65; x += 2)
  paving(x, 0.42, -42.7, 0.14, 0.81, 0.14, frameSteel);
paving(39, 0.77, -42.72, 52, 0.12, 0.15, blueGrey);
paving(60, 1.22, -35, 4, 2.36, 3, "#d5e5f1");
paving(60, 1.82, -35, 4.03, 0.8, 3.04, frameSteel);
paving(60, 2.52, -35, 4.6, 0.28, 3.4, mint);
paving(60, 1, -31.85, 0.4, 2, 0.44, coral);
for (let i = 0; i < 7; i++)
  paving(60, 1.91, -31.4 + i * 0.8, 0.12, 0.19, 0.8, i % 2 ? coral : "#ffffff");
signboard("GATE  01", 60, 0.14, -24, 7, 1.52, frameSteel);
signboard("YARD   /   LIVE LOADING", 25, 0.14, -38, 18, 2.4, "#3b5069");
bakeParts(lot);
function moveTrailer(m, d, t) {
  const ease = (u) => {
    u = Math.max(0, Math.min(1, u));
    return u * u * (3 - 2 * u);
  };
  const dz = d.exit === null ? 0 : -24 * ease((t - d.exit - 1.5) / 12.5);
  m.shutter.scale.y =
    d.exit === null ? 0.055 : 0.055 + 0.945 * ease((t - d.exit) / 1.5);
  m.trailer.position.z = dz;
  m.trailer.visible = dz > -24;
  m.hand.g.visible = m.extension.visible = d.exit === null;
  const u = d.back === null ? 0 : (t - d.back) / 16;
  m.standby.visible = t >= d.arrival;
  m.waitDoor.scale.y = 1 - 0.945 * ease((u - 0.91) / 0.09);
  // Reverse out of the marked bay, cross the apron, then back to the dock.
  const across = ease((u - 0.26) / 0.44);
  m.standby.position.set(
    m.x + 18 * (1 - across),
    0,
    -36.5 + 12 * ease(u / 0.28) + 12 * ease((u - 0.7) / 0.3),
  );
  m.standby.rotation.y =
    (-Math.PI / 2) * (ease((u - 0.23) / 0.15) - ease((u - 0.58) / 0.15));
  return dz;
}

$("fleetView").onclick = () => {
  view(10);
  moveTo({
    x: laneModels[0].x,
    y: 1.85,
    z: -12.8,
    size: 7.9,
    width: 9,
    angle: -54,
    tilt: 23,
  });
};
$("yardView").onclick = () => view(10);
$("towerEnter").onclick = () => view(10);
$("yardSearch").onclick = () => $("manifestOpen").click();
const yardDocks = shipping.lanes.slice(0, 3).map((l) => l.dock);
const yardRows = yardDocks.map((d, i) => {
  const row = document.createElement("div");
  row.className = "booking";
  row.innerHTML =
    "<strong></strong><small></small><button>签到</button><button>+30 分</button>";
  $("bookings").append(row);
  const [head, sub, arrive, delay] = row.children;
  for (const [b, n] of [
    [arrive, 0],
    [delay, 50],
  ])
    b.onclick = () => {
      d.schedule(shipping.tick, n);
      towerPanel();
      if (paused) render();
    };
  return (t) => {
    const l = shipping.lanes[i];
    head.textContent =
      l.id +
      "　" +
      d.truck() +
      "　" +
      d.state(t) +
      " · " +
      (d.exit === null ? l.count % 60 : 60) +
      "/60";
    sub.textContent =
      d.truck(1) +
      " · " +
      (d.back !== null
        ? "靠台中"
        : t >= d.arrival
          ? "已签到"
          : stamp(d.arrival * pitchTime));
    arrive.disabled = t >= d.arrival;
    delay.disabled = t >= d.arrival;
  };
});
const faultLog = [];
const faultKeys = shipping.lanes.map((l) =>
  btn("yardFaults", l.id, () => {
    l.fault = !l.fault;
    faultLog.unshift({
      tick: shipping.tick,
      text: l.id + (l.fault ? " 故障 · 新箱回流" : " 已修复"),
    });
    faultLog.length = Math.min(faultLog.length, 8);
    towerPanel();
    if (paused) render();
  }),
);
const columns = new Map();
for (const cell of stock.cells) {
  const { aisle, side, x } = cell.loc;
  const key = [aisle, side, x].join("/");
  if (!columns.has(key)) columns.set(key, []);
  columns.get(key).push(cell);
}
const heatTiles = [...columns.values()]
  .sort(
    ([a], [b]) =>
      a.loc.aisle - b.loc.aisle || a.loc.side - b.loc.side || a.loc.x - b.loc.x,
  )
  .map((cells) => {
    const loc = cells[0].loc;
    const tile = btn("heatCells", "", () => {
      aisleIndex = loc.aisle;
      $("warehouseStock").click();
      const hits = [...$("locations").querySelectorAll("button")].filter((b) =>
        cells.some((c) => describeCell(c) === b.title),
      );
      for (const b of hits) b.style.outline = "2px solid #f28b2e";
      hits[0]?.click();
    });
    return () => {
      const n = cells.filter((c) => c.stored !== null).length;
      tile.style.background = [
        "#dfe8f2",
        "#b7dfef",
        "#79c8dc",
        "#38a8bc",
        "#167ba4",
        "#14477d",
      ][n];
      tile.title = loc.code + " 所在列 · " + n + "/5";
      tile.setAttribute("aria-label", tile.title);
      return n;
    };
  });
function towerPanel() {
  const active = mode === 10;
  document.body.classList.toggle("tower", active);
  $("towerUI").hidden = !active;
  const faults = shipping.lanes.filter((l) => l.fault).length;
  $("towerEnter").textContent = faults
    ? "设备故障 " + faults + " · 控制塔 ›"
    : "运营控制塔　›";
  if (!active) return;
  const t = shipping.tick;
  yardRows.forEach((f) => f(t));
  const busy = yardDocks.filter((d) => d.exit === null).length;
  const waiting = yardDocks.filter(
    (d) => d.arrival <= t && d.back === null,
  ).length;
  const trips = yardDocks.reduce(
    (n, d) => n + d.trips + Number(d.exit !== null && t >= d.exit),
    0,
  );
  const stats = [
    ["靠台", busy + "/3"],
    ["候车", waiting],
    ["累计离台", trips],
  ]
    .map(([k, v]) => "<div><b>" + v + "</b>" + k + "</div>")
    .join("");
  if ($("yardStats").innerHTML !== stats) $("yardStats").innerHTML = stats;
  faultKeys.forEach((b, i) => {
    const l = shipping.lanes[i];
    b.classList.toggle("down", !!l.fault);
    b.textContent = l.id + (l.fault ? " 修复" : !l.open ? " 暂停" : " 正常");
  });
  $("faultCount").textContent = faults ? faults + " 台故障" : "无故障";
  const used = heatTiles.reduce((sum, f) => sum + f(), 0);
  $("heatLabel").textContent =
    "库存热力图　" +
    used +
    " / " +
    stock.cells.length +
    " · " +
    Math.round((used / stock.cells.length) * 100) +
    "%";
  $("yardLog").textContent =
    [...faultLog, ...yardDocks.flatMap((d) => d.history)]
      .sort((a, b) => b.tick - a.tick)
      .slice(0, 5)
      .map((e) => stamp(e.tick * pitchTime) + "　" + e.text)
      .join("\n") || "暂无调度事件";
}
