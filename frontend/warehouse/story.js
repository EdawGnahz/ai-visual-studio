// Replay samples a single job's recorded times. It never advances the scheduler.
let story = null,
  storyTime = 0,
  playing = false,
  returnPaused = false,
  exporting = false;
const chapters = [
  "扫码",
  "码托",
  "液压车",
  "暂存",
  "RC 转运",
  "VNA 上架",
  "入库",
];
const beats = [0, 2, 5, 8, 10, 13, 17, 18];
function jobTimes(j) {
  return [j.born, j.items[0].pick, j.jp, j.js, j.rp, j.vp, j.vs, j.vs + 1];
}
function sample(j, s) {
  const times = jobTimes(j);
  const i = Math.max(
    0,
    Math.min(
      6,
      beats.findLastIndex((v) => v <= s),
    ),
  );
  const t = lerp(times[i], times[i + 1], between(s, beats[i], beats[i + 1]));
  return { t, i };
}
function stageOf(j, t) {
  if (t >= j.vs) return 6;
  if (t >= j.vp) return 5;
  if (t >= j.rp) return 4;
  if (t >= j.js) return 3;
  if (t >= j.jp) return 2;
  return t >= j.items[0].pick ? 1 : 0;
}
function jobStatus(j) {
  return j.full <= now && j.jp === undefined
    ? "满托等待"
    : chapters[stageOf(j, now)];
}
function stamp(t) {
  if (t < 0) return "开班前";
  const m = Math.floor(t % 540) + 480;
  return (
    "D" +
    (Math.floor(t / 540) + 1) +
    " " +
    String(Math.floor(m / 60)).padStart(2, "0") +
    ":" +
    String(m % 60).padStart(2, "0")
  );
}
function listJobs() {
  const entries = lots.filter(
    (j) => j.born <= now && (!j.posted || stock.has(j)),
  );
  const done = entries.filter((j) => j.posted).sort((a, b) => b.vs - a.vs);
  const active = entries
    .filter((j) => !j.posted)
    .sort((a, b) => stageOf(b, now) - stageOf(a, now));
  $("jobList").replaceChildren();
  for (const j of [...done.slice(0, 1), ...active, ...done.slice(1)]) {
    const b = btn("jobList", "", () => {
      closeList();
      choose(j);
    });
    b.dataset.id = j.id;
    const n = j.items.filter((c) => c.put <= now).length;
    b.innerHTML =
      "<strong>PLT-" +
      j.id +
      "</strong><span>D0" +
      (j.d + 1) +
      " · " +
      n +
      " 箱</span><span>" +
      jobStatus(j) +
      "</span><b>" +
      (j.posted ? "回放  ›" : "跟踪  ›") +
      "</b>";
  }
  filterJobs();
}
function filterJobs() {
  const query = $("filterJobs").value.trim().toUpperCase();
  let count = 0;
  for (const el of $("jobList").children) {
    el.hidden = !el.textContent.toUpperCase().includes(query);
    if (!el.hidden) count++;
  }
  $("jobCount").textContent = count
    ? "共 " + count + " 托 · 期初库存无入库轨迹"
    : "没有匹配的托盘";
}
$("filterJobs").oninput = filterJobs;
let listPause;
$("journey").onclick = () => {
  listPause = paused;
  paused = true;
  $("filterJobs").value = "";
  listJobs();
  $("picker").showModal();
  if (!reduced.matches)
    anime.animate([...$("jobList").children].slice(0, 10), {
      translateY: [9, 0],
      opacity: [0, 1],
      delay: anime.stagger(24),
      duration: 350,
      ease: "out(3)",
    });
};
function closeList() {
  $("picker").close();
  paused = listPause;
  prev = performance.now();
}
$("picker").oncancel = () => {
  paused = listPause;
  prev = performance.now();
};
$("exitPicker").onclick = closeList;
let tracked = null;
const marker = new THREE.Mesh(
  new THREE.RingGeometry(0.97, 1.08, 64),
  new THREE.MeshBasicMaterial({
    color: 0x147bff,
    side: THREE.DoubleSide,
    depthTest: false,
    transparent: true,
    opacity: 0.88,
  }),
);
marker.rotation.x = -Math.PI / 2;
marker.renderOrder = 99;
marker.visible = false;
scene.add(marker);
function clearTrace() {
  tracked = null;
  marker.visible = false;
  slicePlane.constant = 100;
  $("trace").hidden = true;
}
function choose(j) {
  if (j.posted) {
    startStory(j);
    return;
  }
  const initialStage = stageOf(j, now);
  view(
    initialStage >= 5 ? 4 : initialStage >= 4 ? 3 : initialStage >= 2 ? 2 : 1,
    initialStage < 2 ? j.d : null,
  );
  tracked = j;
  trackAt = 0;
  $("trace").hidden = false;
  $("traceReplay").hidden = true;
  updateTrace();
}
function updateTrace() {
  if (!tracked || story) return;
  const j = tracked,
    p = position(j, now);
  marker.position.set(p.x, p.y + 0.12, p.z);
  marker.visible = !j.posted || stock.has(j);
  const phase = stageOf(j, now);
  const current = phase >= 5 ? 4 : phase >= 4 ? 3 : phase >= 2 ? 2 : 1;
  if (mode !== current) {
    mode = current;
    focusDock = null;
    [...$("views").children].forEach((button, index) => {
      button.classList.toggle("active", index === mode);
      button.setAttribute("aria-pressed", index === mode);
    });
    slideSelection();
  }
  $("title").textContent = "PLT-" + j.id;
  $("legend").textContent =
    "D0" +
    (j.d + 1) +
    " · " +
    (j.posted && !stock.has(j) ? "已模拟出库" : jobStatus(j));
  const n = j.items.filter((c) => c.put <= now).length;
  $("traceInfo").textContent =
    "PLT-" +
    j.id +
    " · " +
    jobStatus(j) +
    " · " +
    n +
    "/12 箱" +
    (j.loc ? " · " + j.loc.code : " · 待分配");
  $("traceReplay").hidden = !j.posted;
  if (performance.now() > trackAt && (!paused || trackAt === 0)) {
    trackAt = performance.now() + 100;
    moveTo(
      {
        x: p.x,
        z: p.z,
        y: p.y + 1.2,
        angle: j.vp <= now ? 10 : 25,
        tilt: j.vp <= now ? 78 : j.rp <= now ? 68 : 44,
        size: 7,
        width: 7,
      },
      390,
    );
  }
}
$("traceReplay").onclick = () => startStory(tracked);
$("exitTrace").onclick = () => view(0);
const touch = new THREE.Vector2(),
  ray = new THREE.Raycaster();
