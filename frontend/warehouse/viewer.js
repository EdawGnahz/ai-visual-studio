const cg = new THREE.BoxGeometry(),
  capacity = 6000,
  draws = {};
for (const [name, col] of Object.entries({
  carton: "#c79a68",
  tape: "#edd1a3",
  label: "#eee8cf",
  wood: "#ab815a",
})) {
  const m = new THREE.InstancedMesh(cg, material(col), capacity);
  m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  m.castShadow = m.receiveShadow = true;
  m.frustumCulled = false;
  scene.add(m);
  draws[name] = { m, n: 0 };
}
const tmp = new THREE.Object3D();
function part(k, x, y, z, w, h, d) {
  let r = draws[k];
  if (r.n >= capacity) return;
  tmp.position.set(x, y, z);
  tmp.scale.set(w, h, d);
  tmp.updateMatrix();
  r.m.setMatrixAt(r.n++, tmp.matrix);
}
function pack(x, y, z) {
  part("carton", x, y + 0.21, z, 0.4, 0.42, 0.47);
  part("tape", x, y + 0.428, z, 0.075, 0.015, 0.475);
  part("label", x + 0.1, y + 0.23, z + 0.24, 0.088, 0.09, 0.014);
}
function skid(p) {
  part("wood", p.x, p.y + 0.14, p.z, 1.37, 0.2, 1.05);
}
const poses = ["全仓", "收货区", "暂存区", "G1 通道门", "VNA 高位区", "俯视"];
let mode = 0;
poses.forEach((v, i) => {
  let b = document.createElement("button");
  b.textContent = v;
  b.onclick = () => {
    mode = i;
    render();
  };
  $("views").append(b);
});
const events = [],
  stat = (k, v) =>
    '<div class="stat"><span>' + k + "</span><b>" + v + "</b></div>";
let now = 0,
  shiftDay = 1,
  minutes = 0,
  night = 0,
  paused = false,
  speed = 1,
  prev = performance.now(),
  shiftBase = 0;
