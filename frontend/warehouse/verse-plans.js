// A single model for each deck: cameras and data overlays never change the
// underlying simulation. Only moving parts are rewritten on animation frames.
function buildVerseFloor({ group, batch, cube, owner, id, i }) {
  const T = THREE,
    plan = group(owner),
    details = group(plan),
    scale = id === 0 && i === 0 ? groundScale : 1,
    w = verseSite[id].w / scale,
    d = verseSite[id].d / scale,
    h = verseSite[id].h / scale,
    elevated = group(plan),
    sides = [-1, 1];
  plan.position.y = 0.41;
  plan.scale.setScalar(scale);
  const white = 0xe8eefc,
    steel = 0x8296b6,
    blue = 0x2650bb,
    navy = 0x27395f,
    ink = 0x16233b,
    cyan = 0x36e9ff,
    orange = 0xf96b21,
    gold = 0xffb12c,
    green = 0x1cfa9e,
    paper = 0xd6af77;
  const matrix = new T.Object3D(),
    color = new T.Color(),
    motions = [],
    walls = [],
    objects = new Map(),
    local = new T.Vector3();
  const pool = new T.InstancedMesh(
    cube,
    new T.MeshStandardMaterial({ roughness: 0.61 }),
    4096,
  );
  pool.instanceMatrix.setUsage(T.DynamicDrawUsage);
  pool.frustumCulled = false;
  plan.add(pool);
  let keys = [],
    focus = null,
    selected = false;
  function tag(
    key,
    p,
    state,
    dist = 10,
    control = null,
    angle = 0.55,
    tilt = 0.5,
  ) {
    focus = key;
    if (key)
      objects.set(key, {
        key,
        p: p.map((v) => v * scale),
        state,
        dist: dist * scale,
        control,
        angle,
        tilt,
      });
  }
  function part(x, y, z, a, b, c, tone, rot = 0, tilt = 0) {
    const n = pool.count++;
    matrix.position.set(x, y, z);
    matrix.scale.set(a, b, c);
    matrix.rotation.set(0, rot, tilt);
    matrix.updateMatrix();
    pool.setMatrixAt(n, matrix.matrix);
    pool.setColorAt(n, color.set(tone));
    keys[n] = focus;
  }
  function carton(key, p, state, size = 1, tone = paper, shoe = false) {
    const [x, y, z] = p,
      k = size,
      a = shoe ? 0.86 : 1;
    tag(key, [x, y + 0.33 * k, z], state, shoe ? 7 : 10);
    part(x, y + 0.32 * k * a, z, 0.85 * k, 0.64 * k * a, 0.76 * k, tone);
    part(
      x,
      y + 0.65 * k * a,
      z,
      shoe ? 0.9 * k : 0.115 * k,
      0.032 * k,
      0.79 * k,
      shoe ? 0xff6727 : 0xf8dbac,
    );
    if (selected) {
      part(
        x - 0.15 * k,
        y + 0.32 * k * a,
        z + 0.383 * k,
        0.39 * k,
        0.27 * k,
        0.018 * k,
        white,
      );
      part(
        x - 0.17 * k,
        y + 0.32 * k * a,
        z + 0.396 * k,
        0.22 * k,
        0.067 * k,
        0.013 * k,
        ink,
      );
      part(
        x + 0.15 * k,
        y + 0.68 * k * a,
        z - 0.11 * k,
        0.32 * k,
        0.02 * k,
        0.24 * k,
        white,
      );
    }
  }
  let raising = false;
  function sign(
    title,
    x,
    y,
    z,
    w = 3,
    h = 0.62,
    angle = 0,
    bg = "#1c3558",
    flat = false,
  ) {
    const canvas = document.createElement("canvas");
    canvas.width = 384;
    canvas.height = 80;
    const c = canvas.getContext("2d");
    c.fillStyle = bg;
    c.fillRect(0, 0, 384, 80);
    c.fillStyle = "#f7fbff";
    c.font = "bold 49px Arial";
    c.textAlign = "center";
    c.textBaseline = "middle";
    c.fillText(title, 192, 43, 355);
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.anisotropy = 4;
    const mesh = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({ map }),
    );
    mesh.position.set(x, y, z);
    if (flat) mesh.rotation.set(-Math.PI / 2, 0, angle);
    else mesh.rotation.y = angle;
    (raising ? elevated : details).add(mesh);
  }
  function person(x, z, angle = Math.PI) {
    const p = worker();
    bakeParts(p.g);
    details.add(p.g);
    p.g.position.set(x, 0, z);
    p.g.rotation.y = angle;
    motions.push((t) => {
      if (!selected) return;
      const u = 0.5 + 0.5 * Math.sin(2 * t + x + z);
      p.g.rotation.y = angle + 0.22 * (u - 0.5);
      p.arms.forEach(
        (arm, k) => (arm.rotation.x = -0.44 - u * (k ? 0.85 : 0.54)),
      );
    });
    return p;
  }
  for (const sign of sides)
    for (const horizontal of [true, false]) {
      if (
        horizontal &&
        ((id === 1 && sign === 1) ||
          (id === 0 && (i === 1 || i === 2) && sign === -1))
      )
        continue;
      const facade = group(plan),
        len = horizontal ? w : d,
        edge = (horizontal ? d : w) / 2;
      facade.rotation.y = horizontal ? 0 : Math.PI / 2;
      facade.position[horizontal ? "z" : "x"] = edge * sign;
      walls.push({ facade, horizontal, sign });
      batch(facade, (b) => {
        b(0, h / 2 - 0.18, 0, len, h - 0.38, 0.23, 0xd2ddf3);
        b(0, 0.34, -sign * 0.13, len, 0.68, 0.12, steel);
        for (let x = -len / 2 + 2; x < len / 2; x += 6) {
          b(x, h * 0.49, -sign * 0.21, 0.27, h - 0.41, 0.27, white);
          for (let j = 0; j < 3; j++)
            b(x + 2.9, h - 1 - j * 0.17, -sign * 0.14, 5.47, 0.097, 0.09, navy);
          b(x + 2.9, h - 1.55, -sign * 0.19, 4.6, 0.06, 0.12, white);
          b(x, 0.58, -sign * 0.31, 0.39, 1.16, 0.28, gold);
        }
      });
    }
  batch(plan, (b) => {
    b(
      0,
      -0.014,
      0,
      w - 0.45,
      0.032,
      d - 0.45,
      id === 0 && i === 0 ? 0xa5afb4 : 0x566782,
    );
    for (let s of sides) {
      b(s * (w / 2 - 1.6), 0.015, 0, 0.085, 0.023, d - 3, gold);
      b(0, 0.015, s * (d / 2 - 1.6), w - 3, 0.023, 0.085, gold);
    }
    for (let k = -Math.floor(w / 12); k <= w / 12; k++)
      b(k * 6, 0.005, 0, 0.022, 0.008, d - 0.5, 0x424f65);
    for (let k = -Math.floor(d / 12); k <= d / 12; k++)
      b(
        0,
        0.005,
        k * 6,
        w - 0.5,
        0.008,
        0.022,
        id === 0 && i === 0 ? 0x89959f : 0x424f65,
      );
    function beam([x, y, z], [u, v, r], a, c, tone, overlap = 0) {
      const dx = u - x,
        dy = v - y,
        dz = r - z,
        len = Math.hypot(dx, dz);
      b(
        (x + u) / 2,
        (y + v) / 2,
        (z + r) / 2,
        Math.hypot(len, dy) + 0.015 + overlap,
        a,
        c,
        tone,
        cube,
        Math.atan2(-dz, dx),
        Math.atan2(dy, len),
      );
    }
    function belt(nodes, tone = navy, width = 1.35, radius = 2, rails = white) {
      const path = omniPath(nodes, radius),
        n = Math.ceil(path.length / 0.52);
      // Use shared joins for adjacent ribs on curves so the outside rail
      // stays closed, even when viewed from a low angle along the belt.
      const ribs = Array.from({ length: n + 1 }, (_, j) => {
        const t = (path.length * j) / n,
          p = path.at(t),
          a = path.at(t - 0.22),
          q = path.at(t + 0.22);
        const rot = Math.atan2(a[0] - q[0], a[2] - q[2]),
          cx = Math.cos(rot),
          sz = -Math.sin(rot);
        return {
          p,
          rot,
          cx,
          sz,
          edge: (e, l) => [p[0] + cx * e, p[1] + l, p[2] + sz * e],
        };
      });
      for (let j = 0; j < n; j++) {
        const { p, rot, cx, sz, edge } = ribs[j],
          next = ribs[j + 1];
        const [x, y, z] = p,
          extra = 0.5 * width * Math.abs(Math.sin(next.rot - rot));
        beam(edge(0, -0.13), next.edge(0, -0.13), 0.24, width, tone, extra);
        for (const s of sides) {
          const off = s * (width - 0.055) * 0.5;
          beam(edge(off, 0.013), next.edge(off, 0.013), 0.19, 0.064, rails);
          if (!(j % 6) && y > 0.27 && !(id === 1 && z > 31))
            b(
              x + cx * off,
              y * 0.5 - 0.1,
              z + sz * off,
              0.089,
              y - 0.18,
              0.1,
              steel,
              cube,
              rot,
            );
        }
        if (tone === steel)
          for (let m = 0; m < 3; m++) {
            const [u, v, r] = path.at(((j + m / 3) * path.length) / n);
            b(u, v, r, width - 0.1, 0.047, 0.116, white, cube, rot);
          }
        else if (j % 14 === 3) {
          for (let s of sides)
            for (let l of [0, 0.29])
              b(
                x + s * cx * 0.16 - sz * l,
                y + 0.021,
                z + s * sz * 0.16 + cx * l,
                0.405,
                0.026,
                0.082,
                tone === orange ? gold : cyan,
                cube,
                rot - s * 0.57,
              );
        } else if (j % 3 === 0)
          b(x, y + 0.004, z, width - 0.11, 0.012, 0.027, steel, cube, rot);
      }
      return path;
    }
    function gate(x, y, z, title, across = false) {
      const a = across ? Math.PI / 2 : 0;
      for (const s of sides) {
        const u = x + (across ? 0 : s * 1.04),
          v = z + (across ? s * 1.04 : 0);
        b(u, y + 0.77, v, 0.18, 1.78, 0.54, white, cube, a);
        b(u, y + 0.73, v, 0.2, 1.14, 0.18, blue, cube, a);
        b(u, y + 1.72, v, 0.23, 0.21, 0.23, green);
      }
      b(x, y + 1.54, z, 2.3, 0.37, 0.67, white, cube, a);
      b(x, y + 1.31, z, 1.8, 0.08, 0.26, cyan, cube, a);
      sign(
        title,
        x + (across ? 0.345 : 0),
        y + 1.54,
        z + (across ? 0 : 0.345),
        1.74,
        0.31,
        a,
      );
    }
    function bench(x, z, n, light = false) {
      for (const s of sides) {
        b(x + 1.4 * s, 0.5, z, 0.12, 1, 0.99, steel);
        b(x + 1.4 * s, 1.49, z - 0.49, 0.08, 1.45, 0.09, white);
      }
      b(x, 1, z, 3.2, 0.11, 1.22, white);
      b(x, 2.21, z - 0.49, 2.94, 0.12, 0.17, white);
      b(x + 0.87, 1.62, z - 0.27, 0.76, 0.59, 0.11, ink);
      b(x + 0.87, 1.62, z - 0.2, 0.69, 0.49, 0.03, 0x2887a9);
      for (let k = 0; k < 3; k++)
        b(
          x + 0.86,
          1.74 - 0.1 * k,
          z - 0.18,
          0.49 - 0.06 * k,
          0.041,
          0.018,
          white,
        );
      for (let k = 0; k < 4; k++) {
        const u = x - 1.07 + k * 0.44;
        b(u, 1.21, z - 0.18, 0.41, 0.31, 0.49, light ? blue : orange);
        b(u, 1.22, z + 0.07, 0.19, 0.13, 0.03, white);
      }
      sign(n, x, 2.43, z - 0.47, 1.86, 0.36);
      person(x, z + 1.1);
    }
    function dock(x, z, n) {
      const side = Math.sign(z);
      b(x, 2.12, z, 4.68, 4.24, 0.21, navy);
      b(x, 1.68, z - side * 0.14, 4.2, 3.36, 0.12, ink);
      for (let k = 0; k < 6; k++)
        b(x, 3.28 + k * 0.15, z - side * 0.19, 4.16, 0.13, 0.2, white);
      for (const s of sides)
        b(x + s * 2.45, 0.61, z - side * 0.38, 0.21, 1.2, 0.24, gold);
      sign(n, x, 4.63, z - side * 0.2, 3, 0.65, side > 0 ? Math.PI : 0);
    }
    function overhead(paint) {
      const original = b;
      raising = true;
      batch(elevated, (draw) => {
        b = draw;
        paint(draw);
      });
      b = original;
      raising = false;
    }
    const draw = [verseOmni, verseCranes, verseApparel, verseShoes][id];
    draw({
      overhead,
      b,
      batch,
      group,
      plan,
      details,
      i,
      cube,
      beam,
      belt,
      gate,
      bench,
      dock,
      sign,
      person,
      part,
      tag,
      carton,
      motions,
      white,
      steel,
      blue,
      navy,
      ink,
      cyan,
      orange,
      gold,
      green,
      paper,
      sides,
    });
  });
  function update(t, on, kind) {
    selected = on;
    details.visible = on;
    elevated.visible = kind !== "staging";
    if (!on) for (const { facade } of walls) facade.visible = false;
    pool.count = 0;
    objects.clear();
    for (const fn of motions) {
      focus = null;
      fn(t, on, kind);
    }
    if (pool.count > pool.instanceMatrix.count)
      throw Error("Interior instance capacity exceeded");
    pool.instanceMatrix.needsUpdate = true;
    for (const buffer of [pool.instanceMatrix, pool.instanceColor]) {
      if (!buffer || !pool.count) continue;
      if (buffer.clearUpdateRanges) {
        buffer.clearUpdateRanges();
        buffer.addUpdateRange(0, pool.count * buffer.itemSize);
      }
      buffer.needsUpdate = true;
    }
  }
  function pick(ray) {
    pool.boundingSphere ??= new T.Sphere(new T.Vector3(), 105);
    const hit = ray.intersectObject(pool, false)[0];
    return hit ? keys[hit.instanceId] : null;
  }
  function updateWalls(camera) {
    plan.updateWorldMatrix(true, false);
    plan.worldToLocal(local.copy(camera.position));
    for (const { facade, horizontal, sign } of walls)
      facade.visible =
        sign * local[horizontal ? "z" : "x"] < (horizontal ? d : w) * 0.5 - 0.8;
  }
  return { plan, update, updateWalls, objects, pick };
}
