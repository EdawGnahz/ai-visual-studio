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
