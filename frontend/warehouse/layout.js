const originalPage = document.documentElement.outerHTML + "\n";
const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene();
scene.background = null;
const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true,
});
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
$("mount").append(renderer.domElement);
const cam = new THREE.OrthographicCamera(-18, 18, 10, -10, 0.1, 390);
scene.add(new THREE.HemisphereLight(0xf8fbff, 0xc1d1d8, 2.0));
const sun = new THREE.DirectionalLight(0xfff7ee, 2.4);
sun.position.set(-18, 30, 10);
sun.castShadow = true;
Object.assign(sun.shadow.camera, {
  left: -23,
  right: 23,
  top: 18,
  bottom: -18,
  near: 0.1,
  far: 78,
});
sun.position.set(-5, 42, 35);
sun.target.position.x = 14;
sun.target.position.z = 10;
scene.add(sun.target);
Object.assign(sun.shadow.camera, {
  left: -72,
  right: 72,
  top: 62,
  bottom: -62,
  far: 150,
});
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.normalBias = 0.027;
scene.add(sun);
const nearLabels = [];
let nearRow = false;
const geo = new THREE.BoxGeometry(1, 1, 1),
  mats = new Map(),
  staticBoxes = new Map();
function material(color) {
  if (!mats.has(color))
    mats.set(color, new THREE.MeshStandardMaterial({ color, roughness: 0.8 }));
  return mats.get(color);
}
function box(x, y, z, w, h, d, c, g = null) {
  if (!g) {
    if (nearRow) c += "@near";
    if (!staticBoxes.has(c)) staticBoxes.set(c, []);
    staticBoxes.get(c).push([x, y, z, w, h, d]);
    return;
  }
  const m = new THREE.Mesh(geo, material(c));
  m.position.set(x, y, z);
  m.scale.set(w, h, d);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
function tag(
  txt,
  x,
  y,
  z,
  w,
  h,
  fg = "#eff3d4",
  bg = "#25454c",
  horizontal = false,
) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 128;
  const q = c.getContext("2d");
  q.fillStyle = bg;
  q.fillRect(0, 0, 512, 128);
  q.font = "bold 84px Consolas, monospace";
  q.fillStyle = fg;
  q.textAlign = "center";
  q.fillText(txt, 256, 95, 494);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide }),
  );
  m.position.set(x, y, z);
  if (horizontal) m.rotation.x = -Math.PI / 2;
  scene.add(m);
  if (nearRow) nearLabels.push(m);
}
const steel = "#315078",
  beam = "#da8543",
  wood = "#b68b58",
  tape = "#f1d4a3",
  white = "#e3e6d9",
  lime = "#b4d95c";
