// Shared vector livery. Keep the lettering in a texture after baking the metalwork.
function carrierArt() {
  const canvas = document.createElement("canvas");
  canvas.width = 1536;
  canvas.height = 512;
  const c = canvas.getContext("2d");
  const poly = (color, ...p) => {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]);
    c.closePath();
    c.fill();
  };
  const navy = "#0b2850",
    orange = "#ff5b19";
  c.fillStyle = "#f5f8fc";
  c.fillRect(0, 0, 1536, 512);
  poly(navy, 0, 0, 420, 0, 230, 512, 0, 512);
  poly(orange, 450, 0, 486, 0, 296, 512, 260, 512);
  poly("#fff", 24, 166, 206, 166, 278, 250, 140, 250);
  poly(orange, 114, 282, 285, 282, 195, 365, 44, 365);
  c.fillStyle = navy;
  c.font = "italic 900 195px Arial";
  c.fillText("NEXWAY", 455, 275, 1040);
  c.font = "bold 61px 'Microsoft YaHei', sans-serif";
  c.fillText("迅 途 物 流    /    LOGISTICS", 475, 382, 960);
  poly(orange, 1310, 512, 1536, 388, 1536, 512);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.65 });
}
const carrierPaint = carrierArt();
function boxBody(g, x, z, width, length) {
  const half = width / 2,
    end = z + length / 2,
    front = z - length / 2;
  const trim = "#a0b1c6",
    navy = "#163253",
    snow = "#eff5fb",
    orange = "#ff681d";
  box(x, 3.57, z, width + 0.06, 0.14, length + 0.09, snow, g);
  box(x, 2.23, front, width, 2.63, 0.11, navy, g);
  for (const s of [-1, 1]) {
    const a = x + s * half;
    box(a, 2.21, z, 0.09, 2.67, length, snow, g);
    for (const h of [0.96, 3.48])
      box(a + s * 0.05, h, z, 0.06, 0.1, length, trim, g);
    box(a + s * 0.055, 1.12, z, 0.04, 0.11, length, navy, g);
    for (const v of [front, end]) {
      box(a, 2.18, v, 0.19, 2.75, 0.13, trim, g);
      box(a, 3.46, v + 0.065, 0.13, 0.085, 0.08, orange, g);
    }
    for (let k = 0; k < 10; k++) {
      const p = front + 0.39 + (length * k) / 10;
      box(
        a + s * 0.077,
        0.92,
        p,
        0.035,
        0.08,
        0.47,
        k % 2 ? "#fff2d2" : "#df4524",
        g,
      );
      box(a + s * 0.067, 3.5, p, 0.03, 0.04, 0.04, navy, g);
    }
    box(a - s * 0.19, 0.68, end, 0.39, 0.24, 0.15, "#2a384a", g);
    box(a - s * 0.19, 0.69, end + 0.085, 0.3, 0.105, 0.045, "#fe352e", g);
    wheel(a - s * 0.01, 0.53, end - 1.18, 0.44, g, true);
    wheel(a - s * 0.01, 0.53, end - 2.2, 0.44, g, true);
  }
  box(x, 0.41, end, width - 0.14, 0.15, 0.15, navy, g);
  box(x, 0.61, end + 0.04, 0.61, 0.18, 0.04, "#ffbc28", g);
  for (const v of [front + 0.24, end - 0.24])
    box(x, 3.65, v, width - 0.15, 0.028, 0.075, trim, g);
  bakeParts(g);
  for (const s of [-1, 1]) {
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(length - 0.22, 2.25),
      carrierPaint,
    );
    panel.rotation.y = (s * Math.PI) / 2;
    panel.position.set(x + s * (half + 0.049), 2.32, z);
    g.add(panel);
  }
  const roof = new THREE.Mesh(
    new THREE.PlaneGeometry(length - 0.67, (length - 0.67) / 3),
    carrierPaint,
  );
  roof.rotation.order = "YXZ";
  roof.rotation.x = -Math.PI / 2;
  roof.rotation.y = -Math.PI / 2;
  roof.position.set(x, 3.645, z);
  g.add(roof);
  const shutter = group(g);
  shutter.position.set(x, 3.48, end);
  box(0, -1.24, 0, width - 0.2, 2.49, 0.09, snow, shutter);
  for (let n = 1; n < 13; n++)
    box(0, -0.19 * n, 0.05, width - 0.23, 0.018, 0.02, trim, shutter);
  box(0, -2.4, 0.07, width - 0.23, 0.15, 0.06, navy, shutter);
  for (const side of [-1, 1])
    box(side * 0.72, -2.28, 0.11, 0.41, 0.06, 0.07, navy, shutter);
  bakeParts(shutter);
  return shutter;
}
function parkedTruck(x, z, width, length, i) {
  const g = group(annex);
  g.position.set(x, 0, z + 11);
  box(0, 0.54, -11, width - 0.12, 0.7, length, frameSteel, g);
  addTractor(g, 0, i);
  boxBody(g, 0, -11, width, length).scale.y = 0.055;
  return g;
}
