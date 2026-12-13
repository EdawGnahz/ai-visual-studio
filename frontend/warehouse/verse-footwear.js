// Printed lids and end labels share one texture across all shoe storage bays.
function shoeStock(plan, boxes) {
  const T = THREE,
    c = document.createElement("canvas");
  c.width = 512;
  c.height = 256;
  const g = c.getContext("2d");
  g.fillStyle = "#f34e12";
  g.fillRect(0, 0, 512, 256);
  g.fillStyle = "#ff7c34";
  g.fillRect(0, 0, 512, 33);
  g.fillStyle = "#fff";
  g.font = "italic 900 86px Arial";
  g.fillText("MOVE", 16, 167, 282);
  g.fillRect(322, 66, 164, 159);
  g.fillStyle = "#142c49";
  g.font = "bold 42px Arial";
  g.fillText("42", 335, 112);
  g.font = "bold 16px Arial";
  g.fillText("FW / 33", 401, 110);
  for (let j = 0; j < 135; j += 5) g.fillRect(336 + j, 134, 1 + (j % 4), 66);
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  const mesh = new T.InstancedMesh(
      new T.BoxGeometry(),
      new T.MeshStandardMaterial({ map }),
      boxes.length,
    ),
    obj = new T.Object3D();
  boxes.forEach(([x, y, z, r], k) => {
    obj.position.set(x, y, z);
    obj.rotation.y = r;
    obj.scale.set(0.55, 0.29, 1.03);
    obj.updateMatrix();
    mesh.setMatrixAt(k, obj.matrix);
  });
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  plan.add(mesh);
}
function verseShoes({
  i,
  b,
  plan,
  beam,
  belt,
  gate,
  dock,
  sign,
  bench,
  carton,
  motions,
  part,
  tag,
  sides,
  white,
  navy,
  steel,
  orange,
  green,
  blue,
  ink,
}) {
  const lanes = [],
    bins = [],
    shelf = [];
  const feed = (k) => 12 * k - 30,
    door = (k) => 8 * k - 36;
  let trunk, ring;
  if (i) {
    for (const side of sides)
      for (const zone of [0, 1]) {
        const cx = side * 24;
        for (let r = 0; r < (i === 1 ? 5 : 6); r++) {
          const z = -56 + zone * 30 + 5 * r;
          for (let l = 0; l < 5; l++) {
            const y = 0.35 + l * 0.68;
            b(cx, y, z, 36, 0.082, 1.6, white);
            for (let j = 0; j < 60; j++) {
              if ((j * 17 + l * 7 + r * 13 + zone) % 11 === 0) continue;
              shelf.push([
                cx - 17.7 + 0.6 * j,
                y + 0.197,
                z + 0.12,
                0.06 * Math.cos(j * 4 + l * 17),
              ]);
            }
          }
          for (let k = -18; k <= 18; k += 3) {
            b(cx + k, 1.95, z, 0.105, 3.58, 1.6, white);
            b(cx + k, 1.38, z + 0.81, 0.32, 0.27, 0.036, steel);
          }
          b(cx, 3.74, z, 36, 0.12, 1.63, white);
        }
      }
    shoeStock(plan, shelf);
    sign("33  /  11  /  006", -14, 1.71, -5.17, 0.92, 0.16);
    for (let k = 0; k < 6; k++) {
      const x = feed(k),
        z = i === 2 ? 36 : 10;
      if (i === 2) {
        for (let j = 0; j < 5; j++) {
          b(x, 1.5, 10 + j * 3.8, 6, 3, 1.5, white);
          for (let m = 0; m < 4; m++)
            b(
              x,
              0.49 + m * 0.67,
              10.77 + j * 3.8,
              5.8,
              0.47,
              0.17,
              m === 1 ? blue : orange,
            );
        }
      }
      bench(x, z, "FW   /   0" + (k + 1), true);
      for (let j = 0; j < 4; j++) {
        b(x - 0.92 + j * 0.61, 1.93, z - 0.44, 0.52, 0.41, 0.22, ink);
        b(x - 0.92 + j * 0.61, 1.93, z - 0.31, 0.42, 0.28, 0.04, steel);
      }
      const end = i === 2 ? 43 : 32,
        join = end + 6 - Math.abs(x) * 0.22;
      lanes.push(
        belt(
          [
            [x + 2.3, 1, z],
            [x + 2.3, 1, join - 6],
            [x * 0.65, 1, join],
            [0, 1, end + 8],
          ],
          k % 2 ? navy : orange,
          1.48,
          3.2,
        ),
      );
    }
    const v = i === 2 ? 51 : 40;
    trunk = belt(
      [
        [0, 1, v],
        [0, 1, 63],
      ],
      navy,
      1.58,
    );
    gate(0, 1, v + 4, "CHECK");
  } else {
    trunk = belt(
      [
        [0, 4, -63],
        [0, 4, -20],
        [0, 2.8, 3],
      ],
      orange,
      1.75,
    );
    for (let j = -3; j <= 3; j++)
      if (j) {
        const x = j * 12;
        belt(
          [
            [x, 1, -58],
            [x, 1, -38],
            [x * 0.45, 2.8, -20],
            [0, 3.8, -14],
          ],
          j % 2 ? steel : navy,
          1.57,
          3.1,
        );
        for (let n = 0; n < 3; n++)
          bench(x + 2.7, -55 + 6 * n, "PACK 0" + (n + 1));
      }
    ring = belt(
      [
        [0, 2.8, 3],
        [-41, 2.8, 3],
        [-41, 2.8, 23],
        [41, 2.8, 23],
        [41, 2.8, 3],
        [0, 2.8, 3],
      ],
      navy,
      2.35,
      5,
    );
    gate(0, 3, -1, "SHIP");
    for (let j = 0; j < 10; j++) {
      const x = door(j);
      bins.push(
        belt(
          [
            [x, 2.8, 23],
            [x, 1, 40],
            [x, 1, 64],
          ],
          steel,
          1.68,
          1.1,
        ),
      );
      dock(x, 65, "S  /  " + String(j + 1).padStart(2, "0"));
      for (let k of sides) {
        b(x + k * 1.02, 1.02, 51, 0.18, 0.19, 23, blue);
        for (let m = 0; m < 5; m++)
          b(x + k * 1.02, 0.5, 42 + m * 4, 0.11, 1, 0.11, steel);
      }
    }
  }
  // The ring advances ten carrier pitches between releases, so a
  // carton stays on its assigned carrier until its specific exit.
  const ringSpeed = i ? 0 : (ring.length * 10) / (103 * 1.5);
  motions.push((t) => {
    const wave = shoeWave(t);
    if (i === 0) {
      for (let j = 0; j < 103; j++) {
        const n =
          ((j * ring.length) / 103 + (t + 0.12) * ringSpeed) % ring.length;
        const [x, y, z] = ring.at(n),
          [u, , v] = ring.at(n + 0.1);
        part(
          x,
          y + 0.04,
          z,
          2.13,
          0.072,
          1.71,
          j % 6 === 0 ? blue : steel,
          Math.atan2(u - x, v - z),
        );
      }
    }
    for (const o of wave) {
      if (o.f !== i) continue;
      const a = o.progress,
        l = lanes[o.lane];
      let p, state;
      if (i) {
        const split = i === 1 ? 0.5 : 0.73;
        if (a < split) {
          p = l.at((l.length * a) / split);
          state = i === 2 ? "亮灯拣选" : "支线供箱";
          if (a < 0.72) {
            const x = feed(o.lane),
              z = i === 2 ? 36 : 10;
            tag(null);
            part(
              x - 0.92 + (o.exit % 4) * 0.61,
              1.93,
              z - 0.26,
              0.42,
              0.29,
              0.065,
              green,
            );
          }
        } else {
          p = trunk.at((trunk.length * (a - split)) / (1 - split));
          state = i === 2 ? "转至二楼" : "合流读码";
        }
      } else {
        const end = ring.length / 2 + door(o.exit),
          drop = 0.24 + end / (12 * ringSpeed);
        if (a < 0.24) {
          p = trunk.at((trunk.length * a) / 0.24);
          state = "入环";
        } else if (a < drop) {
          p = ring.at(ringSpeed * 12 * (a - 0.24));
          p[1] += 0.09;
          state = "环线分拨";
        } else {
          const out = bins[o.exit];
          p = out.at((out.length * (a - drop)) / (1 - drop));
          state = "S" + (o.exit + 1) + " 装车";
        }
      }
      carton(o.id, p, state, 1.1, 0xf1430c, true);
    }
  });
}