function carton(x, y, z, w, h, d, col, g) {
  box(x, y + h / 2, z, w, h, d, col, g);
  box(x, y + h + 0.009, z, w * 0.14, 0.018, d + 0.008, tape, g);
  box(x, y + h * 0.55, z + d / 2 + 0.008, w * 0.14, h * 0.9, 0.018, tape, g);
  box(
    x + w * 0.27,
    y + h * 0.59,
    z + d / 2 + 0.022,
    w * 0.19,
    h * 0.23,
    0.025,
    "#ebe8cc",
    g,
  );
}
function pallet(x, y, z, g) {
  for (let a of [-0.49, 0, 0.49])
    box(x + a, y + 0.08, z, 0.17, 0.16, 1.05, wood, g);
  for (let a of [-0.4, -0.13, 0.13, 0.4])
    box(x, y + 0.2, z + a, 1.36, 0.09, 0.21, "#be966c", g);
}
function wheel(x, y, z, r, group, lateral = false) {
  const m = new THREE.Mesh(
    new THREE.CylinderGeometry(r, r, 0.19, 16),
    material("#273438"),
  );
  if (lateral) m.rotation.z = Math.PI / 2;
  else m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  group.add(m);
  let hub = m.clone();
  hub.material = material("#849195");
  hub.scale.set(0.48, 1.1, 0.48);
  group.add(hub);
}
function group(parent = scene) {
  let g = new THREE.Group();
  parent.add(g);
  return g;
}
function rod(parent, a, b, r, color) {
  const v = new THREE.Vector3(...a),
    w = new THREE.Vector3(...b),
    m = new THREE.Mesh(
      new THREE.CylinderGeometry(r, r, v.distanceTo(w), 8),
      material(color),
    );
  m.position.copy(v).lerp(w, 0.5);
  m.quaternion.setFromUnitVectors(
    new THREE.Vector3(0, 1, 0),
    w.sub(v).normalize(),
  );
  parent.add(m);
  return m;
}
const ovalGeo = new THREE.SphereGeometry(1, 12, 9);
function oval(g, x, y, z, w, h, d, c) {
  const mesh = new THREE.Mesh(ovalGeo, material(c));
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = true;
  g.add(mesh);
  return mesh;
}
function worker() {
  let g = group(),
    arms = [],
    legs = [],
    knees = [];
  for (let side of [-1, 1]) {
    const leg = group(g);
    leg.position.set(side * 0.126, 0.775, 0);
    rod(leg, [0, 0, 0], [0, -0.34, 0.025], 0.108, "#334868");
    const knee = group(leg);
    knee.position.set(0, -0.34, 0.025);
    rod(knee, [0, 0, 0], [0, -0.34, -0.025], 0.091, "#2c405d");
    oval(knee, 0, -0.32, 0.03, 0.11, 0.095, 0.18, "#202f44");
    box(0, -0.16, -0.015, 0.168, 0.04, 0.174, "#bbc9c9", knee);
    legs.push(leg);
    knees.push(knee);
  }
  oval(g, 0, 1.1, 0, 0.27, 0.365, 0.18, "#ff9619");
  oval(g, 0, 1.55, 0, 0.149, 0.181, 0.146, "#c98d68");
  oval(g, 0, 1.67, -0.02, 0.165, 0.128, 0.163, "#ffb71c");
  oval(g, 0, 1.654, 0.027, 0.192, 0.025, 0.211, "#ffda63");
  oval(g, 0, 1.56, 0.102, 0.145, 0.044, 0.054, "#283a51");
  oval(g, 0, 1.075, 0, 0.274, 0.047, 0.184, "#feffb9");
  for (const sign of [-1, 1]) {
    rod(
      g,
      [sign * 0.125, 1.375, 0.12],
      [sign * 0.125, 1.09, 0.167],
      0.024,
      "#ffffb4",
    );
    rod(
      g,
      [sign * 0.125, 1.375, -0.12],
      [sign * 0.125, 1.09, -0.167],
      0.024,
      "#ffffb4",
    );
  }
  for (let a of [-1, 1]) {
    let arm = group(g);
    arm.position.set(a * 0.275, 1.29, 0);
    rod(arm, [0, 0, 0], [a * 0.045, -0.24, 0.14], 0.079, "#475d67");
    rod(arm, [a * 0.045, -0.24, 0.14], [0, -0.28, 0.42], 0.064, "#bc8967");
    oval(arm, 0, -0.27, 0.42, 0.067, 0.072, 0.082, "#23354c");
    arms.push(arm);
  }
  return { g, arms, legs, knees };
}
const jack = group();
for (let z of [-0.31, 0.31]) box(0, 0.2, z, 1.32, 0.08, 0.15, "#c99839", jack);
box(0.78, 0.31, 0, 0.29, 0.31, 0.83, beam, jack);
rod(jack, [0.79, 0.38, 0], [1.55, 1.1, 0], 0.048, steel);
box(1.56, 1.1, 0, 0.13, 0.1, 0.39, steel, jack);
for (let z of [-0.32, 0.32]) wheel(0.79, 0.16, z, 0.13, jack);
const rc = group();
box(-0.36, 0.58, 0, 1.52, 0.88, 1.12, "#478d85", rc);
box(-0.77, 0.76, 0, 0.62, 0.72, 1.18, "#397a75", rc);
box(-0.2, 1.1, 0, 0.44, 0.4, 0.55, steel, rc);
for (let x of [-0.77, 0.39])
  for (let z of [-0.51, 0.51]) box(x, 1.52, z, 0.07, 1.12, 0.07, steel, rc);
box(-0.17, 2.1, 0, 1.34, 0.14, 1.24, "#75a59a", rc);
for (let z of [-0.43, 0.43]) {
  box(0.59, 1.3, z, 0.13, 2.4, 0.13, steel, rc);
  box(1.19, 0.25, z, 1.14, 0.09, 0.14, steel, rc);
}
for (let x of [-0.67, 0.4])
  for (let z of [-0.59, 0.59]) wheel(x, 0.32, z, 0.3, rc);

