const cranes = Array.from({ length: 36 }, (_, i) => new BoxCrane(i));
const autoHall = group(annex),
  hallShell = group(autoHall);
let selectedCrane = null,
  hallFloor = -1,
  followCrane = false,
  lastHallTime = 0;
function floorTag(parent, text, x, y, z, w, h, bg, flat = true) {
  const label = signboard(text, x, y, z, w, h, bg, flat);
  parent.add(label);
  return label;
}
function slab(g, x, y, z, w, h, d, c) {
  return box(x, y, z, w, h, d, c, g);
}
const hallWalls = [];
const floorParts = [0, 1].map((f) => {
  const base = f * 20,
    level = group(autoHall),
    shell = group(level);
  const add = (...args) => slab(shell, ...args);
  add(122.85, base - 0.22, 16, 78.8, 0.46, 55, "#617d99");
  add(122.85, base + 0.025, 16, 78.75, 0.04, 54.92, "#cad6e0");
  add(122.85, base + 9.9, -11.35, 78.8, 19.8, 0.23, "#68859f");
  for (let i = 0; i <= 9; i++) {
    const x = 85.95 + i * 8.2;
    for (let z of [-10, 42]) {
      add(x, base + 10, z, 0.32, 20, 0.36, frameSteel);
      add(x, base + 1, z, 0.46, 2, 0.49, rail);
    }
    if (i < 9) add(x + 4.1, base + 19.62, -10, 8.2, 0.44, 0.42, steel);
  }
  for (let z of [39, 41.6]) {
    add(122.85, base + 0.71, z, 74, 0.49, 1.24, frameSteel);
    for (let s of [-1, 1])
      add(122.85, base + 1, z + s * 0.61, 74, 0.14, 0.08, "#1aa7b5");
    for (let k = 0; k < 160; k++)
      add(86 + k * 0.46, base + 0.97, z, 0.32, 0.08, 1.08, "#aac1d2");
  }
  add(122.85, base + 19.76, 42, 78.8, 0.5, 0.38, steel);
  add(122.85, base + 0.15, 43.46, 78.8, 0.63, 0.22, f ? indigo : "#067f91");
  bakeParts(shell);
  hallWalls.push(shell);
  floorTag(
    shell,
    "AS/RS   /   0" + (f + 1) + "F",
    122.85,
    base + 18.9,
    42.22,
    13,
    2.04,
    f ? indigo : "#067f91",
    false,
  );
  return level;
});
for (let z of [-10, 42])
  for (let x of [83.7, 162]) slab(hallShell, x, 20, z, 0.44, 40, 0.44, steel);
