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
function take(n, i, root) {
  const u = scanAt[i],
    time = release(n) + 2 + u;
  goods(time);
  machinery(time);
  optic.position.copy(scene.localToWorld(new THREE.Vector3(...scanPoses[i])));
  optic.lookAt(scene.localToWorld(new THREE.Vector3(...aim)));
  optic.translateZ(-0.34);
  const canvas = renderer.domElement,
    scale = Math.min(canvas.width / 640, canvas.height / 400, 1),
    ratio = renderer.getPixelRatio();
  const w = 640 * scale,
    h = 400 * scale;
  renderer.setViewport(0, 0, w / ratio, h / ratio);
  renderer.render(root, optic);
  capture
    .getContext("2d")
    .drawImage(canvas, 0, canvas.height - h, w, h, 0, 0, 640, 400);
  renderer.setViewport(0, 0, canvas.width / ratio, canvas.height / ratio);
  return capture.toDataURL();
}
let lastPhoto = -1;
function inspection(t, root = scene) {
  const n = flip(Math.floor(t - 0.77) - 7);
  if (n === lastPhoto) return;
  lastPhoto = n;
  scanNames.forEach((s, i) => {
    const src = take(n, i, root);
    photos[i] = { src, n };
    angles[i].src = src;
  });
  renderer.shadowMap.needsUpdate = true;
  $("qcLabel").textContent = labId(n) + (shoe(n) ? " · 鞋盒" : " · 衣物");
  $("qcState").textContent = reject(n) ? "异常 · 转复核" : "四面齐全 · 合格";
  $("qcState").classList.toggle("reject", reject(n));
}