// Cab fittings, turn indicators and high-visibility panels.
for (const side of [-1, 1]) {
  box(-0.67, 0.83, 0.6 * side, 0.68, 0.08, 0.03, "#ffcb52", rc);
  box(0.33, 1.96, side * 0.41, 0.16, 0.11, 0.17, "#fff8ba", rc);
  box(-1.09, 0.67, side * 0.41, 0.04, 0.13, 0.21, "#e24634", rc);
  for (let k = 0; k < 4; k++)
    box(
      -0.84 + 0.115 * k,
      0.61,
      0.602 * side,
      0.055,
      0.18,
      0.018,
      "#1d4954",
      rc,
    );
  rod(
    rc,
    [0.59, 0.5, side * 0.26],
    [0.59, 2.32, side * 0.26],
    0.033,
    "#93acb8",
  );
}
oval(rc, -0.61, 2.25, 0, 0.106, 0.145, 0.106, "#ff9c00");
box(0.61, 0.46, 0, 0.14, 0.3, 1.12, "#385878", rc);
function operator(parent, x, y) {
  const op = group(parent);
  op.position.set(x, y, 0);
  oval(op, 0, 0.29, 0, 0.165, 0.29, 0.21, "#ff8e27");
  oval(op, 0, 0.58, 0, 0.14, 0.16, 0.14, "#ba805b");
  oval(op, 0.02, 0.69, 0, 0.18, 0.107, 0.17, "#ffce43");
  for (const side of [-1, 1])
    rod(
      op,
      [0, 0.42, side * 0.19],
      [0.29, 0.27, side * 0.15],
      0.067,
      "#344c65",
    );
}
operator(rc, -0.29, 1.13);
const lift = new THREE.Group(),
  load = new THREE.Group(),
  cab = new THREE.Group(),
  turret = new THREE.Group(),
  reach = new THREE.Group(),
  mast = new THREE.Group();
scene.add(lift, load);
lift.add(cab, mast);
cab.add(turret);
turret.add(reach);
box(0, 0.46, 0, 2.65, 0.56, 1.12, "#db8649", lift);
box(-0.93, 0.94, 0, 0.64, 0.53, 1.12, "#455963", lift);
for (let z of [-0.45, 0.45]) {
  box(-0.86, 2.65, z, 0.15, 4.65, 0.14, steel, lift);
  box(-0.74, 2.46, z, 0.1, 4.45, 0.1, "#849a9d", mast);
}
box(-0.84, 4.94, 0, 0.15, 0.14, 1.05, steel, lift);
box(-0.12, 0.08, 0, 1.25, 0.16, 1.03, "#db8649", cab);
box(-0.46, 0.51, 0, 0.33, 0.55, 0.59, "#374b54", cab);
for (let z of [-0.48, 0.48]) {
  box(-0.68, 0.93, z, 0.065, 1.65, 0.065, steel, cab);
  box(0.4, 0.89, z, 0.065, 1.55, 0.065, steel, cab);
  box(-0.08, 0.78, z, 1.07, 0.065, 0.065, "#e1be67", cab);
}
box(-0.14, 1.75, 0, 1.35, 0.12, 1.14, steel, cab);
box(0.67, 0.15, 0, 0.55, 0.28, 0.83, "#c67339", cab);
turret.position.set(0.97, 0, 0);
box(0, 0.36, 0, 0.16, 0.71, 0.92, steel, reach);
for (let z of [-0.32, 0.32])
  box(0.49, 0.02, z, 1.0, 0.075, 0.125, "#536571", reach);
for (let x of [-0.98, 0.94])
  for (let z of [-0.54, 0.54]) wheel(x, 0.28, z, 0.25, lift);
operator(cab, -0.1, 0.58);
for (const side of [-1, 1]) {
  box(-0.62, 1.86, side * 0.43, 0.16, 0.15, 0.12, "#ffc43e", cab);
  box(-0.57, 0.71, side * 0.584, 1.43, 0.092, 0.032, "#fff19e", lift);
}
const pitch = 1.6,
  lineEnd = -3,
  stageFront = lineEnd + 5 * pitch,
  stageBack = stageFront + 2,
  wallZ = stageBack + 5 * pitch,
  gateX = 0,
  handoff = wallZ + 3.0;
