const $ = (id) => document.getElementById(id);
const scene = new THREE.Scene(),
  stage = $("stage");
const renderer = new THREE.WebGLRenderer({
  alpha: true,
  antialias: true,
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(2, devicePixelRatio));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
stage.append(renderer.domElement);
const camera = new THREE.OrthographicCamera(-20, 20, 14, -14, 0.1, 180);
const ray = new THREE.DirectionalLight(0xfff8ec, 2.2);
ray.position.set(-15, 32, 14);
ray.castShadow = true;
Object.assign(ray.shadow.camera, {
  left: -26,
  right: 26,
  top: 23,
  bottom: -23,
  near: 1,
  far: 90,
});
ray.shadow.mapSize.set(2048, 2048);
ray.shadow.normalBias = 0.019;
ray.shadow.bias = -0.00018;
scene.add(ray, new THREE.HemisphereLight(0xf4faff, 0xc6d4e2, 1.86));
const navy = "#183449",
  shell = "#f1f7fb",
  metal = "#678097",
  edge = "#9aafbe",
  teal = "#009e97",
  amber = "#f18b25",
  aqua = "#28e0c4",
  slate = "#304b5f",
  blue = "#2b64d6",
  rubber = "#203449",
  sand = "#c69260";
const cube = new THREE.BoxGeometry(),
  round = new THREE.SphereGeometry(1, 20, 14),
  tube = new THREE.CylinderGeometry(1, 1, 1, 24);
const paints = new Map();
function mat(c) {
  if (!paints.has(c))
    paints.set(
      c,
      new THREE.MeshStandardMaterial({
        color: c,
        roughness: 0.52,
        metalness: [metal, edge].includes(c) ? 0.32 : 0.08,
        emissive: c === aqua ? 0x137269 : 0,
      }),
    );
  return paints.get(c);
}
function group(parent = scene, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}
const env = group();
function mesh(g, geometry, p, scale, c) {
  const m = new THREE.Mesh(geometry, mat(c));
  m.position.set(...p);
  m.scale.set(...scale);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
}
function block(g, x, y, z, w, h, d, c) {
  return mesh(g, cube, [x, y, z], [w, h, d], c);
}
function ball(g, p, r, c) {
  return mesh(g, round, p, typeof r === "number" ? [r, r, r] : r, c);
}
function drum(g, p, r, h, c) {
  return mesh(g, tube, p, [r, h, r], c);
}
const up = new THREE.Vector3(0, 1, 0);
function span(m, p, q, r, d = r) {
  const v = new THREE.Vector3(...q).sub(new THREE.Vector3(...p));
  m.position.set(...mix(p, q, 0.5));
  m.scale.set(r, v.length(), d);
  m.quaternion.setFromUnitVectors(up, v.normalize());
  return m;
}
function beam(g, p, q, r, c) {
  return span(drum(g, p, r, 1, c), p, q, r);
}
function tag(g, text, x, y, z, w, h, bg = navy, flat = true, fg = "#fff") {
  const el = document.createElement("canvas");
  el.width = 768;
  el.height = 192;
  const ct = el.getContext("2d");
  ct.fillStyle = bg;
  ct.fillRect(0, 0, 768, 192);
  ct.fillStyle = fg;
  ct.textAlign = "center";
  ct.textBaseline = "middle";
  ct.font = "bold 107px Arial, Microsoft YaHei";
  ct.fillText(text, 384, 103, 705);
  const map = new THREE.CanvasTexture(el);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide }),
  );
  m.position.set(x, y, z);
  if (flat) m.rotation.x = -Math.PI / 2;
  g.add(m);
  return m;
}
function batch(g) {
  const batches = new Map();
  for (const m of g.children) {
    if (!m.isMesh || m.material.map || m.isInstancedMesh) continue;
    const key = m.geometry.uuid + m.material.uuid;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(m);
  }
  for (const parts of batches.values()) {
    if (parts.length < 2) continue;
    const m = new THREE.InstancedMesh(
      parts[0].geometry,
      parts[0].material,
      parts.length,
    );
    parts.forEach((p, i) => {
      p.updateMatrix();
      m.setMatrixAt(i, p.matrix);
      g.remove(p);
    });
    m.castShadow = m.receiveShadow = true;
    g.add(m);
  }
}
const bed = (...a) => block(env, ...a);
bed(-3, -0.48, 0, 40, 0.88, 21, navy);
bed(-3, -0.068, 0, 39.96, 0.13, 20.94, "#c5d3de");
for (let x = -22; x < 17; x += 1)
  bed(x, 0.002, 0, 0.012, 0.006, 20.8, "#afc1d0");
