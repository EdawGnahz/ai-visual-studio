const cg = new THREE.BoxGeometry(),
  capacity = 10000,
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
function stride(w, phase, amount) {
  w.legs.forEach((leg, k) => {
    const f = phase + k * Math.PI;
    leg.rotation.x = amount * 0.41 * Math.sin(f);
    w.knees[k].rotation.x = amount * 0.57 * Math.max(0, Math.cos(f));
  });
}
let nextUI = 0;
let now = 0,
  shiftDay = 1,
  minutes = 0,
  night = 0,
  paused = false,
  speed = 1,
  prev = performance.now(),
  shiftBase = 0;
function render() {
  const t = story ? sample(story, storyTime).t : now;
  if (!story) {
    generate(now);
    stock.settle(jobs, t);
    shipping.advance(t, shiftBase);
  }
  visibility(t);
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
    storedToday = 0;
  for (const j of story ? [story] : jobs) {
    if (j.vs >= shiftBase && j.vs <= t) storedToday++;
    if (j.js <= t && t < j.rp) staged++;
    if (j.full <= t && j.jp > t) formed++;
    if (j.jp <= t) jj[j.d] = j;
    if (j.rp <= t) rcj = j;
    if (j.vp <= t) vj = j;
  }
  for (const cell of stock.cells) {
    if (!story && cell.initial && cell.loc.y < slicePlane.constant) {
      const v = cell.loc;
      skid(v);
      part("carton", v.x, v.y + 0.61, v.z, 1.12, 0.72, 0.99);
    }
  }
  for (const j of story ? [story] : lots) {
    if (j.born > t || (!story && j.posted && j.loc.y > slicePlane.constant))
      continue;
    if (!story && j.vs <= t && !stock.has(j)) continue;
    let pos = position(j, t);
    if (!story && j.posted && mode !== 4 && mode !== 5) {
      skid(pos);
      part("carton", pos.x, pos.y + 0.675, pos.z, 1.25, 0.85, 0.99);
      continue;
    }
    if (j.jp !== undefined && j.jp <= t) skid(pos);
    for (let c of j.items) {
      if (c.a > t) continue;
      let age = t - c.a,
        side = j.s < 3 ? 0 : 1;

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
          lerp(-12.9, -10.85, between(age, 0, 0.4)) +
            (z + 10.85) * between(age, 0.65, 2.6),
        );
      } else {
        picking[j.d]++;
        let u = between(t, c.pick, c.put);
        pack(
          lerp(lane, pos.x + dx, u),
          lerp(0.92, pos.y + dy, u) + 0.37 * Math.sin(Math.PI * u),
          lerp(z, pos.z + dz, u) - 0.21 * Math.sin(Math.PI * u),
        );
      }
    }
  }
  for (const d of Object.values(draws)) {
    d.m.count = d.n;
    const matrix = d.m.instanceMatrix;
    if (matrix.clearUpdateRanges && d.n) {
      matrix.clearUpdateRanges();
      matrix.addUpdateRange(0, d.n * 16);
    }
    matrix.needsUpdate = true;
  }
  for (let d = 0; d < 3; d++) {
    let team = docks[d];
    team.sc.arms[1].rotation.x = scan[d] ? -0.24 : 0.18;
    team.laser.visible = !!scan[d];
    for (let side = 0; side < 2; side++) {
      const w = team.pack[side],
        c = latest[d][side];
      const next = (story ? story.items : cartons).find(
        (k) => k.lot.d === d && Number(k.lot.s >= 3) === side && k.pick > t,
      );
      const p = packerPose(d, side, c, next, t);
      w.g.position.set(p.x, 0.12, p.z);
      w.g.rotation.y = p.yaw;
      const bend = c
        ? between(t, c.put - 0.61, c.put) *
          (1 - between(t, c.put, c.put + 0.43)) *
          (c.n < 6 ? 0.29 : 0.09)
        : 0;
      w.g.rotation.order = "YXZ";
      w.g.rotation.x = bend;
      w.arms.forEach((a) => (a.rotation.x = -0.22 + 0.36 * p.reach));
      stride(
        w,
        p.dist * smooth(p.travel) * 5.7,
        p.dist ? Math.sin(Math.PI * p.travel) : 0,
      );
    }
    const j = jj[d],
      upcoming = jobs.find((k) => k.d === d && k.jp > t);
    const pose = (at) =>
      j && at < j.js
        ? jackPose(j, between(at, j.jp, j.js))
        : idleJack(d, j, upcoming, at);
    const q = pose(t),
      prevQ = pose(t - 0.015);
    team.hand.position.set(q.x, 0.12, q.z);
    team.hand.rotation.y = q.rot;
    const feet = (r) => [
      r.x + 1.84 * Math.cos(r.rot),
      r.z - 1.84 * Math.sin(r.rot),
    ];
    const [x, z] = feet(q),
      [px, pz] = feet(prevQ);
    team.puller.g.position.set(x, 0.12, z);
    team.puller.g.rotation.y = q.rot - Math.PI / 2;
    team.puller.arms.forEach((a) => (a.rotation.x = -0.41));
    stride(team.puller, t * 7.4, clamp(Math.hypot(x - px, z - pz) / 0.02));
  }
  if (rcj) {
    let next = story || jobs.find((j) => j.rp > t);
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

  renderShipping(t);
  updateTrace();
  paintCamera();
  if (story) {
    showStory();
    return;
  }
  const time = performance.now();
  if (time < nextUI && !paused) return;
  nextUI = time + 190;
  dockRows.forEach((f, i) => f(stacked[i]));
  opsRows[0](formed + waiting.filter((j) => j.full <= t).length + " 托");
  opsRows[1](staged + " 托");
  opsRows[2](
    !rcj || t > rcj.rs + 4.1 ? "待取" : t < rcj.rs ? "载货穿门" : "空载返程",
  );
  opsRows[3](
    !vj || t > vj.vs + 3.5 ? "待取" : t < vj.vs ? "巷内存放" : "返回交接位",
  );
  scanCount(
    cartons.filter((c) => c.a + 0.5 >= shiftBase && c.a + 0.5 <= t).length,
  );
  putCount(storedToday);
  $("progress").firstChild.style.transform = "scaleX(" + minutes / 540 + ")";
  $("live").textContent = paused ? "已暂停" : night ? "夜间快进" : "模拟运行中";
  updateLedger();
  shippingPanel();
  outboundPanel();
  eastPanel();
  towerPanel();
  campusPanel();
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
        shipping.advance(now, shiftBase);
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
  nextUI = 0;
  render();
  $("pause").textContent = paused ? "继续" : "暂停";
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
  nextUI = 0;
  $("pause").textContent = "暂停";
  prev = performance.now();
  render();
};

