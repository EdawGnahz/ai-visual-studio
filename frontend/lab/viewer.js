const stations = [
  ["实验室全景", "收货到装车 · 独立运行", -3, 1, 0, 16, 23, 0.13, 0.82],
  ["收货", "厢车卸货 · 入口识别", -12, 1, -4, 4.5, 6, 0.29, 0.59],
  ["双臂码托", "四箱成托 · 交替拆垛", -6, 1, -4, 4.6, 5, 0.24, 0.72],
  ["自动开箱", "沿封口移动 · 展开箱盖", 0, 1.45, -4, 3, 3.6, 0.37, 0.64],
  [
    "视觉质检",
    "腕部相机 · 四角度采集 · 异常分流",
    6,
    1.55,
    -4,
    3.5,
    4.6,
    0.44,
    0.56,
  ],
  ["上架", "入库提升机 · 货位存放", 12.4, 1.7, -1, 6, 5, -1.12, 0.45],
  ["下架", "出库提升机 · 取货交接", 13.5, 1.6, 1, 6, 5, 1.15, 0.48],
  ["自动补货", "轨道移载 · 鞋服分流", 3, 1, 1.4, 7, 11, 0.07, 1.03],
  ["鞋盒拣选", "H-01 · 双手取盒与转身放货", 0, 1, 4.8, 3.6, 3.6, 0.98, 0.39],
  ["衣服拣选", "H-02 · 折叠衣物拣取", -6, 1, 4.8, 3.6, 3.6, 0.98, 0.39],
  ["出货装车", "出库扫描 · 伸缩输送", -12.9, 1, 7, 4.6, 6, 0.51, 0.48],
];
function product(n) {
  const g = group(),
    c = [blue, teal, "#ef6852", "#9a78cc"][n % 4];
  if (shoe(n)) {
    block(g, 0, 0.146, 0, 0.854, 0.292, 0.55, shell);
    block(g, 0, 0.309, 0, 0.894, 0.086, 0.584, c);
    block(g, 0, 0.139, 0.28, 0.37, 0.137, 0.012, navy);
    for (let j = 0; j < 8; j++)
      block(g, j * 0.031 - 0.117, 0.148, 0.289, 0.012, 0.082, 0.009, shell);
    tag(g, "N / RUN", 0, 0.354, 0, 0.59, 0.185, c);
  } else {
    block(g, 0, 0.072, 0, 0.56, 0.143, 0.51, c);
    block(g, 0, 0.166, 0, 0.56, 0.046, 0.53, c);
    for (let s of [-1, 1])
      block(g, s * 0.29, 0.139, -0.126, 0.16, 0.093, 0.2, c).rotation.y =
        -s * 0.32;
    drum(g, [0, 0.195, -0.184], 0.081, 0.014, navy);
    block(g, 0.139, 0.195, -0.069, 0.084, 0.012, 0.039, shell);
  }
  if (reject(n))
    block(
      g,
      0,
      shoe(n) ? 0.37 : 0.21,
      0.07,
      0.13,
      0.022,
      0.38,
      "#fa3428",
    ).rotation.y = 0.58;
  batch(g);
  return g;
}
function packageModel() {
  const g = group(),
    outer = group(g),
    flaps = [];
  block(outer, 0, 0.025, 0, 1.03, 0.05, 0.773, sand);
  for (const s of [-1, 1]) {
    block(outer, s * 0.505, 0.33, 0, 0.032, 0.65, 0.78, sand);
    block(outer, 0, 0.33, s * 0.38, 1.03, 0.65, 0.03, sand);
    const flap = group(outer, 0, 0.66, s * 0.38);
    block(flap, 0, 0, -s * 0.19, 1.03, 0.035, 0.38, "#dda975");
    block(flap, 0, 0.021, -s * 0.348, 1.03, 0.009, 0.058, "#ffe2aa");
    flaps.push(flap);
  }
  block(outer, 0.17, 0.32, 0.402, 0.39, 0.235, 0.012, shell);
  for (let j = 0; j < 9; j++)
    block(outer, 0.036 + j * 0.03, 0.33, 0.412, 0.013, 0.134, 0.01, navy);
  batch(outer);
  return { g, outer, flaps };
}
const prototypes = new Map();
const pool = Array.from({ length: 28 }, packageModel);
function goods(t) {
  let k = 0;
  for (let n = Math.max(0, Math.floor(t) - 26); n <= t; n++) {
    const pos = locationOf(n, t);
    if (!pos) continue;
    const m = pool[n % pool.length];
    m.g.visible = true;
    m.used = t;
    if (m.n !== n) {
      if (m.item) m.g.remove(m.item);
      const key = (n % 4) + 4 * Number(reject(n));
      if (!prototypes.has(key)) prototypes.set(key, product(n));
      m.item = prototypes.get(key).clone();
      m.g.add(m.item);
      m.n = n;
    }
    const b = t - release(n);
    m.g.position.set(...pos);
    m.outer.visible = b < 1.89 || b >= 15.94;
    m.flaps.forEach(
      (f, i) =>
        (f.rotation.x =
          (i ? -1 : 1) *
          2.13 *
          sCurve((b - 1.5) / 0.23) *
          (1 - sCurve((b - 15.94) / 0.22))),
    );
    m.item.position.y =
      b < 1.9
        ? 0.05 + 0.47 * sCurve((b - 1.6) / 0.24)
        : 0.52 * (1 - sCurve((b - 1.9) / 0.15));
    m.item.visible = b > 1.46;
    if (b > 1.84 && b < 1.89) m.outer.scale.y = 1 - sCurve((b - 1.84) / 0.05);
    else m.outer.scale.y = b >= 15.94 ? sCurve((b - 15.94) / 0.14) : 1;
  }
  for (const m of pool) if (m.used !== t) m.g.visible = false;
}
const optic = new THREE.PerspectiveCamera(37, 1.6, 0.05, 8),
  photos = [];