surface.addEventListener("pointerup", (e) => {
  if (
    story ||
    !drag ||
    Math.hypot(e.clientX - drag[0], e.clientY - drag[1]) > 5
  )
    return;
  const box = surface.getBoundingClientRect();
  touch.set(
    (2 * (e.clientX - box.left)) / box.width - 1,
    1 - (2 * (e.clientY - box.top)) / box.height,
  );
  ray.setFromCamera(touch, cam);
  if (mode === 6) {
    const p = ray.ray.intersectPlane(
      new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.1),
      new THREE.Vector3(),
    );
    if (p) {
      const k = laneModels.findIndex(
        (m) =>
          Math.abs(m.x - p.x) < 1.9 &&
          (p.z - m.z) * m.dir > 0.2 &&
          (p.z - m.z) * m.dir < 13,
      );
      if (k >= 0) focusLane(k);
    }
    return;
  }
  let first = null;
  let best = Infinity,
    hit;
  const bounds = new THREE.Box3(),
    out = new THREE.Vector3();
  for (const j of lots) {
    if (j.born > now || (j.posted && !stock.has(j))) continue;
    const p = position(j, now);
    bounds.min.set(p.x - 0.71, p.y, p.z - 0.56);
    bounds.max.set(p.x + 0.71, p.y + 1.18, p.z + 0.56);
    if (ray.ray.intersectBox(bounds, out)) {
      const dist = out.distanceTo(ray.ray.origin);
      if (dist < best) {
        best = dist;
        hit = j;
      }
    }
  }
  for (const c of stock.cells)
    if (c.initial) {
      const p = c.loc;
      bounds.min.set(p.x - 0.71, p.y, p.z - 0.56);
      bounds.max.set(p.x + 0.71, p.y + 1.18, p.z + 0.56);
      if (
        ray.ray.intersectBox(bounds, out) &&
        out.distanceTo(ray.ray.origin) < best
      ) {
        hit = null;
        best = out.distanceTo(ray.ray.origin);
        $("inspect").textContent = describeCell(c) + " · 期初库存无入库轨迹";
        aisleIndex = c.loc.aisle;
        first = c;
      }
    }
  if (hit) choose(hit);
  else if (first) {
    $("warehouseStock").click();
    $("inspect").textContent = describeCell(first) + " · 期初库存无入库轨迹";
  }
});
function startStory(j) {
  if (!j?.posted) return;
  clearTrace();
  tourState(false);
  returnPaused = paused;
  paused = true;
  story = j;
  playing = true;
  storyTime = 0;
  document.body.classList.add("replay");
  $("live").textContent = "单托回放";
  $("filmId").textContent =
    "PLT-" + j.id + "   /   D0" + (j.d + 1) + "   →   " + j.loc.code;
  $("filmStatus").textContent = "回放期间全仓模拟暂停";
  $("filmPlay").textContent = "暂停";
  prev = performance.now();
  render();
}
function exitStory() {
  if (exporting || $("jobSeed")) return;
  story = null;
  playing = false;
  paused = returnPaused;
  document.body.classList.remove("replay");
  prev = performance.now();
  nextUI = 0;
  view(0);
  render();
}
$("exitFilm").onclick = exitStory;
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && story) exitStory();
});
function seekFilm(s, play = false) {
  storyTime = Math.min(18, Math.max(0, s));
  playing = play;
  $("filmPlay").textContent = playing
    ? "暂停"
    : storyTime >= 18
      ? "重播"
      : "播放";
  prev = performance.now();
  render();
}
$("filmPlay").onclick = () =>
  seekFilm(storyTime >= 18 ? 0 : storyTime, !playing);