function frame(ts) {
  if (story) {
    if (playing && !exporting) {
      storyTime = Math.min(18, storyTime + Math.max(0, ts - prev) / 1000);
      if (storyTime >= 18) {
        playing = false;
        $("filmPlay").textContent = "重播";
      }
      render();
    } else if (moving && !exporting) {
      render();
      if (ts >= moving) moving = 0;
    }
    prev = ts;
    requestAnimationFrame(frame);
    return;
  }
  if (touring && ts >= nextCut && !document.querySelector("dialog[open]"))
    tourStep(ts);
  if (!paused) {
    advance(Math.max(0, (ts - prev) / 1000));
    render();
  } else if (moving) {
    updateTrace();
    const finish = performance.now() >= moving;
    paintCamera();
    if (finish && performance.now() >= moving) moving = 0;
  }
  prev = ts;
  requestAnimationFrame(frame);
}
view(
  location.hash === "#bridge" ||
    document.documentElement.dataset.start === "bridge"
    ? 14
    : location.hash === "#robots" ||
        document.documentElement.dataset.start === "robots"
      ? 15
      : location.hash === "#asrs" ||
          document.documentElement.dataset.start === "asrs"
        ? 12
        : location.hash === "#fashion" ||
            document.documentElement.dataset.start === "fashion"
          ? 11
          : location.hash === "#yard" ||
              document.documentElement.dataset.start === "yard"
            ? 10
            : location.hash === "#east" ||
                document.documentElement.dataset.start === "east"
              ? 9
              : location.hash === "#rfid" ||
                  document.documentElement.dataset.start === "rfid"
                ? 8
                : location.hash === "#outbound" ||
                    document.documentElement.dataset.start === "outbound"
                  ? 7
                  : location.hash === "#shipping" ||
                      document.documentElement.dataset.start === "shipping"
                    ? 6
                    : 0,
);
if (
  location.hash === "#fleet" ||
  document.documentElement.dataset.start === "fleet"
)
  $("fleetView").click();
render();
bootComposition();
requestAnimationFrame(frame);