slab(hallShell, 122.85, 40, -10, 78.9, 0.32, 0.62, frameSteel);
slab(hallShell, 122.85, -0.45, 46, 79, 0.72, 5.3, "#788fa8");
bakeParts(hallShell);
floorTag(hallShell, "B   /   TOTE ASRS", 122.85, 0.02, 46, 26, 3.4, frameSteel);
const crateSkin = (() => {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#e6edf1";
  ctx.fillRect(0, 0, 256, 160);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 256, 16);
  ctx.fillStyle = "#778698";
  ctx.fillRect(0, 17, 256, 7);
  for (const x of [9, 30, 220, 241]) ctx.fillRect(x, 26, 5, 132);
  ctx.fillStyle = "#344353";
  ctx.fillRect(94, 31, 68, 15);
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(99, 67, 112, 59);
  ctx.fillStyle = "#152736";
  for (let x = 107; x < 203; x += 5) ctx.fillRect(x, 76, 1 + (x % 4), 32);
  ctx.fillRect(107, 113, 63, 5);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.73 });
})();
function toteMesh(parent, c, side) {
  const m = new THREE.InstancedMesh(geo, crateSkin, faceSize);
  m.frustumCulled = false;
  function refresh(k) {
    const id = c.slots[k + side * faceSize],
      b = k % storeBays,
      l = Math.floor(k / storeBays);
    shipPart(
      m,
      k,
      c.x + (side ? 1.46 : -1.46),
      c.base + 1.4 + l * 1.1,
      32 - b * 1.55,
      id ? 0.86 : 0,
      id ? 0.7 : 0,
      id ? 1.15 : 0,
    );
    m.setColorAt(
      k,
      tone.set(
        ["#5396b9", "#5f8cae", "#9db9ce", "#4bb1b2", "#f6ad55", "#4b7294"][
          id % 6
        ],
      ),
    );
  }
  for (let k = 0; k < faceSize; k++) refresh(k);
  parent.add(m);
  return { m, refresh };
}
const machines = cranes.map((c) => {
  const root = group(floorParts[c.floor]),
    track = group(root),
    x = c.x,
    h = c.base;
  const add = (...args) => slab(track, ...args);
  for (let y of [0.18, 19.2]) add(x, h + y, 15.1, 0.28, 0.2, 44.3, "#425c73");
  add(x, h + 0.73, 38, 1.34, 0.33, 5, steel);
  for (let k = 0; k < 13; k++)
    add(x, h + 0.96, 35.65 + 0.36 * k, 1.16, 0.07, 0.29, "#bbcad9");
  bakeParts(track);
  const cutBase = group(root);
  slab(cutBase, x, h - 0.19, 17, 4.6, 0.38, 50, steel);
  slab(cutBase, x, h + 0.012, 17, 4.55, 0.04, 49.94, "#b6c5d4");
  slab(cutBase, x + 2, h + 0.05, 17, 0.09, 0.03, 49.6, rail);
  bakeParts(cutBase);
  const sides = [-1, 1].map((s, i) => {
    const rack = group(root),
      metal = group(rack);
    const u = x + s * 1.46;
    for (let l = 0; l < 16; l++)
      slab(
        metal,
        u,
        h + 0.96 + l * 1.1,
        14.18,
        1.12,
        0.11,
        37.25,
        l % 4 ? "#71889b" : "#da883d",
      );
    for (let b = 0; b <= 24; b++)
      for (let dx of [-0.52, 0.52])
        slab(
          metal,
          u + dx,
          h + 9.36,
          32.775 - b * 1.55,
          0.085,
          18.72,
          0.09,
          steel,
        );
    bakeParts(metal);
    return { rack, ...toteMesh(rack, c, i) };
  });
  const label = floorTag(
    root,
    c.id,
    x,
    h + 0.09,
    34.28,
    2.96,
    0.79,
    frameSteel,
  );
  return { root, sides, label, cutBase };
});
function drawHall(t) {
  const dt = Math.max(0, t - lastHallTime);
  lastHallTime = t;
  const visible = [0, 5, 12].includes(mode);
  autoHall.visible = visible;
  hallShell.visible = hallFloor === -1;
  hallWalls.forEach((g) => (g.visible = !selectedCrane));
  floorParts.forEach((g, i) => (g.visible = hallFloor < 0 || hallFloor === i));
  for (const [index, c] of cranes.entries()) {
    c.step(dt);
    const { root, sides } = machines[index];
    root.visible = !selectedCrane || selectedCrane === c;
    if (!visible || !root.visible || !root.parent.visible) {
      if (c.changes.length > faceSize * 2) c.changes = [...new Set(c.changes)];
      continue;
    }
    machines[index].cutBase.visible = !!selectedCrane;
    sides[1].rack.visible = !selectedCrane;
    for (const slot of c.changes) {
      const side = sides[Math.floor(slot / faceSize)];
      side.refresh(slot % faceSize);
      side.m.instanceMatrix.needsUpdate = true;
      side.m.instanceColor.needsUpdate = true;
    }
    c.changes.length = 0;
    const p = c.pose(),
      { x, y, z } = p,
      base = c.base;
    const paint = c.frozen ? "#db3940" : "#fa9229";
    for (let s of [-1, 1]) {
      eastPart(x, base + 9.8, z + s * 0.89, 0.23, 18.65, 0.22, paint);
      eastPart(x + 0.13, base + 9.8, z + s * 0.89, 0.05, 18.64, 0.07, steel);
    }
    eastPart(x, base + 0.49, z, 1.27, 0.44, 2.56, frameSteel);
    eastPart(x, base + 19, z, 0.88, 0.27, 2.37, paint);
    eastPart(x, y - 0.21, z, 1.39, 0.25, 1.7, paint);
    eastPart(x + p.fork, y - 0.06, z, 1.02, 0.12, 1.21, steel);
    eastPart(
      x,
      base + 19.29,
      z,
      0.42,
      0.32,
      0.49,
      c.frozen ? "#ff3434" : "#08e3af",
    );
    if (selectedCrane) {
      for (const sign of [-1, 1]) {
        eastPart(
          x + 0.36,
          y + 0.16,
          z + sign * 0.78,
          0.36,
          0.5,
          0.13,
          frameSteel,
        );
        eastPart(
          x - 0.36,
          y + 0.16,
          z + sign * 0.78,
          0.36,
          0.5,
          0.13,
          frameSteel,
        );
        eastPart(x, y + 0.43, z + sign * 0.78, 1.16, 0.07, 0.08, rail);
        eastPart(
          x + 0.08,
          (y + base + 19) / 2,
          z + sign * 0.73,
          0.036,
          base + 19 - y,
          0.038,
          frameSteel,
        );
        eastPart(
          x + p.fork,
          y - 0.015,
          z + sign * 0.46,
          0.99,
          0.045,
          0.14,
          "#acbdcc",
        );
      }
    }
    if (p.loaded) {
      eastPart(x + p.fork, y + 0.35, z + p.port, 0.86, 0.7, 1.15, "#16a6b2");
      eastPart(x + p.fork, y + 0.63, z + p.port, 0.92, 0.08, 1.22, "#65e2da");
      eastPart(
        x + p.fork + 0.44,
        y + 0.37,
        z + p.port,
        0.02,
        0.24,
        0.45,
        "#fffde6",
      );
    }
    if (followCrane && c === selectedCrane && !paused && !c.frozen)
      moveTo({ x, y: y + 1, z }, 210);
  }
}

// A separate section scene keeps the main hall, its labels and its shadows
// out of the crane camera without cloning tens of thousands of bins.
const sectionScene = new THREE.Scene();
sectionScene.add(new THREE.HemisphereLight(0xf9fcff, 0xafbecf, 2.15));
const sectionSun = new THREE.DirectionalLight(0xfffaf0, 2.35);
sectionSun.position.set(18, 29, 12);
sectionScene.add(sectionSun);
function paintSection() {
  sectionScene.add(autoHall, packages);
  try {
    renderer.render(sectionScene, cam);
  } finally {
    annex.add(autoHall, packages);
  }
}
