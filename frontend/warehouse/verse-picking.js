// Both sides of the mezzanine handoff use the same box number and carrier tick.
function verseOutbound({
  i,
  b,
  beam,
  belt,
  gate,
  sign,
  bench,
  person,
  carton,
  motions,
  sides,
  white,
  steel,
  blue,
  orange,
  gold,
  navy,
  paper,
}) {
  if (i === 2) return;
  let supply, label, split, down;
  if (!i) {
    down = belt(
      [
        [39, 6, 24],
        [39, 2, -28],
        [39, 2, -41],
        [28, 2, -41],
        [28, 2, -36.72],
      ],
      orange,
      1.59,
      3.1,
    );
    gate(28, 2, -39.35, "RFID   /   01");
  } else {
    for (let k = 0; k < 6; k++) {
      const x = -46 + 3.4 * k;
      for (let s of sides) {
        for (let m = 0; m <= 5; m++)
          b(x + s * 1.42, 1.86, 26 + m * 3, 0.105, 3.69, 0.11, blue);
        for (let j = 0; j < 2; j++)
          beam(
            [x + s * 1.42, 1.54 + 1.75 * j, 26],
            [x + s * 1.42, 1.01 + 1.75 * j, 41],
            0.13,
            0.15,
            orange,
          );
      }
      for (let j = 0; j < 2; j++)
        for (let m = 0; m < 50; m++)
          b(
            x,
            1.55 + 1.75 * j - 0.0106 * m,
            26 + 0.3 * m,
            2.8,
            0.082,
            0.15,
            white,
          );
      for (let j = 0; j < 2; j++)
        for (let m = 0; m < 5; m++) {
          if ((j + m + k) % 4 === 2) continue;
          b(x, 2.14 + 1.75 * j - 0.1 * m, 27 + 3 * m, 2.43, 1.07, 2.59, paper);
          b(
            x,
            2.14 + 1.75 * j - 0.1 * m,
            28.31 + 3 * m,
            0.7,
            0.39,
            0.05,
            white,
          );
        }
      person(x, 42, 0);
    }
    for (let k = 0; k <= 11; k++) {
      const x = k * 8 - 47;
      b(x, 0.58, 22, 0.084, 1.1, 0.09, gold);
      b(x, 0.55, 62, 0.084, 1.1, 0.09, gold);
    }
    for (let z of [22, 62])
      for (let h of [0.65, 1.11]) b(-3, h, z, 88, 0.071, 0.079, gold);
    supply = belt(
      [
        [-46, 1, 45],
        [-21, 1, 45],
      ],
      navy,
    );
    label = belt(
      [
        [-21, 1, 45],
        [39, 1, 45],
        [39, 0.28, 24],
      ],
      orange,
      1.46,
      3.7,
    );
    split = belt(
      [
        [-21, 1, 45],
        [-13, 1, 55],
        [15, 1, 55],
      ],
      navy,
    );
    gate(-10, 1, 45, "AUTO LABEL", true);
    gate(17, 1, 45, "VERIFY", true);
    for (let j = 0; j < 4; j++) bench(2 + j * 5, 56.58, "SPLIT 0" + (j + 1));
    b(-10, 2.03, 45, 0.63, 0.55, 0.72, steel);
    b(-10, 1.78, 45, 0.86, 0.13, 0.92, blue);
  }
  motions.push((t) => {
    const tick =
      outbound.clock +
      (outbound.blocked ? 0 : clamp(t / pitchTime - shipping.tick));
    for (const load of outbound.loads)
      for (const o of load.boxes) {
        const age = tick - load.start - o.n;
        if (
          age < 28 ||
          age >= 64 ||
          (o.loose && age >= 52) ||
          Boolean(i) !== age < 56
        )
          continue;
        let p, state;
        if (age < 42) {
          p = supply.at((supply.length * (age - 28)) / 14);
          state = "流利架供箱";
        } else if (o.loose) {
          p = split.at((split.length * (age - 42)) / 10);
          state = "分拆";
        } else if (age < 56) {
          p = label.at(
            age < 45
              ? ((age - 42) * 11) / 3
              : 11 + ((age - 45) * (label.length - 11)) / 11,
          );
          state = age < 45 ? "整箱贴标" : "跨层输送";
        } else {
          p = down.at(
            age < 63
              ? ((down.length - 2.63) * (age - 56)) / 7
              : down.length - 2.63 * (64 - age),
          );
          state = "RFID 交接";
        }
        carton("CTN " + o.number, p, state, 1);
      }
  });
}
function versePicking({
  i,
  b,
  belt,
  gate,
  bench,
  sign,
  tag,
  part,
  motions,
  white,
  blue,
  navy,
  ink,
  steel,
  orange,
  green,
}) {
  const f = i - 1,
    center = (k) => -41 + 11 * k,
    lines = [],
    exits = [];
  const cells = apparel.inventory.cells.filter((c) => c.floor === f);
  for (const c of cells) {
    const x = center(c.bench) + 2.14 * (c.size - 1.5),
      y = 0.37 + c.color * 0.82;
    sign(c.sku, x, y + 0.115, 6.959, 0.646, 0.178, 0, "#274265");
  }
  for (let k = 0; k < 4; k++) {
    const x = center(k);
    for (let n = 0; n < 9; n++) {
      const z = 6 - n * 7.35;
      for (let l = 0; l < 4; l++) {
        b(x, 0.29 + l * 0.82, z, 8.69, 0.099, 1.9, white);
        if (n)
          for (let m = -3; m <= 3; m++) {
            b(
              x + m * 1.19,
              0.64 + l * 0.82,
              z,
              1.08,
              0.56,
              1.55,
              (m + n + k + l) % 3 ? steel : blue,
            );
            b(
              x + m * 1.19,
              0.64 + l * 0.82,
              z + 0.79,
              0.49,
              0.21,
              0.055,
              white,
            );
          }
      }
      for (let m = -2; m <= 2; m++)
        b(x + m * 2.16, 1.78, z, 0.09, 3.43, 1.92, white);
      b(x, 3.5, z, 8.69, 0.14, 1.98, white);
    }
    bench(x, 15, "W0" + (k + 1) + "   /   " + (i + 1) + "F");
    sign("PICK  0" + (k + 1), x, 3.92, 7, 4, 0.71);
    lines.push(
      belt(
        [
          [x + 2.78, 1, 14],
          [x + 2.78, 1, 18],
          [6, 1, 18],
        ],
        navy,
        1.22,
      ),
    );
  }
  let ring, merge;
  if (!f) {
    merge = belt(
      [
        [6, 1, 18],
        [13, 1, 18],
        [13, 1, 9],
      ],
      orange,
    );
    ring = belt(
      [
        [13, 1, 9],
        [13, 1, -54],
        [37, 1, -54],
        [37, 1, 9],
        [13, 1, 9],
      ],
      navy,
      2.03,
      8,
    );
    for (let k = 0; k < 6; k++) {
      const z = -40 + k * 8;
      exits.push(
        belt(
          [
            [37, 1, z],
            [48, 1, z],
          ],
          orange,
        ),
      );
      bench(47, z + 1.48, "SORT  0" + (k + 1));
    }
    gate(13, 1, -2, "INDUCT");
  } else {
    merge = belt(
      [
        [6, 1, 18],
        [32, 1, 18],
        [32, 1, 53],
        [4, 0.3, 53],
      ],
      orange,
      1.47,
      4,
    );
    gate(24, 1, 18, "TO  2F", true);
    for (let k = 0; k < 6; k++)
      belt(
        [
          [7, 1, -48 + k * 9],
          [32, 1, -48 + k * 9],
          [32, 1, 18],
        ],
        navy,
        1.4,
        3,
      );
    for (let k = 0; k < 8; k++) bench(-44 + k * 5, 42, "PREP  0" + (k + 1));
  }
  const drops = exits.map((_, k) => {
    // The far side of the loop runs north to south past six outlets.
    let lo = ring.length * 0.5,
      hi = ring.length * 0.92;
    for (let step = 0; step < 18; step++) {
      const d = (lo + hi) / 2;
      if (ring.at(d)[2] < -40 + k * 8) lo = d;
      else hi = d;
    }
    return hi;
  });
  motions.push((t) => {
    const tick = t / pitchTime;
    for (const c of cells) {
      const x = center(c.bench) + 2.14 * (c.size - 1.5),
        y = 0.37 + c.color * 0.82;
      tag(
        c.slot,
        [x, y + 0.23, 6.75],
        c.sku + " · 可拣 " + apparel.inventory.available(c) + " 件",
        6,
        null,
        0.12,
        0.29,
      );
      for (let n = 0; n < c.face; n++) {
        part(
          x + 0.03 * Math.sin(n + c.i),
          y + 0.055 + n * 0.1,
          6.36,
          1.59,
          0.091,
          0.9,
          garmentPaint[c.color],
        );
        part(x + 0.48, y + 0.055 + n * 0.1, 6.817, 0.21, 0.044, 0.02, white);
      }
      part(x, y + 0.12, 6.92, 0.66, 0.2, 0.057, white);
      part(x + 0.67, y + 0.12, 6.92, 0.14, 0.14, 0.051, c.held ? green : steel);
    }
    if (ring)
      for (let k = 0; k < 88; k++) {
        const d = (((tick + k) * ring.length) / 88) % ring.length;
        const [x, y, z] = ring.at(d),
          [u, , v] = ring.at(d + 0.08);
        tag(null);
        part(
          x,
          y + 0.074,
          z,
          1.89,
          0.14,
          1.58,
          k % 4 ? steel : blue,
          Math.atan2(u - x, v - z),
        );
      }
    for (const o of apparel.active) {
      const a = tick - o.start,
        s = tick - o.induct;
      if (a < 3 || (f && (!o.floor || s >= 0)) || (!f && o.floor && s < 0))
        continue;
      const line = lines[o.bench];
      let p, state;
      if (a < 12) {
        p = [
          center(o.bench) + 2.78 * between(a, 8, 12),
          1.14,
          lerp(7, 14, between(a, 3, 9)),
        ];
        state = "工位拣选";
      } else if (a < 29) {
        p = line.at((line.length * (a - 12)) / 17);
        state = "工作台出件";
      } else if (s < 0) {
        p = merge.at((merge.length * (a - 29)) / 18);
        state = "单件合流";
      } else {
        const at = 38 - 2 * o.lane,
          exit = exits[5 - o.lane];
        if (s < at) {
          p = ring.at((drops[5 - o.lane] * s) / at);
          state = "衣物分拣";
        } else {
          p = exit.at((exit.length * (s - at)) / (66 - at));
          state = "分流复核";
        }
      }
      const [x, y, z] = p;
      tag(o.id, [x, y + 0.3, z], o.cell.sku + " · " + state, 10);
      part(x, y + 0.23, z, 0.62, 0.17, 0.84, garmentPaint[o.cell.color]);
      part(x, y + 0.24, z - 0.19, 1.05, 0.16, 0.33, garmentPaint[o.cell.color]);
      part(x, y + 0.33, z - 0.32, 0.22, 0.012, 0.15, white);
      part(x + 0.22, y + 0.34, z, 0.29, 0.03, 0.22, white);
    }
  });
}
