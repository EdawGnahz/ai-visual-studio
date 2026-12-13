// Build cutaways lazily. Locations are local to each floor, including the belts.
function buildVerseFloor({ group, batch, cube, owner, id, i }) {
  const { w, d, h } = verseSite[id],
    l = w / 2,
    f = d / 2,
    asrs = id === 1,
    shoes = id === 3,
    omni = id === 0;
  const plan = group(owner),
    steel = 0x516981,
    navy = 0x283c53,
    silver = 0xb2c3cc,
    paper = 0xf3f8fa,
    amber = 0xffac38,
    orange = 0xef5419,
    blue = 0x2181aa;
  const moving = [];
  function belt(b, x, z, u, v, width = 2.5) {
    const dx = Math.abs(u - x),
      dz = Math.abs(v - z),
      mx = (x + u) / 2,
      mz = (z + v) / 2;
    b(mx, 1.48, mz, dx || width, 0.42, dz || width, navy);
    for (let j of [-1, 1])
      b(
        mx + (dx ? 0 : (j * width) / 2),
        1.73,
        mz + (dx ? (j * width) / 2 : 0),
        dx || 0.14,
        0.25,
        dz || 0.14,
        amber,
      );
    const span = dx + dz;
    for (let j = 1; j < span; j += 1.22) {
      const px = x + ((u - x) * j) / span,
        pz = z + ((v - z) * j) / span;
      b(
        px,
        1.703,
        pz,
        dx ? 0.12 : width - 0.2,
        0.026,
        dz ? 0.13 : width - 0.2,
        steel,
      );
      if (Math.floor(j) % 6 === 1)
        b(
          px,
          0.91,
          pz,
          dx ? 0.34 : width - 0.26,
          1.2,
          dz ? 0.34 : width - 0.26,
          silver,
        );
    }
  }
  function rack(b, x, z, len, height, span, detail) {
    const n = asrs ? 8 : 4,
      step = height / n;
    for (let j = 0; j < n; j++) {
      const y = 0.48 + j * step;
      b(x, y, z, span, 0.15, len, shoes ? paper : steel);
      if (detail) {
        for (let k = -len / 2 + 1.06; k < len / 2; k += 2.04) {
          b(x, y + step * 0.41, z + k, span - 0.19, step * 0.66, 1.84, orange);
          b(x, y + step * 0.76, z + k, span - 0.08, 0.12, 1.92, 0xff823c);
          b(
            x + span * 0.5 - 0.058,
            y + step * 0.41,
            z + k + 0.38,
            0.13,
            0.39,
            0.72,
            paper,
          );
        }
      } else
        b(
          x,
          y + step * 0.46,
          z,
          span - 0.2,
          step * 0.75,
          len - 0.14,
          shoes ? orange : asrs ? 0x8eb7cc : 0xd9a264,
        );
    }
    for (let s of [-1, 1]) {
      for (
        let k = -len / 2;
        k < len / 2 + 0.01;
        k += len / Math.ceil(len / 5.4)
      )
        b(
          x + (s * span) / 2,
          height * 0.5 + 0.4,
          z + k,
          0.14,
          height,
          0.14,
          shoes ? paper : blue,
        );
      b(
        x + (s * span) / 2,
        height + 0.32,
        z,
        0.12,
        0.23,
        len,
        shoes ? paper : amber,
      );
    }
    b(x, height + 0.32, z, span, 0.15, len, shoes ? paper : steel);
  }
  function bench(b, x, z, index) {
    b(x, 0.99, z, 3.35, 1.32, 1.66, silver);
    b(x, 1.72, z, 3.7, 0.18, 1.88, paper);
    b(x - 1, 2.06, z, 1.11, 0.54, 1.51, orange);
    b(x - 1, 2.37, z, 1.15, 0.11, 1.57, 0xff985b);
    b(x + 1.1, 2.42, z - 0.45, 0.18, 1.4, 0.18, navy);
    b(x + 1.1, 2.69, z - 0.37, 1.37, 0.97, 0.15, navy);
    b(x + 1.1, 2.69, z - 0.26, 1.18, 0.76, 0.1, blue);
    b(x + 1.1, 2.78, z - 0.19, 0.84, 0.07, 0.05, paper);
    b(x + 1.1, 2.57, z - 0.19, 0.6, 0.07, 0.05, paper);
    if (shoes && i === 2) {
      const person = worker();
      bakeParts(person.g);
      plan.add(person.g);
      person.g.scale.setScalar(1.41);
      person.g.position.set(x, 0.39, z + 1.52);
      person.g.rotation.y = Math.PI;
      moving.push((t) => {
        const stretch = 0.5 + 0.5 * Math.sin(t * 3 + index);
        person.g.rotation.y = Math.PI + 0.35 * stretch;
        for (const [j, arm] of person.arms.entries())
          arm.rotation.x = -0.08 - stretch * (j ? 0.43 : 0.27);
      });
    }
  }
  batch(plan, (b) => {
    for (let side of [-1, 1]) {
      for (let e of [l - 3, 4.3])
        b(side * e, 0.395, 0, 0.24, 0.031, d - 5, amber);
      b(0, 0.395, side * (f - 3), w - 5, 0.03, 0.21, amber);
    }
    if (asrs) {
      for (let j = 0; j < 18; j++) {
        const x = ((j - 8.5) * (w - 4)) / 18;
        rack(b, x - 0.98, -5, d - 16, 17.7, 1.09, false);
        b(x + 0.34, 0.58, -5, 0.4, 0.3, d - 16, steel);
        const g = group(plan);
        batch(g, (p) => {
          p(0, 9, 0, 0.55, 17.55, 1, amber);
          p(0, 0.98, 0, 1.25, 0.77, 3.39, orange);
        });
        const lift = group(g);
        batch(lift, (p) => {
          p(0, 0, 0.9, 1.4, 0.37, 1.4, blue);
          p(0, 0.67, 0.9, 1.2, 0.95, 1.3, 0xda9a65);
        });
        moving.push(() => {
          const c = cranes[i * 18 + j],
            pos = c.pose();
          g.position.set(
            x + 0.34,
            0,
            Math.min(f - 12, Math.max(-f + 4, (pos.z - 16) * 0.77 - 4)),
          );
          lift.position.y = Math.max(1.6, Math.min(17, pos.y - c.base));
        });
      }
      for (let k = 0; k < 2; k++)
        belt(b, -l + 2, f - 8 + k * 4, l - 2, f - 8 + k * 4);
      return;
    }
    if (id === 2 && !i) {
      // Each of the 720 physical slots has a matching position in this plan.
      const rowZ = (aisle, side) => -50 + aisle * 22 + side * 5;
      const columnX = (loc) =>
        -48 + (loc.b * 2 + (loc.code.includes("-R-") ? 1 : 0)) * 1.87;
      for (let aisle = 0; aisle < 3; aisle++) {
        for (let side of [-1, 1]) {
          const z = rowZ(aisle, side);
          for (let level = 0; level < 5; level++) {
            b(-26.5, 0.59 + level * 1.18, z, 45.4, 0.14, 3.67, steel);
            for (let k of [-1, 1])
              b(
                -26.5,
                0.61 + level * 1.18,
                z + k * 1.82,
                45.51,
                0.19,
                0.19,
                amber,
              );
          }
          for (let k = 0; k <= 12; k++)
            for (let sign of [-1, 1])
              b(
                -48.95 + 3.74 * k,
                3.42,
                z + sign * 1.79,
                0.17,
                6.1,
                0.17,
                blue,
              );
        }
      }
      for (let j = -1; j <= 1; j++) {
        const x = j * 16 - 22;
        belt(b, x, 35, x, 61, 2.2);
        for (let side of [-1, 1])
          for (let k = 0; k < 3; k++)
            b(x + side * 4.13, 0.62, 41 + k * 6.6, 3.8, 0.32, 3.8, steel);
        for (let m = -1; m <= 1; m++)
          b(x + m * 4.1, 0.54, 25, 3.7, 0.2, 3.6, steel);
      }
      // Wall, G1 crossing and amber aisle markings.
      b(-31, 2.93, 13, 40, 5.18, 0.49, paper);
      b(2, 2.93, 13, 7, 5.18, 0.49, paper);
      for (let x of [-11, -1.5]) b(x, 2.93, 13, 0.4, 5.3, 0.64, amber);
      b(-6.25, 5.61, 13, 10, 0.56, 0.7, blue);
      for (let z of [-50, -28, -6]) b(-26.7, 0.42, z, 46, 0.035, 0.21, amber);
      for (let x of [1, 6]) b(x, 0.42, -27, 0.21, 0.036, 63, amber);
      // Map the same closed loop and the six real exits onto the east side of this floor.
      function track(slot) {
        const pos = loopAt(slot);
        return [28 + (pos.z - 2) * 2.75, (pos.x - 31) * 3.06];
      }
      for (let j = 0; j < 192; j++) {
        const [x, z] = track(j / 4),
          [u, v] = track((j + 1) / 4);
        b(
          (x + u) / 2,
          1.42,
          (z + v) / 2,
          3.2,
          0.48,
          1.12,
          navy,
          cube,
          Math.atan2(u - x, v - z),
        );
      }
      for (const lane of shipping.lanes) {
        const [x, z] = track(lane.exit);
        belt(b, x, z, x < 28 ? 8 : 50, z);
      }
      for (let side of [-1, 1])
        b(28 + side * 2.02, 2.21, -36.67, 0.43, 3.62, 0.64, blue);
      b(28, 4.16, -36.67, 4.4, 0.5, 0.65, paper);
      const boxes = new THREE.InstancedMesh(cube, material("#c9955f"), 1100);
      const boxPose = new THREE.Object3D();
      boxes.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      boxes.frustumCulled = false;
      boxes.castShadow = boxes.receiveShadow = true;
      plan.add(boxes);
      function show(x, y, z, w, h, d) {
        boxPose.position.set(x, y, z);
        boxPose.scale.set(w, h, d);
        boxPose.updateMatrix();
        boxes.setMatrixAt(boxes.count++, boxPose.matrix);
      }
      moving.push((t) => {
        boxes.count = 0;
        for (const cell of stock.cells) {
          if (cell.stored == null) continue;
          const loc = cell.loc;
          show(
            columnX(loc),
            1.15 + loc.l * 1.18,
            rowZ(loc.aisle, loc.side),
            1.64,
            0.97,
            3.2,
          );
        }
        for (const c of cartons) {
          if (c.a > t || c.lot.jp <= t) continue;
          const j = c.lot,
            x = (j.d - 1) * 16 - 22,
            side = j.s < 3 ? -1 : 1;
          const v = 41 + (j.s % 3) * 6.6;
          const travel = clamp01((t - c.a) / 2.6),
            put = clamp01((t - c.pick) / 2);
          show(
            x + put * (side * 4.13 + ((c.n % 3) - 1) * 1.1),
            2.17 + put * (Math.floor(c.n / 6) * 1.04 - 0.87),
            61 +
              (v - 61) * travel +
              put * ((Math.floor(c.n / 3) % 2) - 0.5) * 1.55,
            1,
            1,
            1.4,
          );
        }
        for (const j of jobs)
          if (j.js <= t && j.rp > t)
            show(
              (j.d - 1) * 16 - 22 + (j.st.x - dockX(j.d)) * 1.93,
              1.57,
              25,
              3.2,
              2,
              3.2,
            );
        shipping.carriers.forEach((box, k) => {
          if (!box) return;
          const [x, z] = track(t / pitchTime - k);
          show(x, 2.38, z, 1.87, 1.36, 1.96);
        });
        boxes.instanceMatrix.needsUpdate = true;
      });
      function clamp01(x) {
        return Math.max(0, Math.min(1, x));
      }
      return;
    }
    if (omni && !i) {
      for (let j = -2; j <= 2; j++) {
        const x = j * 9;
        belt(b, x, 4, x, 35, 2.1);
        belt(b, x, -32, x, -8, 2.1);
        for (let s of [-1, 1])
          for (let z = 8; z < 34; z += 5) {
            b(x + 2.71 * s, 0.68, z, 2.38, 0.45, 3.2, steel);
            b(x + 2.71 * s, 1.36, z, 2.11, 0.98, 2.94, 0xc98652);
          }
        bench(b, x, -6, j);
      }
      belt(b, -22, 1, 22, 1);
      return;
    }
    if (omni && i === 1) {
      for (let x = -20; x <= 20; x += 5)
        for (let z = -30; z <= 30; z += 6) {
          b(x, 0.58, z, 2.83, 0.43, 3.6, steel);
          b(x, 0.82, z, 2.36, 0.08, 3.12, 0x344452);
        }
      for (let k = -2; k <= 2; k++) {
        const unit = group(plan);
        batch(unit, (p) => {
          p(0, 0.83, 0, 2.31, 0.94, 2.61, amber);
          p(0, 1.5, 0, 1.79, 0.56, 2.3, 0xcf9767);
        });
        moving.push((t) =>
          unit.position.set(k * 10 + 2.5, 0, 31 * Math.sin(t * 0.15 + k * 3.5)),
        );
      }
      return;
    }
    if (shoes) {
      if (!i) {
        for (let j = -3; j <= 3; j++) {
          const x = j * 11;
          belt(b, x, 52, x, 64);
          b(x, 3, 65, 8, 5.55, 0.7, navy);
          b(x, 3.15, 64.53, 6.6, 4.46, 0.45, silver);
          for (let k = 0; k < 6; k++)
            b(x, 1.4 + k * 0.65, 64.24, 6.61, 0.06, 0.09, steel);
          for (let side of [-1, 1])
            b(x + side * 3.6, 1.24, 63.8, 0.28, 1.8, 0.3, amber);
          b(x, 5.12, 64, 1.4, 0.32, 0.4, 0x00db95);
        }
      }
      const line = [
        [0, -57],
        [0, 39],
        [35, 39],
        [35, 52],
        [-35, 52],
      ];
      for (let j = 1; j < line.length; j++) belt(b, ...line[j - 1], ...line[j]);
      if (i === 2) {
        for (let side of [-1, 1])
          for (let k = 0; k < 7; k++)
            for (let z of [-36, 10])
              rack(b, side * (8 + k * 5.64), z, 38, 5.04, 2.62, k < 4 && z > 0);
        for (let side of [-1, 1])
          for (let k = 0; k < 5; k++) bench(b, side * (6 + 7 * k), 34, k);
      } else {
        for (let s of [-1, 1])
          for (let j = 0; j < 8; j++) {
            const z = -51 + 11 * j;
            belt(b, 0, z, s * 39, z);
            if (i) bench(b, s * 34, z + 3.25, j);
            else
              for (let n = 0; n < 4; n++) {
                b(s * 42, 0.63, z - 3 + n * 2.19, 3.2, 0.33, 2.11, navy);
                b(s * 42, 1.8, z - 3 + n * 2.19, 2.86, 2, 1.9, orange);
              }
          }
      }
      // One case enters every 90 simulated seconds, 18 minutes on each floor.
      const path = new THREE.CurvePath();
      const vec = ([x, z]) => new THREE.Vector3(x, 2.16, z);
      for (let j = 1; j < line.length; j++)
        path.add(new THREE.LineCurve3(vec(line[j - 1]), vec(line[j])));
      const lamps = [];
      if (i === 2)
        for (let j = 0; j < 10; j++) {
          const on = group(plan);
          on.position.set((j < 5 ? -1 : 1) * (6 + 7 * (j % 5)), 3.41, 33.77);
          batch(on, (p) => p(1.1, 0, 0, 1.34, 0.32, 0.22, 0x05ff83));
          lamps.push(on);
        }
      for (let k = 0; k < 12; k++) {
        const item = group(plan);
        batch(item, (p) => {
          p(0, 0, 0, 1.23, 0.8, 1.73, orange);
          p(0, 0.43, 0, 1.33, 0.13, 1.84, 0xff8640);
          p(0.21, 0.52, 0.39, 0.67, 0.05, 0.53, paper);
        });
        moving.push((t) => {
          const age = t - ((2 - i) * 12 + k) * 1.5;
          item.visible = age >= 0;
          if (item.visible) {
            const progress = (age % 18) / 18;
            item.position.copy(path.getPoint(progress));
            const tangent = path.getTangent(progress);
            item.rotation.y = Math.atan2(tangent.x, tangent.z);
          }
        });
      }
      moving.push((t) =>
        lamps.forEach(
          (lamp, k) => (lamp.visible = Math.floor(t / 1.5) % 10 === k),
        ),
      );
      return;
    }
    if (id === 2 && i === 1) {
      for (let j = 0; j < 3; j++) {
        const x = -43 + j * 9;
        for (let k = 0; k < 3; k++)
          rack(b, x + k * 2.4, 34, 17, 3.5, 1.91, false);
      }
      belt(b, -46, 45, 39, 45);
      belt(b, 39, 45, 39, 58);
      for (let x of [-12, 20]) {
        for (let side of [-1, 1])
          b(x, 2.06, 45 + side * 1.68, 0.64, 3.45, 0.47, blue);
        b(x, 3.89, 45, 2.26, 0.59, 3.84, paper);
      }
      for (let j = -6; j <= -1; j++) rack(b, j * 7, -21, 66, 4.22, 4.16, false);
      for (let x of [9, 41]) belt(b, x, -51, x, 13);
      for (let z of [-51, 13]) belt(b, 8, z, 42, z);
      for (let j = -2; j <= 3; j++) belt(b, 9, -22 + j * 8, 22, -22 + j * 8);
      for (let j = -3; j <= 3; j++) bench(b, j * 12, 55, j);
      return;
    }
    const columns = omni ? 3 : 7;
    for (let side of [-1, 1])
      for (let k = 0; k < columns; k++)
        for (let z of [-d * 0.26, d * 0.08])
          rack(
            b,
            side * (6.3 + (k * (l - 9)) / columns),
            z,
            d * 0.29,
            h - 0.94,
            omni ? 2.5 : 3.12,
            false,
          );
    for (let side of [-1, 1]) belt(b, side * 2, -f + 6, side * 2, f - 8);
    for (let j = 0; j < 3; j++)
      belt(b, -l + 4, f * 0.57 + j * 5, l - 4, f * 0.57 + j * 5);
    for (let j = -3; j <= 3; j++) if (j) bench(b, j * w * 0.13, f - 9, j);
  });
  return {
    plan,
    update(t) {
      for (const step of moving) step(t);
    },
  };
}