const angles = scanNames.map((s, i) => {
  const b = document.createElement("button");
  b.innerHTML = "<img alt='" + s + "'><span>" + s + "</span>";
  b.onclick = () => {
    const p = photos[i];
    if (!p) return;
    $("bigPhoto").src = $("saveShot").href = p.src;
    $("saveShot").download = labId(p.n) + "-" + s + ".png";
    $("photoName").textContent = labId(p.n) + " · " + s;
    $("photoResult").textContent =
      (shoe(p.n) ? "鞋盒" : "衣物") +
      (reject(p.n) ? " · 模拟异常" : " · 模拟合格");
    $("viewer").showModal();
  };
  $("gallery").append(b);
  return b.firstChild;
});
$("closePhoto").onclick = () => $("viewer").close();
const capture = document.createElement("canvas");
capture.width = 640;
capture.height = 400;
function take(n, i) {
  const u = scanAt[i],
    time = release(n) + 2 + u;
  goods(time);
  machinery(time);
  optic.position.set(...scanPoses[i]);
  optic.lookAt(...aim);
  optic.translateZ(-0.34);
  const canvas = renderer.domElement,
    scale = Math.min(canvas.width / 640, canvas.height / 400, 1),
    ratio = renderer.getPixelRatio();
  const w = 640 * scale,
    h = 400 * scale;
  renderer.setViewport(0, 0, w / ratio, h / ratio);
  renderer.render(scene, optic);
  capture
    .getContext("2d")
    .drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, 640, 400);
  renderer.setViewport(0, 0, canvas.width / ratio, canvas.height / ratio);
  return capture.toDataURL();
}
let lastPhoto = -1;
function inspection(t) {
  const n = flip(Math.floor(t - 0.77) - 7);
  if (n === lastPhoto) return;
  lastPhoto = n;
  scanNames.forEach((s, i) => {
    const src = take(n, i);
    photos[i] = { src, n };
    angles[i].src = src;
  });
  $("qcLabel").textContent = labId(n) + (shoe(n) ? " · 鞋盒" : " · 衣物");
  $("qcState").textContent = reject(n) ? "异常 · 转复核" : "四面齐全 · 合格";
  $("qcState").classList.toggle("reject", reject(n));
}
let time = 37.36,
  paused = false,
  rate = 1,
  selected = 0,
  touring = false,
  nextCut = 0,
  dirty = true;
let pose = stations[0].slice(2),
  dest = [...pose];
const nav = [],
  pins = [];