function render() {
  generate(now);
  const t = now;
  stock.settle(jobs, t);
  for (const d of Object.values(draws)) d.n = 0;
  let receiving = [0, 0, 0],
    picking = [0, 0, 0],
    scan = [null, null, null],
    latest = [[], [], []],
    formed = 0,
    staged = 0,
    rcj = null,
    vj = null,
    jj = [null, null, null],
    stacked = [0, 0, 0],
    scannedToday = 0,
    storedToday = 0;
  for (const j of jobs) {
    if (j.vs >= shiftBase && j.vs <= t) storedToday++;
    if (j.js <= t && t < j.rp) staged++;
    if (j.full <= t && j.jp > t) formed++;
    if (j.jp <= t) jj[j.d] = j;
    if (j.rp <= t) rcj = j;
    if (j.vp <= t) vj = j;
  }
  for (const cell of stock.cells) {
    if (cell.initial) {
      const v = cell.loc;
      skid(v);
      part("carton", v.x, v.y + 0.61, v.z, 1.12, 0.72, 0.99);
    }
  }
  for (const j of lots) {
    if (j.born > t) continue;
    if (j.vs <= t && !stock.has(j)) continue;
    let pos = position(j, t);
    if (j.jp !== undefined && j.jp <= t) skid(pos);
    for (let c of j.items) {
      if (c.a > t) continue;
      let age = t - c.a,
        side = j.s < 3 ? 0 : 1;
      if (c.a + 0.5 <= t && c.a + 0.5 >= shiftBase) scannedToday++;
      if (age < 0.7) scan[j.d] = c;
      if (
        t >= c.pick &&
        (!latest[j.d][side] || latest[j.d][side].pick < c.pick)
      )
        latest[j.d][side] = c;
      const dx = ((c.n % 3) - 1) * 0.43,
        dz = ((Math.floor(c.n / 3) % 2) - 0.5) * 0.51,
        dy = 0.25 + 0.43 * Math.floor(c.n / 6);
      if (t >= c.put) {
        pack(pos.x + dx, pos.y + dy, pos.z + dz);
        if (j.jp === undefined || j.jp > t) stacked[j.d]++;
        continue;
      }
      let lane = dockX(j.d),
        z = slotZ(j.s);
      if (t < c.pick) {
        receiving[j.d]++;
        pack(
          lane,
          0.92,
          lerp(-11.6, -10.85, between(age, 0, 0.4)) +
            (z + 10.85) * between(age, 0.65, 2.6),
        );
      } else {
        picking[j.d]++;
        let u = between(t, c.pick, c.put);
        pack(
          lerp(lane, pos.x + dx, u),
          lerp(0.92, pos.y + dy, u) + 0.37 * Math.sin(Math.PI * u),
          lerp(z, pos.z + dz, u),
        );
      }
    }
  }
  for (const d of Object.values(draws)) {
    d.m.count = d.n;
    d.m.instanceMatrix.needsUpdate = true;
  }
  for (let d = 0; d < 3; d++) {
    let team = docks[d];
    team.sc.arms[1].rotation.x = -0.25 + 0.24 * Math.sin(t * 2.5 - d);
    team.laser.visible = !!scan[d];
    for (let side = 0; side < 2; side++) {
      const w = team.pack[side],
        c = latest[d][side];
      if (!c) continue;
      let x = dockX(d),
        z = slotZ(c.lot.s),
        sign = side ? 1 : -1,
        age = t - c.pick,
        u = between(age, 0, 2) * (1 - between(age, 2.1, 3.9));
      let next = cartons.find(
        (k) => k.lot.d === d && (k.lot.s < 3 ? 0 : 1) === side && k.pick > t,
      );
      let dest = next ? slotZ(next.lot.s) : z;
      w.g.position.set(
        x + sign * (0.84 + 0.76 * u),
        0.12,
        lerp(z, dest, between(age, 2.1, 4.8)) + 0.35,
      );
      w.g.rotation.y = sign * (u - 0.5) * Math.PI;
      w.arms.forEach((a) => (a.rotation.x = -0.2 - 0.45 * u));
      w.legs.forEach(
        (l, k) => (l.rotation.x = 0.3 * Math.sin(5 * t + k * Math.PI)),
      );
    }
    let j = jj[d];
    if (j) {
      let upcoming = jobs.find((k) => k.d === d && k.jp > t);
      let q =
        t < j.js
          ? path(jackRoute(j), between(t, j.jp, j.js))
          : path(
              [
                j.st,
                point(dockX(d) + (upcoming?.s < 3 ? -3 : 3), j.st.z),
                point(
                  dockX(d) + (upcoming?.s < 3 ? -3 : 3),
                  upcoming ? slotZ(upcoming.s) : -5.6,
                ),
                upcoming ? dockPos(upcoming) : point(dockX(d) + 1.65, -5.6),
              ],
              between(t, j.js, j.js + 3.3),
            );
      team.hand.position.set(q.x, 0.12, q.z);
      team.hand.rotation.y = q.rot;
      team.puller.g.position.set(
        q.x + 1.77 * Math.cos(q.rot),
        0.12,
        q.z - 1.77 * Math.sin(q.rot),
      );
      team.puller.g.rotation.y = q.rot + Math.PI / 2;
      team.puller.legs.forEach(
        (l, k) => (l.rotation.x = 0.34 * Math.sin(6 * t + k * Math.PI)),
      );
    }
  }
  if (rcj) {
    let next = jobs.find((j) => j.rp > t);
    let q =
      t < rcj.rs
        ? path(rcRoute(rcj), between(t, rcj.rp, rcj.rs))
        : path(
            [...rcRoute(next || rcj)].reverse(),
            between(t, rcj.rs, rcj.rs + 4.1),
          );
    let rot = t < rcj.rs ? q.rot : q.rot + Math.PI;
    rc.rotation.y = rot;
    rc.position.set(
      q.x - 1.17 * Math.cos(rot),
      0.12,
      q.z + 1.17 * Math.sin(rot),
    );
  }
  if (vj) {
    let age = t - vj.vp,
      loc = vj.loc,
      stow = between(age, 2.8, 4.6) * (1 - between(age, 6.2, 7.1)),
      returning = between(age, 7.1, 9.6);
    const q = approach(vj, between(age, 0.4, 2.8) * (1 - returning)),
      yaw = q.rot;
    const offset = 1.46 - 0.49 * stow;
    lift.rotation.y = yaw;
    lift.position.set(
      q.x - offset * Math.cos(yaw),
      0.12,
      q.z + offset * Math.sin(yaw),
    );
    cab.position.y = 0.09 + (loc.y - 0.25) * stow;
    mast.position.y = 0.55 * (loc.y - 0.25) * stow;
    turret.rotation.y = ((-loc.side * Math.PI) / 2) * stow;
    reach.position.x =
      1.61 * between(age, 4.6, 5.9) * (1 - between(age, 6.2, 6.8));
  }
  let mount = $("mount"),
    w = mount.clientWidth,
    h = mount.clientHeight;
  if (
    renderer.domElement.clientWidth !== w ||
    renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
    renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
  )
    renderer.setSize(w, h, false);
  const targets = [
      [0, 2, 15, 27],
      [0, 1, -7, 10],
      [0, 1, 6, 10],
      [0, 1.5, 15, 7],
      [0, 4, 32, 15],
      [0, 0, 15, 32],
    ],
    v = targets[mode],
    span = Math.max(v[3], (v[3] * 1.75) / (w / h));
  cam.left = (-span * w) / h;
  cam.right = -cam.left;
  cam.top = span;
  cam.bottom = -span;
  cam.updateProjectionMatrix();
  cam.position.set(
    v[0] + (mode === 5 ? 0 : 32),
    v[1] + (mode === 5 ? 60 : 38),
    v[2] + (mode === 5 ? 0.01 : 22),
  );
  cam.lookAt(v[0], v[1], v[2]);
  renderer.render(scene, cam);
  [...$("views").children].forEach((b, i) =>
    b.classList.toggle("active", i === mode),
  );
  $("docks").innerHTML = docks
    .map((_, i) => stat("D0" + (i + 1) + "  线侧在码", stacked[i] + " 箱"))
    .join("");
  $("ops").innerHTML =
    stat(
      "满托待拉",
      formed + waiting.filter((j) => j.full <= t).length + " 托",
    ) +
    stat("暂存待取", staged + " 托") +
    stat(
      "RC-02",
      !rcj || t > rcj.rs + 4.1 ? "待取" : t < rcj.rs ? "载货穿门" : "空载返程",
    ) +
    stat(
      "VNA-01",
      !vj || t > vj.vs + 3.5 ? "待取" : t < vj.vs ? "巷内存放" : "返回交接位",
    );
  $("daily").innerHTML =
    stat(
      "已扫码",
      cartons.filter((c) => c.a + 0.5 >= shiftBase && c.a + 0.5 <= t).length +
        " 箱",
    ) + stat("已上架", storedToday + " 托");
  updateLedger();
  let m = night
    ? (1020 + Math.floor((night / 6) * 900)) % 1440
    : 480 + Math.floor(minutes);
  $("clock").textContent =
    "DAY " +
    String(shiftDay + (night >= 2.8 ? 1 : 0)).padStart(2, "0") +
    "   " +
    String(Math.floor(m / 60)).padStart(2, "0") +
    ":" +
    String(m % 60).padStart(2, "0");
  $("shift").textContent = night ? "夜间快进" : "08:00 – 17:00 日班";
  $("legend").textContent = [
    "三门收货 → 暂存 → G1 隔墙门 → VNA 巷道",
    "随机分箱 · 18 个线侧托盘位",
    "线尾至暂存区：5 个位距",
    "暂存区后沿至 G1：5 个位距",
    "6 排横向五层货架 · 3 条 VNA 巷道",
    "俯视平面 · 两段间隔均为 5 个位距",
  ][mode];
  document.body.classList.toggle("night", !!night);
}
// Retain in-flight work and the latest stored pallet in each location across shifts.
function compactHistory() {
  const keep = (j) => !(j.vs < now - 65) || stock.has(j);
  for (const list of [jobs, lots]) {
    const survivors = list.filter(keep);
    list.length = 0;
    list.push(...survivors);
  }
  const recent = cartons.filter((c) => c.put > now - 65);
  cartons.length = 0;
  cartons.push(...recent);
}
function advance(dt) {
  while (dt > 0.000001) {
    if (night) {
      let part = Math.min(dt, 6 - night);
      night += part;
      dt -= part;
      if (night >= 6) {
        generate(now);
        stock.settle(jobs, now);
        shiftDay++;
        shiftBase = now;
        minutes = 0;
        night = 0;
        compactHistory();
      }
    } else {
      let part = Math.min(dt, (540 - minutes) / speed);
      now += part * speed;
      minutes += part * speed;
      dt -= part;
      if (minutes >= 539.999999) night = 0.000001;
    }
  }
}
$("pause").onclick = () => {
  paused = !paused;
  $("pause").textContent = paused ? "继续运行" : "暂停";
  prev = performance.now();
};
$("speed").onchange = (e) => (speed = +e.target.value);
$("close").onclick = () => {
  if (!night) {
    now += 540 - minutes;
    minutes = 540;
    night = 0.000001;
  }
  paused = false;
  $("pause").textContent = "暂停";
  prev = performance.now();
  render();
};
let lastPaint = -1;
function frame(ts) {
  if (!paused) advance((ts - prev) / 1000);
  prev = ts;
  if (ts - lastPaint > 75) {
    render();
    lastPaint = ts;
  }
  requestAnimationFrame(frame);
}
render();
requestAnimationFrame(frame);
