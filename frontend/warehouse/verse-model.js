// Architectural world. Only the selected building needs interior geometry.
// Batch repeated geometry per moving floor, with one instance colour per part.
function createVerseModel() {
  const T = THREE,
    world = new T.Scene(),
    camera = new T.PerspectiveCamera(36, 1, 0.5, 2300);
  const group = (owner) => {
    const g = new T.Group();
    owner.add(g);
    return g;
  };
  const site = group(world),
    sky = group(site),
    cube = new T.BoxGeometry(),
    crown = new T.IcosahedronGeometry(1, 0),
    cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 12),
    taper = new T.CylinderGeometry(0.25, 0.52, 1, 12);
  const white = 0xf8fafb,
    light = 0xdce5ef,
    edge = 0x9eb3c3,
    blue = 0x285272,
    ink = 0x233c55,
    glass = 0x467594,
    orange = 0xf67532,
    teal = 0x13b4ba,
    yellow = 0xffbd40;
  const brush = new T.MeshStandardMaterial({
      roughness: 0.73,
      metalness: 0.04,
    }),
    matrix = new T.Object3D();
  let seed = 3412;
  function rand() {
    seed = (seed * 16807) % 2147483647;
    return seed / 2147483647;
  }
  function batch(owner, paint) {
    const batches = new Map();
    function box(x, y, z, w, h, d, color, shape = cube, angle = 0, tilt = 0) {
      let a = batches.get(shape);
      if (!a) batches.set(shape, (a = []));
      matrix.position.set(x, y, z);
      matrix.scale.set(w, h, d);
      matrix.rotation.set(0, angle, tilt);
      matrix.updateMatrix();
      a.push([matrix.matrix.clone(), color]);
    }
    paint(box);
    for (const [shape, items] of batches) {
      const mesh = new T.InstancedMesh(shape, brush, items.length),
        c = new T.Color();
      items.forEach(([m, col], i) => {
        mesh.setMatrixAt(i, m);
        mesh.setColorAt(i, c.set(col));
      });
      mesh.castShadow = mesh.receiveShadow = true;
      owner.add(mesh);
    }
  }
  const sun = new T.DirectionalLight(0xfff5e0, 2.07);
  sun.position.set(-138, 198, 101);
  sun.castShadow = true;
  Object.assign(sun.shadow.camera, {
    left: -228,
    right: 228,
    top: 178,
    bottom: -178,
    near: 1,
    far: 555,
  });
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.normalBias = 0.075;
  sun.shadow.bias = -0.00012;
  world.add(sun, new T.HemisphereLight(0xe4f1ff, 0xd7e0e6, 1.97));
  const haze = new T.Fog(0xc8e4f7, 410, 760);
  world.fog = haze;
  const grid = new T.GridHelper(1100, 110, 0x7fbee5, 0x629ac9);
  grid.material.transparent = true;
  grid.material.opacity = 0.26;
  grid.position.y = -0.6;
  world.add(grid);
  const rotors = [],
    traffic = [];
  function wind(x, z) {
    const hub = group(site);
    hub.position.set(x, 39, z);
    hub.rotation.y = -0.38;
    batch(hub, (b) => {
      b(0, -20, 0, 2.45, 39, 2.45, white, taper);
      b(0, -3, 0, 1.57, 5, 1.57, 0xf34e40, cylinder);
      b(0, 0, -0.5, 2.45, 2.15, 5, light);
    });
    const rotor = group(hub);
    rotor.position.z = 2.1;
    rotors.push(rotor);
    batch(rotor, (b) => {
      b(0, 0, 0, 1.17, 1.17, 1.5, white, crown);
      for (let i = 0; i < 3; i++) {
        const a = (i * 2 * Math.PI) / 3;
        for (const [start, len, width, col] of [
          [0.55, 14, 0.97, white],
          [14.55, 2, 0.56, 0xf25042],
          [16.55, 1.8, 0.48, white],
        ]) {
          const r = start + len / 2;
          b(
            -r * Math.sin(a),
            r * Math.cos(a),
            0,
            width,
            len,
            0.46,
            col,
            taper,
            0,
            a,
          );
        }
      }
    });
  }
  wind(-155, 78);
  wind(155, 79);
  function van(b, x, z, c) {
    b(x, 1.85, z, 2.9, 2.9, 8.2, white);
    b(x, 1.82, z + 5.33, 2.84, 2.74, 2.35, c);
    b(x, 2.26, z + 6.53, 2.64, 0.75, 0.08, ink);
    b(x, 0.61, z + 1.05, 3.03, 0.94, 8.8, ink);
    for (const s of [-1, 1]) {
      b(x + s * 1.46, 1.45, z, 0.06, 0.48, 8.1, c);
      b(x + s * 1.47, 2.22, z - 0.7, 0.06, 0.93, 1.3, c, cube, 0, 0.1);
      b(x + s * 1.47, 2.13, z + 5.53, 0.07, 0.84, 1.72, ink);
    }
  }
  for (let i = 0; i < 3; i++) {
    const g = group(site);
    g.rotation.y = i % 2 ? Math.PI / 2 : -Math.PI / 2;
    batch(g, (b) => van(b, 0, 0, [blue, orange, teal][i]));
    traffic.push(g);
  }
  batch(sky, (b) => {
    const grass = 0x8db783,
      road = 0x526579,
      paving = 0x95a3af;
    b(0, -0.86, 0, 1880, 1, 1490, grass);
    // Soft horizon and landscaped verge beyond the ring road.
    b(0, -0.22, 224, 1860, 0.22, 116, 0x76a8b6);
    for (let j = 0; j < 4; j++)
      b(0, -0.06, 166 + j * 4, 1400, 0.14, 0.75, 0xa2c5d1);
    b(0, -0.25, -6, 352, 0.4, 236, road);
    b(0, -0.24, 118, 1350, 0.44, 24, road);
    b(0, -0.12, 118, 1300, 0.28, 3.5, grass);
    for (let x = -490; x < 490; x += 7) {
      for (let z of [112, 124]) b(x, 0.005, z, 3.7, 0.05, 0.21, white);
    }
    function tree(x, z, r) {
      const h = r * (1.55 + 0.27 * rand());
      b(x, h * 0.46, z, 0.22 * r, h, 0.22 * r, 0x625944);
      const c = [0x588952, 0x497e61, 0x6c9951, 0x4b8c68][
        Math.floor(rand() * 4)
      ];
      b(x, h, z, r * 0.97, r * 1.13, r * 0.94, c, crown, rand() * 3);
      b(
        x + 0.35 * r,
        h + r * 0.22,
        z + 0.18 * r,
        r * 0.71,
        r * 0.79,
        r * 0.76,
        0x73a35c,
        crown,
        rand() * 5,
      );
      b(
        x - 0.41 * r,
        h + r * 0.36,
        z - 0.23 * r,
        0.69 * r,
        0.74 * r,
        0.71 * r,
        0x8bb768,
        crown,
        rand() * 4,
      );
    }
    for (let i = 0; i < 430; i++) {
      const x = rand() * 900 - 450,
        z = rand() * 340 - 350;
      if (z < -132 || Math.abs(x) > 190) tree(x, z, 2 + rand() * 5);
    }
    for (let x = -428; x < 430; x += 5.5) {
      tree(x, -130, 2 + rand() * 2.6);
      tree(x, 135, 1.4 + rand() * 0.8);
      if (Math.abs(x - 45) > 11 && Math.abs(x + 78) > 9) tree(x, 118, 1.23);
    }
    for (let x = -267; x <= 267; x += 6.8) tree(x, 156, 1.6 + rand() * 1.65);
    for (let x of [-178, 178])
      for (let z = -115; z < 110; z += 7) tree(x, z, 2 + rand() * 2);
    for (let x of [-163, 160, -78, 44])
      for (let z = -107; z < 80; z += 6) b(x, 0.007, z, 0.18, 0.035, 3, light);
    for (let [x, w] of [
      [-128, 85],
      [-16, 108],
      [110, 110],
    ]) {
      b(x, 0.1, 95, w, 0.33, 16, light);
      b(x, 0.23, 95, w - 0.75, 0.23, 15.3, grass);
      for (let i = 2; i < w - 2; i += 5.4) {
        tree(x - w / 2 + i, 99, 1.6 + rand() * 0.45);
        b(x - w / 2 + i, 1, 89, 2.55, 1.23, 2.5, 0x689854, crown, i);
      }
      b(x, 1, 102, w - 0.62, 1.31, 0.9, 0x477e58);
      for (let i = 0; i < w; i += 19) {
        const u = x - w / 2 + i;
        b(u, 3.8, 87, 0.21, 7.8, 0.21, light);
        b(u, 7.67, 85.93, 0.26, 0.25, 2.4, white);
      }
    }
    for (let x of [44, -78]) {
      b(x, 0.07, 98, 12, 0.1, 25, road);
      for (let i = 0; i < 11; i++)
        b(x - 5 + 0.98 * i, 0.14, 108, 0.49, 0.08, 5.5, white);
      b(x, 1.7, 93, 3.4, 3.4, 8.5, glass);
      b(x, 3.58, 93, 5, 0.6, 10, white);
      for (let s of [-1, 1]) b(x + s * 3.9, 1.1, 98, 4.1, 0.22, 0.22, orange);
    }
    // Visitor parking and charging canopies.
    for (let i = 0; i < 22; i++) {
      let x = 58 + i * 3.9;
      b(x, 0.09, 81, 0.13, 0.09, 7, white);
      if (i % 4 === 1) continue;
      b(
        x + 1.92,
        1,
        81,
        2.4,
        1.3,
        4.4,
        [white, ink, white, glass, orange][i % 5],
      );
      b(x + 1.92, 1.76, 81, 2.08, 0.71, 2.9, blue);
      b(x + 1.92, 2.14, 81, 2.03, 0.09, 1.93, light);
    }
    b(89, 4.1, 81, 64, 0.55, 8.2, white);
    b(89, 4.44, 81, 63, 0.2, 7.5, blue);
    for (let x = 58; x < 122; x += 7) b(x, 2, 80, 0.38, 4, 0.35, white);
    for (const [id, a] of verseSite.entries()) {
      const { x, z, w, d } = a;
      b(x, 0.005, z + 6, w + 4, 0.16, d + 18, paving);
      b(x, 0.12, z, w + 1.6, 0.24, d + 1.6, 0x647685);
      if (id === 4) continue;
      for (
        let i = -Math.floor((w - 4) / 9);
        i <= Math.floor((w - 4) / 9);
        i++
      ) {
        if (Math.abs(i) < 2) continue;
        let u = x + 4.5 * i,
          v = z + d / 2;
        b(u + 2.14, 0.14, v + 6, 0.12, 0.07, 10, white);
        if ((i + id) % 3 !== 0 && id !== 1)
          van(b, u, v + 4.36, [blue, teal, orange, ink][Math.abs(i) % 4]);
      }
    }
    // Two corridors, each with a lower and an upper passage. Use the
    // actual building faces instead of a single stub in the centre.
    for (const side of [-1, 1])
      for (let i = 1; i <= 2; i++) {
        const x = verseSite[0].x + 12 * side,
          z = -26.5,
          y = 6.4 * i + 1.85;
        for (let s of [-1, 1]) {
          b(x + s * 2.29, y, z, 0.19, 3.26, 11.36, glass);
          b(x, y + s * 1.69, z, 4.82, 0.29, 11.46, white);
          b(
            x + s * 2.41,
            y + 0.83,
            z,
            0.05,
            0.29,
            11.4,
            side < 0 ? orange : teal,
          );
          for (let n = -5; n <= 5; n += 2)
            b(x + s * 2.39, y, z + n, 0.1, 3.37, 0.11, white);
        }
      }
  });
  const shells = verseSite.map((a, id) => {
    const root = group(world),
      { x, z, w, d, h } = a,
      f = d / 2,
      l = w / 2,
      n = a.levels.length;
    root.position.set(x, 0.26, z);
    const levels = a.levels.map((_, i) => {
      const deck = group(root),
        wall = group(deck);
      deck.position.y = i * h;
      batch(deck, (b) => {
        b(0, 0.12, 0, w, 0.4, d, light);
        b(0, 0.344, 0, w - 0.64, 0.07, d - 0.6, 0xaebfcb);
        for (const side of [-1, 1]) {
          b(0, 0.56, side * f, w, 0.53, 0.29, white);
          b(side * l, 0.56, 0, 0.29, 0.55, d, white);
        }
      });
      batch(wall, (b) => {
        for (let s of [-1, 1]) {
          b(0, h / 2, s * f, w, h, 0.46, white);
          b(s * l, h / 2, 0, 0.46, h, d, light);
          b(0, h - 0.08, s * (f + 0.2), w, 0.26, 0.39, edge);
          b(s * (l + 0.26), h - 0.12, 0, 0.29, 0.34, d, edge);
          for (let j = -l + 2.45; j < l - 1; j += 4.5) {
            b(
              j,
              h * 0.6,
              s * (f + 0.29),
              4.21,
              Math.min(2.08, h * 0.35),
              0.13,
              blue,
            );
            b(j, h * 0.66, s * (f + 0.37), 4.13, 0.54, 0.05, glass);
            if (!i && s === 1 && id !== 4) {
              b(j, 2.07, f + 0.42, 3.64, 4.09, 0.37, ink);
              b(j, 2.26, f + 0.62, 3.14, 3.37, 0.2, 0x96adbf);
              b(j, 4.7, f + 0.8, 4.53, 0.4, 1.86, white);
              b(j - 1.84, 1, f + 0.78, 0.18, 2, 0.21, yellow);
            }
          }
          for (let k = -f + 2.26; k < f - 1; k += 4.45) {
            b(s * (l + 0.26), h * 0.6, k, 0.15, 1.92, 4.1, glass);
            b(s * (l + 0.31), h * 0.67, k, 0.1, 0.43, 4.08, blue);
            if (id === 1)
              b(s * (l + 0.34), h * 0.45, k + 2.02, 0.27, h * 0.91, 0.25, edge);
          }
        }
        b(0, h / 2, f + 1.6, 10.5, h, 3.9, white);
        b(0, h * 0.47, f + 3.64, 8.4, h * 0.7, 0.18, glass);
        for (let j = -4; j <= 4; j += 2)
          b(j, h * 0.47, f + 3.76, 0.13, h * 0.7, 0.08, light);
        b(0, h - 0.21, f + 3.66, 10.6, 0.37, 0.59, id === 4 ? teal : ink);
        if (!i) b(0, 3.9, f + 4.35, 11.3, 0.48, 3.25, white);
      });
      return { deck, wall };
    });
    const roof = group(root);
    roof.position.y = n * h;
    batch(roof, (b) => {
      b(0, 0.37, 0, w + 1.2, 1, d + 1.2, white);
      b(0, 1.1, f + 1.6, 11, 2.8, 4.9, white);
      for (let j = 0; j < 3; j++)
        b(
          (j - 1) * 1.42,
          1.22,
          f + 4.12,
          1,
          1.65,
          0.21,
          orange,
          cube,
          0,
          -0.44,
        );
      const cols = Math.floor(w / 5.7),
        rows = Math.floor(d / 4.5);
      for (let r = 0; r < rows; r++)
        for (let j = 0; j < cols; j++) {
          let u = (j - (cols - 1) / 2) * 5.7,
            v = (r - (rows - 1) / 2) * 4.5;
          if (Math.abs(u) < 3 || (id > 1 && Math.abs(v) < d * 0.19)) {
            if (r % 3 === 0 && j % 2 === 0) {
              b(u, 1.2, v, 3.2, 0.55, 2.3, edge);
              b(u, 1.61, v, 2.78, 0.35, 1.99, white);
              for (let p of [-0.72, 0.72])
                b(u + p, 1.84, v, 1.16, 0.13, 1.16, 0x698497, cylinder);
            } else if (r % 3 === 2) b(u, 0.96, v, 4.4, 0.25, 1.13, light);
            continue;
          }
          b(
            u,
            0.968,
            v,
            5.54,
            0.22,
            4.28,
            [0x264565, 0x24426c, 0x34547e][Math.floor(rand() * 3)],
          );
          b(u, 1.097, v, 0.063, 0.025, 4.25, 0x6595bc);
        }
      for (let s of [-1, 1]) {
        b(0, 1.23, s * f, w, 0.7, 0.34, light);
        b(s * l, 1.23, 0, 0.34, 0.7, d, white);
      }
    });
    const target = new T.Mesh(
      cube,
      new T.MeshBasicMaterial({
        color: 0x46cfff,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    target.scale.set(w + 2, h * n + 3, d + 2);
    target.position.y = n * h * 0.5 + 1;
    const wire = new T.LineSegments(
      new T.EdgesGeometry(cube),
      new T.LineBasicMaterial({ color: 0x71f1ff }),
    );
    target.add(wire);
    root.add(target);
    target.visible = false;
    return { root, roof, levels, target };
  });
  function interior(id, i) {
    const floor = shells[id].levels[i];
    return (floor.inside ??= buildVerseFloor({
      group,
      batch,
      cube,
      owner: floor.deck,
      id,
      i,
    }));
  }
  return {
    world,
    camera,
    site,
    haze,
    grid,
    sun,
    shells,
    rotors,
    traffic,
    interior,
  };
}
