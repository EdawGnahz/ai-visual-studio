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