for (let z = -10; z <= 10; z++)
  bed(-3, 0.003, z, 39.85, 0.006, 0.012, "#afc1d0");
for (let x of [-12, -6, 0, 6, 12])
  for (let z of [-4.7, 5.2]) {
    const top = z < 0;
    bed(x, 0.012, z, 5.75, 0.016, top ? 8.2 : 8.6, "#dce6ed");
    for (let s of [-1, 1])
      bed(x + s * 2.73, 0.028, z, 0.04, 0.01, 7.7, "#f6fcff");
    for (let s of [-1, 1])
      for (let k of [-1, 1]) {
        bed(x + s * 2.49, 0.038, z + k * 3.8, 0.48, 0.012, 0.054, teal);
        bed(x + s * 2.71, 0.038, z + k * 3.58, 0.054, 0.012, 0.48, teal);
      }
  }
for (let x = -15; x < 11; x += 1.2)
  bed(x, 0.031, -0.14, 0.62, 0.014, 0.057, "#f9fdff");
for (let z of [-10.32, 10.32]) bed(-3, 0.017, z, 39.5, 0.07, 0.13, shell);
for (let x = -20; x < 17; x += 4) bed(x, -0.47, 10.51, 2.45, 0.09, 0.036, aqua);
tag(env, "MOTION     /     LAB", -18.7, 0.04, 0.4, 6.13, 1.15);
function belt(x, z, len, axis = 0, y = 1, col = teal) {
  const local = (s, t, a, w, h, d, c) =>
    axis ? bed(x + t, a, z + s, d, h, w, c) : bed(x + s, a, z + t, w, h, d, c);
  local(0, 0, y - 0.16, len, 0.21, 1.17, slate);
  for (const sign of [-1, 1]) {
    local(0, sign * 0.59, y - 0.04, len, 0.12, 0.064, col);
    for (let k = 0.24; k < len; k += 1.38)
      local(
        k - len / 2,
        sign * 0.46,
        (y - 0.18) / 2,
        0.075,
        y - 0.18,
        0.09,
        metal,
      );
  }
  for (let k = 0.09; k < len; k += 0.182) {
    const m = drum(
      env,
      [x + (axis ? 0 : k - len / 2), y - 0.083, z + (axis ? k - len / 2 : 0)],
      0.081,
      1.1,
      edge,
    );
    if (axis) m.rotation.z = Math.PI / 2;
    else m.rotation.x = Math.PI / 2;
  }
}
belt(-12.57, -4, 8.05);
belt(2.94, -4, 13.14);
belt(9, -6, 4, 1, 0.79, amber);
belt(-8.1, 7, 17.66, 0, 1, blue);
for (let s of [-1, 1]) {
  bed(-12, 1.07, 7 + s * 0.81, 1.5, 2.15, 0.13, blue);
  bed(-12, 1.67, 7 + s * 0.75, 1.24, 0.08, 0.12, aqua);
}
bed(-12, 2.17, 7, 1.53, 0.15, 1.78, shell);
tag(env, "PACK", -12, 2.254, 7, 1.32, 0.52, blue);
for (const x of [-12.6, -10.3, -10.68]) {
  const z = x === -10.68 ? 7 : -4;
  for (const s of [-1, 1]) bed(x, 1.18, z + s * 0.74, 0.14, 2.35, 0.12, navy);
  bed(x, 2.37, z, 0.25, 0.18, 1.63, navy);
  bed(x, 2.27, z, 0.16, 0.05, 1.32, aqua);
}
for (const z of [-5.2, -2.8]) {
  for (let i = -3; i <= 3; i++)
    bed(-6 + i * 0.34, 0.248, z, 0.304, 0.083, 1.15, "#d5a36b");
  for (let i = -1; i <= 1; i++)
    bed(-6 + i * 0.84, 0.132, z, 0.22, 0.19, 1.16, sand);
}
for (let x of [-1.16, 1.16])
  for (let z of [-5.1, -2.9]) bed(x, 1.48, z, 0.11, 2.95, 0.11, slate);
