// Dimensions are in metres. Depth on a double row includes a 200 mm spine.
const rackSpec = {
  span: 3,
  height: 2.3,
  depth: 0.8,
  doubleDepth: 1.8,
  aisle: 1.8,
  widths: [0.3, 0.5, 0.6, 0.75],
  clearance: [0.42, 0.82, 0.82],
  beam: 0.08,
};
function rackRows() {
  const { depth, doubleDepth, aisle } = rackSpec;
  let edge = -23.2;
  return Array.from({ length: 8 }, (_, j) => {
    const d = j === 0 || j === 7 ? depth : doubleDepth;
    const z = edge + d / 2;
    edge += d + aisle;
    return { z, depth: d, faces: j === 0 ? [-1] : j === 7 ? [1] : [-1, 1] };
  });
}
function rackPose(j) {
  if (j === 4)
    return { x: 5, y: 1.03, z: -3.5, dist: 6.5, angle: 1.53, tilt: 0.045 };
  return {
    x: 7 + (j - 1.5) * rackSpec.span,
    y: 1.28,
    z: 1.73,
    dist: 3.85,
    angle: -0.105,
    tilt: 0.064,
  };
}
function omniRacks({ plan, i, b, beam, sign, sides, motions }) {
  const T = THREE,
    { depth, span, beam: rail, widths, clearance } = rackSpec;
  const silver = 0xb2babc,
    edge = 0x889499,
    bins = [],
    wire = [],
    labels = [],
    shoes = [[], [], [], [], []];
  const levels = clearance.map(
    (_, n) => clearance.slice(0, n + 1).reduce((a, c) => a + c, 0) + rail * n,
  );
  const rows = rackRows();
  // Leave the ceiling open in plan view. A close view shows the aisle lighting.
  const canopy = new T.Group();
  plan.add(canopy);
  const roof = new T.Mesh(
    new T.BoxGeometry(71, 0.1, 73),
    new T.MeshStandardMaterial({ color: 0xc0c9d1 }),
  );
  roof.position.y = 6.14;
  canopy.add(roof);
  const strip = new T.MeshBasicMaterial({ color: 0xfffcf4 });
  const railGeometry = new T.BoxGeometry(5.1, 0.085, 0.19);
  for (let a = -5; a <= 5; a++)
    for (let r = 0; r < 7; r++) {
      const light = new T.Mesh(railGeometry, strip);
      light.position.set(a * 6, 4.6, -21.5 + r * 3.6);
      canopy.add(light);
    }
  motions.push((t, on, kind) => {
    canopy.visible = on && kind === "rack";
  });
  // One material and draw call per finish, even with both faces of every bay loaded.
  function texture(w, h, draw) {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    draw(canvas.getContext("2d"), w, h);
    const map = new T.CanvasTexture(canvas);
    map.anisotropy = 8;
    map.colorSpace = T.SRGBColorSpace;
    return map;
  }
  function stamp(list, map, geometry = new T.PlaneGeometry(), grid = false) {
    const mesh = new T.InstancedMesh(
      geometry,
      new T.MeshStandardMaterial({
        map,
        roughness: 0.78,
        side: grid ? T.DoubleSide : T.FrontSide,
        alphaTest: grid ? 0.24 : 0,
      }),
      list.length,
    );
    const m = new T.Object3D();
    list.forEach(([x, y, z, w, h, d, rot], n) => {
      m.position.set(x, y, z);
      m.rotation.y = rot;
      m.scale.set(w, h, d);
      m.updateMatrix();
      mesh.setMatrixAt(n, m.matrix);
    });
    mesh.receiveShadow = true;
    plan.add(mesh);
  }
  function fillBay(x, z, face, j, seed) {
    const pitch = widths[j],
      count = Math.round(span / pitch),
      front = z + (face * depth) / 2;
    const facing = face === 1 ? 0 : Math.PI;
    for (const h of levels) {
      for (const s of sides)
        b(x, h + rail / 2, z + s * 0.378, span, rail, 0.044, silver);
      if (h < 2) b(x, h + rail - 0.014, z, span, 0.024, 0.74, edge);
    }
    for (let c = 0; c < 6; c++) {
      const u = x - 1.25 + c * 0.5;
      b(u, 0.193, z, 0.441, 0.36, 0.693, 0x606970);
      b(u, 0.374, z, 0.462, 0.037, 0.708, 0x90999d);
      bins.push([u, 0.192, z + face * 0.348, 0.443, 0.356, 1, facing]);
    }
    for (let c = 0; c <= count; c++) {
      const u = x - span / 2 + c * pitch;
      if (c < count || j === 3)
        wire.push([u, 1.33, z, 0.76, 1.77, 1, Math.PI / 2]);
      if (c === count) break;
      const mid = u + pitch / 2;
      for (let l = 0; l < 2; l++) {
        const y = levels[l] + rail;
        labels.push([
          mid,
          y - 0.04,
          front + face * 0.001,
          0.132,
          0.047,
          1,
          facing,
        ]);
        const cols = Math.floor(pitch / 0.242);
        for (let k = 0; k < cols; k++) {
          const n = seed * 31 + 17 * c + 13 * k + 19 * l,
            stack = n % 11 === 0 ? 0 : 2 + (n % 5),
            finish = n % 13 < 8 ? 0 : n % 13 < 10 ? 1 : 2 + (n % 3);
          for (let h = 0; h < stack; h++) {
            shoes[finish].push([
              mid + (k - (cols - 1) / 2) * 0.244 + 0.004 * Math.sin(n + h),
              y + 0.064 + h * 0.13,
              front - face * (0.247 + 0.02 * (n % 4) + 0.006 * Math.cos(h + n)),
              0.223,
              0.127,
              0.365,
              facing + 0.018 * Math.sin(n * 7 + h),
            ]);
          }
        }
      }
    }
  }
  for (const [r, row] of rows.entries()) {
    for (let a = 0; a < 4; a++) {
      const x = -21 + 14 * a;
      for (const face of row.faces) {
        const z = row.z + (face * (row.depth - depth)) / 2;
        for (let j = 0; j <= 4; j++) {
          const u = x + (j - 2) * span;
          for (const s of sides) {
            b(u, 1.15, z + s * 0.373, 0.05, 2.3, 0.054, edge);
            b(u, 0.046, z + s * 0.373, 0.079, 0.092, 0.054, 0x4d5a65);
            if (j === 0 || j === 4)
              beam(
                [u, 0.17, z + s * 0.36],
                [u, 2.23, z - s * 0.36],
                0.035,
                0.031,
                edge,
              );
          }
          if (j < 4)
            fillBay(
              u + 1.5,
              z,
              face,
              j,
              41 * a + 73 * r + 17 * j + 5 * i + face,
            );
        }
        wire.push([x, 1.33, z - face * 0.393, 12, 1.75, 1, 0]);
      }
      if (r === 7)
        for (let j = 0; j < 4; j++)
          sign(
            i + 1 + "F  ·  " + String.fromCharCode(65 + a) + "0" + (j + 1),
            x + (j - 1.5) * 3,
            2.26,
            1.803,
            0.39,
            0.097,
            0,
            "#304863",
          );
    }
  }
  const meshMap = texture(512, 512, (g) => {
    g.fillStyle = "#869194";
    for (let j = 0; j < 512; j += 32) {
      g.fillRect(j, 0, 2, 512);
      g.fillRect(0, j, 512, 2);
    }
  });
  // Keep the wire pitch consistent across side dividers and long rear panels.
  for (const back of [true, false]) {
    const map = meshMap.clone();
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.repeat.set(back ? 15 : 1, 2.2);
    map.needsUpdate = true;
    stamp(
      wire.filter((v) => v[3] > 1 === back),
      map,
      new T.PlaneGeometry(),
      true,
    );
  }
  stamp(
    bins,
    texture(256, 192, (g, w, h) => {
      g.fillStyle = "#838c91";
      g.fillRect(0, 0, w, h);
      g.fillStyle = "#3e474c";
      for (let x = 12; x < 244; x += 12)
        for (let y = 39; y < 181; y += 12) g.fillRect(x, y, 8, 8);
      g.fillStyle = "#2a353d";
      g.fillRect(77, 11, 102, 14);
      g.fillStyle = "#abb6bb";
      g.fillRect(4, 1, 248, 5);
    }),
  );
  function barcode(g, x, y, h) {
    g.fillStyle = "#202b30";
    for (let j = 0; j < 52; j += 4)
      g.fillRect(x + j, y, 1 + (((j * 3) % 5) % 3), h);
  }
  stamp(
    labels,
    texture(160, 56, (g, w, h) => {
      g.fillStyle = "#f0eee2";
      g.fillRect(0, 0, w, h);
      barcode(g, 8, 8, 40);
      g.font = "bold 26px Arial";
      g.fillText("OM-" + (i + 1), 70, 37);
    }),
  );
  for (const [idx, tone] of [
    "#c71e22",
    "#f65b12",
    "#262b32",
    "#cebea4",
    "#dddedd",
  ].entries()) {
    const map = texture(256, 256, (g, w, h) => {
      g.fillStyle = tone;
      g.fillRect(0, 0, w, h);
      for (let top of [0, 128]) {
        g.fillStyle = "#ffffff24";
        g.fillRect(0, top, w, 27);
        g.fillStyle = "#0004";
        g.fillRect(0, top + 27, w, 6);
        g.fillStyle = "#0002";
        g.fillRect(0, top + 114, w, 14);
      }
      g.fillStyle = "#25252a";
      g.beginPath();
      g.arc(127, 13, 22, 0, Math.PI);
      g.fill();
      g.fillStyle = "#fff9eb";
      g.fillRect(154, 48, 87, 60);
      barcode(g, 163, 79, 22);
      g.font = "bold 22px Arial";
      g.fillText(String(39 + idx), 164, 70);
      g.fillStyle = "#fff";
      g.font = "italic 900 26px Arial";
      g.fillText("RUN", 17, 95);
    });
    const geo = new T.BoxGeometry(),
      uv = geo.attributes.uv;
    for (let n = 0; n < uv.count; n++)
      uv.setY(n, uv.getY(n) / 2 + (n >= 16 ? 0.5 : 0));
    stamp(shoes[idx], map, geo);
  }
}
if (typeof module !== "undefined" && module.exports)
  module.exports = { rackSpec, rackRows, rackPose };