const dockX = (d) => (d - 1) * 8.6,
  rows = [-8.9, -7.25, -5.6],
  slotX = (d, s) => dockX(d) + (s < 3 ? -1 : 1) * 2.17,
  slotZ = (s) => rows[s % 3];
const point = (x, z, y = 0.13) => ({ x, z, y }),
  lerp = (a, b, u) => a + (b - a) * u,
  clamp = (u) => Math.max(0, Math.min(1, u)),
  between = (t, a, b) => clamp((t - a) / (b - a));
function path(nodes, u) {
  u = clamp(u) * (nodes.length - 1);
  const n = Math.min(nodes.length - 2, Math.floor(u)),
    a = nodes[n],
    b = nodes[n + 1],
    f = u - n;
  return {
    x: lerp(a.x, b.x, f),
    z: lerp(a.z, b.z, f),
    y: lerp(a.y, b.y, f),
    rot: -Math.atan2(b.z - a.z, b.x - a.x),
  };
}
function rect(x, z, w, d, c) {
  for (let sign of [-1, 1]) {
    box(x + (sign * w) / 2, 0.143, z, 0.045, 0.015, d, c);
    box(x, 0.143, z + (sign * d) / 2, w, 0.015, 0.045, c);
  }
}
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(200, 200),
  new THREE.ShadowMaterial({ opacity: 0.16 }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.set(0, -0.57, 15);
ground.receiveShadow = true;
scene.add(ground);
box(0, -0.25, 15, 31, 0.6, 60, "#647997");
box(0, 0.07, 15, 30.85, 0.09, 59.85, "#c1cfde");
for (let x = -15; x <= 15; x += 2)
  box(x, 0.124, 15, 0.025, 0.012, 59.7, "#a3b6ca");
for (let z = -14; z <= 44; z += 2)
  box(0, 0.124, z, 30.7, 0.012, 0.025, "#a3b6ca");
const docks = [],
  rackSlots = [];
for (let d = 0; d < 3; d++) {
  let x = dockX(d);
  for (const side of [-1, 1]) {
    box(x + side * 2.99, 2, -12.2, 2.54, 4, 0.22, "#7996ba");
    for (let n = 0; n < 7; n++)
      box(x + side * (1.95 + n * 0.35), 2, -12.07, 0.04, 3.9, 0.05, "#8cabc9");
    box(x + side * 1.73, 1.53, -12.23, 0.15, 3.06, 0.4, "#273949");
    box(x + side * 2.02, 1.96, -11.96, 0.05, 3.84, 0.04, "#dbe4ef");
    for (let n = 0; n < 13; n++)
      box(
        x + side * 3.46,
        0.14,
        -9.45 + n * 0.78,
        0.055,
        0.012,
        0.46,
        "#fdf1bd",
      );
    for (let n = 0; n < 3; n++)
      box(
        x + side * 1.32,
        0.14,
        -9.65 + n * 1.65,
        0.12,
        0.015,
        0.77,
        "#fff4be",
      );
  }
  box(x, 3.56, -12.2, 3.44, 0.88, 0.21, "#45617e");
  box(x, 3.11, -11.99, 3.42, 0.072, 0.08, "#ffdf8e");
  box(x, 0.84, -12.37, 1.08, 0.13, 1.08, steel);
  for (let k = 0; k < 3; k++)
    box(x, 2.95 - k * 0.21, -11.82, 3.4, 0.19, 0.08, "#c1c9ba");
  for (const side of [-1, 1]) {
    box(x + side * 1.85, 1.7, -11.86, 0.16, 3.1, 0.2, steel);
    for (let k = 0; k < 5; k++)
      box(
        x + side * 1.85,
        0.27 + 0.28 * k,
        -11.74,
        0.17,
        0.135,
        0.06,
        "#ffba2b",
      );
    box(x + side * 2.23, 2.58, -12, 0.18, 0.43, 0.27, "#20374c");
    box(x + side * 2.23, 2.7, -11.85, 0.13, 0.135, 0.04, "#61edb2");
  }
  tag("D0" + (d + 1), x, 3.6, -12.02, 1.6, 0.42);
  for (let side of [-1, 1]) {
    box(x + side * 0.53, 0.79, -7.45, 0.09, 0.16, 8.9, steel);
    for (let z of [-11.6, -8, -4.9, -3.2])
      box(x + side * 0.53, 0.45, z, 0.1, 0.68, 0.1, steel);
  }
  let rollerGeo = new THREE.CylinderGeometry(0.082, 0.082, 1.03, 10);
  const rollers = new THREE.InstancedMesh(rollerGeo, material("#aebdbb"), 46),
    dummy = new THREE.Object3D();
  for (let n = 0; n < 46; n++) {
    dummy.position.set(x, 0.82, -11.88 + n * 0.195);
    dummy.rotation.z = Math.PI / 2;
    dummy.updateMatrix();
    rollers.setMatrixAt(n, dummy.matrix);
  }
  scene.add(rollers);
  for (let n = 0; n < 6; n++) {
    let px = slotX(d, n),
      pz = slotZ(n);
    rect(px, pz, 1.55, 1.45, "#e0bb73");
    pallet(px, 0.13, pz);
  }
  rect(x, stageFront + 1, 6.9, 2, "#f0cb74");
  tag(
    "ST-0" + (d + 1),
    x,
    0.157,
    stageBack + 0.65,
    2.3,
    0.55,
    "#f7edca",
    "#70827a",
    true,
  );
  const sc = worker();
  sc.g.position.set(x - 0.83, 0.12, -10.85);
  sc.g.rotation.y = Math.PI / 2;
  box(0, -0.25, 0.49, 0.12, 0.13, 0.24, steel, sc.arms[1]);
  const laser = rod(sc.arms[1], [0, -0.25, 0.6], [0, -0.48, 1.0], 0.012, lime);
  const hand = d === 0 ? jack : jack.clone();
  if (d) scene.add(hand);
  docks.push({ sc, laser, pack: [worker(), worker()], hand, puller: worker() });
}
for (let n = 0; n <= 5; n++) {
  box(13, 0.14, lineEnd + n * pitch, 0.45, 0.015, 0.04, "#f2c967");
  box(13, 0.14, stageBack + n * pitch, 0.45, 0.015, 0.04, "#f2c967");
}
for (let side of [-1, 1]) {
  box(side * 8.6, 1.32, wallZ, 13.3, 2.43, 0.35, "#829b99");
  box(side * 8.6, 2.55, wallZ, 13.3, 0.12, 0.45, steel);
  for (let x of [2.05, 7, 12])
    box(side * x, 1.38, wallZ, 0.18, 2.5, 0.46, steel);
}
for (let x of [-1.96, 1.96]) {
  box(x, 1.95, wallZ, 0.21, 3.66, 0.46, beam);
  box(x, 0.52, wallZ - 0.45, 0.22, 0.8, 0.22, "#ecbe59");
}
box(0, 3.82, wallZ, 4.13, 0.25, 0.46, steel);
tag("G1  /  VNA", 0, 3.82, wallZ + 0.25, 2.6, 0.34);
const aisleCenters = [24, 32, 40],
  crossX = -32.4;
box(-26.5, -0.25, 30, 22, 0.6, 30, "#647997");
box(-26.5, 0.07, 30, 21.95, 0.09, 29.9, "#c1cfde");
for (let x = -36; x < -15; x += 2)
  box(x, 0.124, 30, 0.025, 0.012, 29.8, "#a3b6ca");
for (let z = 16; z < 45; z += 2)
  box(-26.5, 0.124, z, 21.8, 0.012, 0.025, "#a3b6ca");
box(-26.5, 1.32, 15.15, 22, 2.43, 0.31, "#829b99");
box(-26.5, 2.55, 15.15, 22, 0.12, 0.38, steel);
tag("VNA WEST", -35.5, 0.16, 18, 3.5, 0.85, white, steel, true);
rect(0, handoff, 1.7, 1.5, "#dcb75c");
for (let z = stageBack + 0.2; z < handoff; z += 1.05)
  box(0, 0.142, z, 0.08, 0.014, 0.6, "#4f8c78");
for (let x = crossX; x < 0; x += 1.05)
  box(x, 0.142, handoff, 0.6, 0.014, 0.08, "#4f8c78");
for (let z = handoff; z <= 40; z += 1.05)
  box(crossX, 0.142, z, 0.08, 0.014, 0.6, "#4f8c78");
for (let [aisle, az] of aisleCenters.entries()) {
  for (let x = crossX; x <= 11; x += 1.05)
    box(x, 0.142, az, 0.6, 0.014, 0.08, "#4f8c78");
  tag(
    "VNA 0" + (aisle + 1),
    11.65,
    0.151,
    az,
    2.1,
    0.65,
    "#f7edca",
    "#70827a",
    true,
  );
  for (let sign of [-1, 1]) {
    for (let zsign of [-1, 1]) {
      const x = sign === 1 ? 10.05 : -30.15,
        z = az + zsign * 2.1;
      box(x, 0.39, z, 0.2, 0.55, 1.96, "#f4ac30");
      for (let l = 0; l < 5; l++) {
        const beamLength = 2.27;
        const diagonal = box(
          x,
          1.23 + l * 1.7,
          z,
          0.09,
          0.085,
          beamLength,
          "#526d94",
          group(),
        );
        diagonal.rotation.x = (l % 2 ? 1 : -1) * 0.78;
      }
    }
  }
  for (let side of [-1, 1])
    for (let b = 0; b < 12; b++) {
      const x = (b < 6 ? b - 2.5 : 2.5 - b) * 3.35,
        z = az + side * 2.1;
      for (let dx of [-1.58, 1.58])
        for (let dz of [-0.79, 0.79])
          box(x + dx, 4.47, z + dz, 0.13, 8.7, 0.13, steel);
      for (let l = 0; l < 5; l++) {
        let y = 0.29 + l * 1.82;
        box(x, y, z, 3.22, 0.13, 1.68, "#859089");
        for (let dz of [-0.84, 0.84])
          box(x, y + 0.02, z + dz, 3.23, 0.19, 0.1, beam);
        for (let k of [-0.76, 0.76]) {
          const loc = { x: x + k, z, y: y + 0.08, l, b, side, aisle, az };
          loc.code = [
            aisle + 1,
            side < 0 ? "A" : "B",
            b + 1,
            k < 0 ? "L" : "R",
            l + 1,
          ].join("-");
          rackSlots.push(loc);
        }
      }
    }
}
// Spread successive inbound pallets among all three aisles.
rackSlots.sort(
  (a, b) => a.b - b.b || a.l - b.l || a.side - b.side || a.aisle - b.aisle,
);
const slicePlane = new THREE.Plane(new THREE.Vector3(0, -1, 0), 100);
renderer.localClippingEnabled = true;
for (const [c, boxes] of staticBoxes)
  for (const rack of [true, false]) {
    const list = boxes.filter((b) => (b[2] > 20 && b[1] > 0.2) === rack);
    if (!list.length) continue;
    const finish = rack ? material(c).clone() : material(c);
    if (rack) {
      finish.clippingPlanes = [slicePlane];
      finish.clipShadows = true;
    }
    const m = new THREE.InstancedMesh(geo, finish, list.length),
      o = new THREE.Object3D();
    list.forEach(([x, y, z, w, h, d], i) => {
      o.position.set(x, y, z);
      o.scale.set(w, h, d);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    });
    m.castShadow = m.receiveShadow = true;
    scene.add(m);
  }

// Bake rigid parts together per joint. Arm and leg pivots stay independent.
const uniformFinish = new THREE.MeshStandardMaterial({
  vertexColors: true,
  roughness: 0.72,
});
function bakeParts(node) {
  for (const g of node.children.filter((c) => c.isGroup)) bakeParts(g);
  const parts = node.children.filter(
    (c) => c.isMesh && !c.isInstancedMesh && !docks.some((d) => c === d.laser),
  );
  if (parts.length < 2) return;
  const positions = [],
    normals = [],
    colors = [];
  for (const m of parts) {
    m.updateMatrix();
    const geom = m.geometry.index
      ? m.geometry.toNonIndexed()
      : m.geometry.clone();
    geom.applyMatrix4(m.matrix);
    positions.push(...geom.attributes.position.array);
    normals.push(...geom.attributes.normal.array);
    const { r, g, b } = m.material.color;
    for (let i = 0; i < geom.attributes.position.count; i++)
      colors.push(r, g, b);
    node.remove(m);
    geom.dispose();
  }
  const geometry = new THREE.BufferGeometry();
  for (const [key, a] of Object.entries({
    position: positions,
    normal: normals,
    color: colors,
  }))
    geometry.setAttribute(key, new THREE.Float32BufferAttribute(a, 3));
  const solid = new THREE.Mesh(geometry, uniformFinish);
  solid.castShadow = solid.receiveShadow = true;
  node.add(solid);
}
scene.children.filter((c) => c.isGroup).forEach(bakeParts);