for (let z of [-5.1, -2.9]) bed(0, 2.91, z, 2.56, 0.17, 0.21, blue);
const cutter = group();
block(cutter, 0, 2.88, -4, 0.33, 0.24, 2.32, metal);
block(cutter, 0, 2.28, -4, 0.15, 1.23, 0.15, navy);
block(cutter, 0, 1.75, -4, 0.28, 0.23, 0.34, amber);
for (let x of [4.83, 7.17])
  for (let z of [-4.93, -3.07]) {
    bed(x, 1.27, z, 0.08, 2.48, 0.09, slate);
    bed(x, 1.79, z, 0.098, 1.18, 0.11, "#fcffff");
  }
bed(6, 1, -4, 1.92, 0.075, 1.24, "#172b3e");
bed(9, 0.43, -8.35, 1.8, 0.7, 1.32, amber);
tag(env, "REVIEW", 9, 0.51, -7.68, 1.54, 0.45, navy, false);
for (const x of [11.55, 14.65]) {
  for (const s of [-1, 1]) bed(x + s * 0.41, 0.122, 0, 0.096, 0.16, 9.7, metal);
}
for (let k = 0; k <= 4; k++)
  for (let x of [12.52, 13.68])
    bed(x, 2.02, -3.6 + k * 1.8, 0.099, 4.02, 0.11, navy);
for (let j = 0; j < 3; j++) {
  bed(13.1, 0.56 + j * 1.18, 0, 1.39, 0.15, 7.29, metal);
  for (let x of [12.43, 13.77])
    bed(x, 0.54 + j * 1.18, 0, 0.06, 0.12, 7.29, amber);
}
for (const x of [0, -6]) {
  belt(x, 2.37, 2.19, 1, 0.98, blue);
  for (const s of [-1, 1]) {
    bed(x + s * 0.78, 1.07, 2.24, 0.105, 2.1, 2.11, navy);
    for (let y of [0.63, 1.99])
      bed(x + s * 0.73, y, 2.24, 0.13, 0.07, 2.16, teal);
  }
  bed(x, 2.14, 2.24, 1.73, 0.095, 2.17, metal);
  tag(env, x ? "APPAREL" : "FOOTWEAR", x, 2.23, 2.23, 1.55, 0.54, navy);
  tag(env, x ? "H-02" : "H-01", x + 1.7, 0.063, 5.02, 1.47, 0.54, blue);
}
for (let x of [5.7, 8.6]) {
  for (let y of [0.39, 1.23, 2.07]) {
    bed(x, y, 6, 2.53, 0.14, 1.47, metal);
    for (let k = 0; k < 3; k++)
      bed(
        x - 0.79 + 0.79 * k,
        y + 0.31,
        6,
        0.7,
        0.47,
        1.23,
        k === 0 ? teal : edge,
      );
  }
  for (let d of [-1, 1]) bed(x + d * 1.23, 1.36, 6, 0.105, 2.66, 1.51, navy);
}
tag(env, "BUFFER   /   02", 7.1, 0.063, 7.61, 4.7, 0.93, navy);
bed(3.2, 0.21, 0.45, 18.8, 0.27, 0.51, navy);
bed(3.2, 0.355, 0.45, 18.8, 0.045, 0.21, teal);
function van(z) {
  const g = group(env, -17, 0, z);
  block(g, -1, 0.67, 0, 6.37, 0.53, 2.79, navy);
  block(g, -1, 3.49, 0, 6.42, 0.14, 2.92, shell);
  block(g, -4.08, 2.14, 0, 0.15, 2.7, 2.9, shell);
  for (const s of [-1, 1]) {
    block(g, -1, 2.2, s * 1.4, 6.4, 2.51, 0.12, shell);
    block(g, -1, 1.08, s * 1.47, 6.36, 0.13, 0.06, amber);
    tag(g, "◢   NEXWAY", -1, 2.31, s * 1.47, 5.84, 1.62, navy, false);
    for (let x of [-5.12, -1.53, 0.79])
      drum(g, [x, 0.46, s * 1.29], 0.445, 0.29, rubber).rotation.x =
        Math.PI / 2;
  }
  block(g, -5.22, 1.36, 0, 1.96, 1.44, 2.61, blue);
  block(g, -5.16, 2.31, 0, 1.8, 0.81, 2.56, navy);
  block(g, -5.19, 2.8, 0, 1.99, 0.19, 2.68, blue);
  tag(g, "◢   NEXWAY", -1, 3.57, 0, 5, 1.47, navy);
  batch(g);
}
van(-4);
van(7);
batch(env);