$("scrub").oninput = (e) => seekFilm(+e.target.value);
chapters.forEach((c, i) => btn("chapters", c, () => seekFilm(beats[i])));
function storyFrame() {
  const { i, t } = sample(story, storyTime),
    p = position(story, t);
  const smooth = (x) => x * x * (3 - 2 * x),
    a = smooth(between(storyTime, 1.4, 3)),
    b = smooth(between(storyTime, 10, 13.4)),
    u = smooth(between(storyTime, 13, 16.7));
  const loc = story.loc;
  const fraction = between(t, story.vp + 0.4, story.vp + 2.8);
  const travel = Math.sin(Math.PI * fraction);
  const focus = {
    x: lerp(dockX(story.d), p.x, a),
    z: lerp(-10.7, p.z, a),
    y: lerp(1.3, p.y + 1.1, a),
    size: 3.9 + a * 2.1 + travel * 8 - 1.75 * u,
    width: 4 + a * 2 + travel * 7,
    angle: lerp(-26, 18, a) - b * 20 + u * 18,
    tilt: 34 + 12 * a + 30 * b - 10 * u,
  };
  const qty = story.items.filter((c) => c.put <= t).length;
  const text = [
    "收货口扫码",
    "随机分箱 · " + qty + " / 12 箱",
    "满托移至暂存区",
    "暂存等待提取",
    t < story.rs ? "RC-02 穿过 G1" : "等待巷道交接",
    "VNA-01 · 巷道 " + (loc.aisle + 1),
    "已上架 · " + loc.code,
  ][i];
  return { focus, text, t, i, qty };
}
function showStory() {
  const f = storyFrame();
  $("scrub").value = storyTime;
  $("filmTime").textContent = storyTime.toFixed(1) + " / 18 s";
  if ($("filmEvent").textContent !== f.text) {
    $("filmEvent").textContent = f.text;
    if (playing && !exporting && !reduced.matches)
      anime.animate($("filmEvent"), {
        translateY: [6, 0],
        opacity: [0.5, 1],
        duration: 220,
        ease: "out(3)",
      });
  }
  $("filmClock").textContent = stamp(f.t);
  [...$("chapters").children].forEach((b, k) =>
    b.classList.toggle("active", k === f.i),
  );
}
function visibility(t) {
  const target = story || tracked;
  slicePlane.constant = 100;
  if (target && t >= target.vp) slicePlane.constant = target.loc.y + 1.49;
  else if (target && t >= target.rp)
    slicePlane.constant = lerp(10, 2.5, between(t, target.rp, target.rp + 2.7));
  else if (follow) slicePlane.constant = 3.5;
  for (const [d, team] of docks.entries()) {
    const line = !story || (story.d === d && t < story.jp);
    team.sc.g.visible = line;
    team.pack.forEach(
      (w, k) =>
        (w.g.visible =
          line &&
          (!story || (k === Number(story.s >= 3) && t >= story.items[0].pick))),
    );
    team.hand.visible = team.puller.g.visible =
      !story || (story.d === d && t >= story.jp && t < story.js);
  }
  rc.visible = !story || (t >= story.rp && t < story.rs);
  lift.visible = !story || t >= story.vp;
}