function stopTour() {
  touring = false;
  $("tour").textContent = "自动巡览";
}
function focusStation(i, auto = false) {
  if (!auto) stopTour();
  selected = i;
  dest = stations[i].slice(2);
  $("title").textContent = stations[i][0];
  $("desc").textContent = stations[i][1];
  $("eyebrow").textContent = i
    ? "CELL　" + String(i).padStart(2, "0")
    : "ROBOTICS　/　01";
  nav.forEach((b, k) => b.classList.toggle("active", i === k + 1));
  dirty = true;
}
stations.slice(1).forEach(([s], k) => {
  const i = k + 1;
  for (const [arr, parent] of [
    [nav, "nav"],
    [pins, "pins"],
  ]) {
    const b = document.createElement("button");
    b.innerHTML = "<b>" + String(i).padStart(2, "0") + "</b>" + s;
    b.onclick = () => focusStation(i);
    $(parent).append(b);
    arr.push(b);
  }
});
function render() {
  const w = stage.clientWidth,
    h = stage.clientHeight;
  if (!w || !h) return;
  if (
    renderer.domElement.clientWidth !== w ||
    renderer.domElement.width !== Math.floor(w * renderer.getPixelRatio()) ||
    renderer.domElement.height !== Math.floor(h * renderer.getPixelRatio())
  )
    renderer.setSize(w, h, false);
  inspection(time);
  goods(time);
  machinery(time);
  const [x, y, z, size, width, angle, tilt] = pose;
  const span = Math.max(size, (width * h) / w);
  camera.top = span;
  camera.bottom = -span;
  camera.right = (span * w) / h;
  camera.left = -camera.right;
  camera.position.set(
    x + 65 * Math.cos(tilt) * Math.sin(angle),
    y + 65 * Math.sin(tilt),
    z + 65 * Math.cos(tilt) * Math.cos(angle),
  );
  camera.lookAt(x, y, z);
  camera.updateProjectionMatrix();
  renderer.render(scene, camera);
  pins.forEach((b, k) => {
    const [, , x, y, z] = stations[k + 1],
      p = new THREE.Vector3(x, 2.8, z).project(camera);
    b.hidden = !!selected || Math.abs(p.x) > 0.97 || Math.abs(p.y) > 0.75;
    b.style.left = ((p.x + 1) * w) / 2 + "px";
    b.style.top = ((1 - p.y) * h) / 2 + "px";
  });
  const { received, loaded, held } = totals(time);
  $("metrics").innerHTML = [
    ["已收货", received],
    ["转复核", held],
    ["已装车", loaded],
  ]
    .map(
      ([s, n]) =>
        "<div><strong>" + n + "</strong><small>" + s + "</small></div>",
    )
    .join("");
  const seconds = Math.floor(time * beat);
  $("time").textContent = [Math.floor(seconds / 60), seconds % 60]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  $("scrub").value = (time % 1) * 1000;
  const m = Math.floor(time);
  $("events").textContent = [
    labId(m) + "　收货上线",
    labId(flip(m - 7)) + "　视觉质检",
    labId(flip(m - 18)) +
      "　" +
      (reject(flip(m - 18)) ? "复核隔离，拣选待机" : "具身机器人拣选"),
  ].join("\n");
}
function play(value) {
  paused = !value;
  $("play").textContent = paused ? "继续" : "暂停";
  $("state").textContent = paused ? "已暂停" : "● 运行中";
  dirty = true;
}
$("play").onclick = () => play(paused);
$("rate").onchange = (e) => (rate = Number(e.target.value));
$("scrub").oninput = (e) => {
  play(false);
  time = Math.floor(time) + Number(e.target.value) / 1000;
};
$("next").onclick = () => {
  time += 1;
  dirty = true;
};
$("home").onclick = () => focusStation(0);
$("reset").onclick = () => focusStation(selected);
$("focusQC").onclick = () => focusStation(4);
$("tour").onclick = () => {
  if (touring) return stopTour();
  touring = true;
  $("tour").textContent = "结束巡览";
  nextCut = 0;
};
function zoom(k) {
  stopTour();
  if (dest[3] * k > 1.55 && dest[3] * k < 45) {
    dest[3] *= k;
    dest[4] *= k;
  }
  dirty = true;
}
$("minus").onclick = () => zoom(1.18);
$("plus").onclick = () => zoom(0.84);
stage.onwheel = (e) => {
  e.preventDefault();
  zoom(e.deltaY > 0 ? 1.1 : 0.91);
};
let drag = null;
stage.onpointerdown = (e) => {
  stage.setPointerCapture(e.pointerId);
  drag = [e.clientX, e.clientY, ...dest.slice(5)];
  stopTour();
};
stage.onpointermove = (e) => {
  if (drag) {
    dest[5] = drag[2] - (e.clientX - drag[0]) * 0.008;
    dest[6] = Math.max(
      0.11,
      Math.min(1.54, drag[3] + (e.clientY - drag[1]) * 0.007),
    );
    dirty = true;
  }
};
stage.onlostpointercapture = () => (drag = null);
new ResizeObserver(() => (dirty = true)).observe(stage);
let last = performance.now();
function frame(ts) {
  const dt = Math.min(0.25, Math.max(0, (ts - last) / 1000));
  last = ts;
  if (touring && ts >= nextCut) {
    focusStation((selected % 10) + 1, true);
    nextCut = ts + 8500;
  }
  if (!paused) {
    time += (dt * rate) / beat;
    dirty = true;
  }
  if (dirty) {
    pose = mix(pose, dest, 1 - Math.exp(-dt * 7));
    dirty = pose.some((n, i) => Math.abs(n - dest[i]) > 0.0001);
    render();
  }
  requestAnimationFrame(frame);
}
focusStation(0);
render();
requestAnimationFrame(frame);
