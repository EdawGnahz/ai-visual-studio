function verseApparel(kit) {
  if (!kit.i) verseInbound(kit);
  else versePicking(kit);
  verseOutbound(kit);
}
function verseInbound({
  b,
  beam,
  belt,
  gate,
  dock,
  sign,
  tag,
  part,
  carton,
  person,
  motions,
  sides,
  white,
  steel,
  blue,
  navy,
  ink,
  gold,
  orange,
  paper,
  cyan,
}) {
  const lane = (d) => -38 + 16 * d,
    place = (s) => 56 - 6.7 * (s % 3),
    pallet = (s) => (s < 3 ? -1 : 1) * 3.2;
  const aisle = (a) => -50 + 22 * a,
    slot = (l) => -48 + 1.87 * (l.b * 2 + Number(l.code.includes("-R-")));
  function pad(x, z) {
    b(x, 0.03, z, 2.56, 0.047, 2.6, gold);
    b(x, 0.052, z, 2.4, 0.038, 2.44, navy);
    for (let s of sides) b(x + s * 0.76, 0.125, z, 0.27, 0.14, 1.91, blue);
    for (let k = -3; k <= 3; k++)
      b(x + k * 0.298, 0.23, z, 0.25, 0.1, 2.03, 0x4071db);
  }
  const pullers = [];
  for (let d = 0; d < 3; d++) {
    const x = lane(d);
    dock(x, 65, "RECEIVING   /   0" + (d + 1));
    belt(
      [
        [x, 0.98, 65],
        [x, 0.98, 35],
      ],
      steel,
      1.63,
      1,
      white,
    );
    gate(x, 1, 60, "D0" + (d + 1));
    person(x - 1.19, 61.05, Math.PI / 2);
    for (let k = -1; k <= 1; k++) pad(x + 3.25 * k, 25);
    for (let s = 0; s < 6; s++) pad(x + pallet(s), place(s));
    for (const side of sides) {
      const p = person(x + 1.42 * side, place(1), (-side * Math.PI) / 2);
      motions.push((t) => {
        let last, next;
        for (const c of cartons)
          if (c.lot.d === d && Math.sign(pallet(c.lot.s)) === side) {
            if (c.pick > t) {
              next = c;
              break;
            }
            last = c;
          }
        const pose = packerPose(d, Number(side > 0), last, next, t);
        p.g.position.z = place(0) + (pose.z - rows[0] - 0.42) * (-6.7 / 1.65);
        p.g.rotation.y = Math.PI - pose.yaw;
        stride(p, t * 6, pose.dist ? Math.sin(Math.PI * pose.travel) : 0);
      });
    }
    pullers.push(person(x, 30, 0));
  }
  for (let a = 0; a < 3; a++) {
    const center = aisle(a);
    b(-25, 0.02, center, 50, 0.025, 0.12, gold);
    for (let s of sides) {
      const z = center + s * 3.6;
      for (let l = 0; l < 5; l++) {
        const y = 0.22 + 1.21 * l;
        b(-26.5, y, z, 45.18, 0.12, 2.63, steel);
        for (let k of sides)
          b(-26.5, y, z + 1.32 * k, 45.21, 0.18, 0.14, orange);
      }
      for (let k = 0; k <= 12; k++) {
        const x = -48.935 + 3.74 * k;
        for (let r of sides) b(x, 3.14, z + 1.31 * r, 0.14, 6.21, 0.16, blue);
        for (let l = 0; l < 3; l++)
          beam(
            [x, 2 * l + 0.2, z - 1.31],
            [x, 2 * l + 2.2, z + 1.31],
            0.065,
            0.095,
            white,
          );
      }
      sign("A0" + (a + 1), -3.92, 5, z, 2, 0.6, Math.PI / 2);
    }
  }
  b(-30, 2.65, 13, 42, 5.3, 0.4, white);
  b(1, 2.65, 13, 7, 5.3, 0.4, white);
  for (let x of [-9, -2.5]) b(x, 2.74, 13, 0.32, 5.55, 0.72, gold);
  b(-5.75, 5.4, 13, 6.8, 0.64, 0.58, blue);
  sign("G1  /  VNA", -5.75, 5.4, 13.31, 4, 0.56);
  for (let x of [-2, 3.6]) b(x, 0.02, -26, 0.145, 0.025, 67, gold);
  function vehicle(x, z, rot, tall, y) {
    const dx = Math.sin(rot),
      dz = Math.cos(rot);
    const place = (a, h, v, w, r, d, tone) =>
      part(x + a * dz + v * dx, h, z - a * dx + v * dz, w, r, d, tone, rot);
    place(0, 0.63, -1.46, 1.58, 1.18, 1.87, tall ? orange : gold);
    place(0, 1.42, -1.66, 1.22, 0.6, 1.02, ink);
    place(0, 2.49, -1.47, 1.54, 0.12, 1.89, navy);
    for (let s of sides) {
      place(s * 0.64, 1.74, -2.22, 0.1, 1.46, 0.1, navy);
      place(
        s * 0.6,
        tall ? 3 : 1.71,
        -0.67,
        0.12,
        tall ? 5.86 : 3.18,
        0.18,
        ink,
      );
      for (let v of [-0.76, -2.09])
        place(s * 0.78, 0.37, v, 0.23, 0.67, 0.6, ink);
      place(s * 0.48, y - 0.045, 0.21, 0.15, 0.09, 1.88, steel);
    }
    place(0, y + 0.32, -0.61, 1.35, 0.69, 0.15, blue);
  }
  const route = new WeakMap();
  function paths(j) {
    if (!route.has(j)) {
      const x = lane(j.d),
        side = Math.sign(pallet(j.s)),
        at = x + ((j.st.x - dockX(j.d)) * 3.25) / 2.12,
        z = place(j.s);
      const jack = omniPath([
        [x + pallet(j.s), 0.29, z],
        [x + 5.75 * side, 0.29, z],
        [x + 5.75 * side, 0.29, 31],
        [at, 0.29, 31],
        [at, 0.29, 25],
      ]);
      const rc = omniPath([
        [at, 0.29, 25],
        [at, 0.29, 19],
        [-5.75, 0.29, 19],
        [-5.75, 0.29, 6],
      ]);
      const vna = omniPath([
        [-5.75, 0.29, 6],
        [0.5, 0.29, 6],
        [0.5, 0.29, aisle(j.loc.aisle)],
        [slot(j.loc), 0.29, aisle(j.loc.aisle)],
      ]);
      route.set(j, { jack, rc, vna });
    }
    return route.get(j);
  }
  motions.push((t) => {
    for (const { stored, loc } of stock.cells)
      if (stored != null) {
        const x = slot(loc),
          y = 0.41 + loc.l * 1.21,
          z = aisle(loc.aisle) + 3.6 * loc.side;
        part(x, y, z, 1.66, 0.17, 2.34, blue);
        part(x, y + 0.55, z, 1.51, 0.9, 2.17, paper);
        part(x, y + 0.56, z - 1.1 * loc.side, 0.54, 0.26, 0.027, white);
      }
    for (const p of pullers) p.g.visible = false;
    for (const j of lots) {
      if (j.born > t || j.vs <= t) continue;
      if (!(j.jp <= t)) {
        for (const c of j.items) {
          if (c.a > t) continue;
          const u = between(t, c.pick, c.put),
            z = place(j.s),
            x = lane(j.d);
          carton(
            "D" + (j.d + 1) + "-" + j.id + "-" + c.n,
            [
              x + u * (pallet(j.s) + ((c.n % 3) - 1) * 0.63),
              lerp(1, 0.29 + Math.floor(c.n / 6) * 0.48, u) +
                0.31 * Math.sin(u * Math.PI),
              lerp(64, z, between(t, c.a, c.pick)) +
                u * ((Math.floor(c.n / 3) % 2) - 0.5) * 0.78,
            ],
            u === 1 ? "码托完成" : "扫码分托",
            0.72,
          );
        }
        continue;
      }
      const { jack, rc, vna } = paths(j);
      let p, state;
      if (t < j.js) {
        const d = between(t, j.jp, j.js) * jack.length;
        p = jack.at(d);
        state = "液压车转运";
        const mover = pullers[j.d],
          q = jack.at(d + 1.65);
        mover.g.visible = true;
        mover.g.position.set(q[0], 0, q[2]);
        mover.g.rotation.y = Math.atan2(p[0] - q[0], p[2] - q[2]);
        stride(mover, t * 7, 0.82);
        tag("JACK " + (j.d + 1), p, state);
        part(p[0], 0.21, p[2], 1.91, 0.24, 1.68, orange);
        part(
          (p[0] + q[0]) * 0.5,
          0.59,
          (p[2] + q[2]) * 0.5,
          0.11,
          0.92,
          0.11,
          ink,
        );
      } else if (t < j.rp) {
        p = rc.at(0);
        state = "暂存";
      } else if (t < j.vp) {
        p = rc.at(between(t, j.rp, j.rs) * rc.length);
        state = t < j.rs ? "RC 穿门" : "库前交接";
      } else {
        p = vna.at(between(t, j.vp, j.vp + 3.5) * vna.length);
        p[1] += between(t, j.vp + 3.5, j.vp + 5) * j.loc.l * 1.21;
        p[2] += between(t, j.vp + 5, j.vs) * j.loc.side * 3.6;
        state = "高位上架";
      }
      tag("PLT " + j.id, p, state, 15);
      part(p[0], p[1] - 0.11, p[2], 1.98, 0.21, 1.98, blue);
      part(p[0], p[1] + 0.49, p[2], 1.88, 0.98, 1.59, paper);
      part(p[0], p[1] + 0.49, p[2] + 0.81, 0.48, 0.37, 0.036, white);
    }
    for (const tall of [false, true]) {
      const key = tall ? "vp" : "rp",
        task = jobs.findLast((j) => j[key] <= t);
      if (!task) continue;
      const a = t - task[key],
        next = !tall && a > 5.3 ? jobs.find((j) => j.rp > t) : null,
        route = tall ? paths(task).vna : paths(next || task).rc;
      const u = tall
        ? between(a, 0, 3.5) - between(a, 6.2, 9.6)
        : between(a, 0, 5.3) - between(a, 5.3, 9.4);
      const d = u * route.length,
        [x, , z] = route.at(d),
        [ax, , az] = route.at(d - 0.1),
        [bx, , bz] = route.at(d + 0.1);
      const y = tall
        ? 0.29 + task.loc.l * 1.21 * (between(a, 3.5, 5) - between(a, 6.2, 7.2))
        : 0.29;
      tag(
        tall ? "VNA 01" : "RC 01",
        [x, y + 0.87, z],
        tall ? "高位作业" : "库前转运",
        16,
        null,
        tall ? 1.57 : 0.55,
        0.34,
      );
      vehicle(x, z, Math.atan2(bx - ax, bz - az), tall, y);
      if (tall && a > 5 && a < 6.8) {
        const reach = (between(a, 5, 6.2) - between(a, 6.2, 6.8)) * 3.6;
        for (let s of sides)
          part(
            x + s * 0.53,
            y - 0.1,
            z + (task.loc.side * reach) / 2,
            0.17,
            0.13,
            1.6 + reach,
            steel,
          );
      }
    }
  });
  const track = (n) => {
    const q = loopAt(n);
    return [28 + (q.z - 2) * 2.75, 2, (q.x - 31) * 3.06];
  };
  belt(
    Array.from({ length: 193 }, (_, k) => track(k / 4)),
    navy,
    2.34,
    0,
  );
  for (const l of shipping.lanes) {
    const [x, y, z] = track(l.exit),
      end = l.live ? 7 : 49;
    belt(
      [
        [x, y, z],
        [end, 1, z],
      ],
      l.live ? steel : orange,
      1.55,
    );
    sign(l.id + (l.live ? "  LIVE" : "  PALLET"), end, 2.9, z, 3, 0.58);
    if (!l.live) {
      pad(end, z + 3);
      person(end, z + 1.62);
    }
  }
  motions.push((t) => {
    const tick = t / pitchTime;
    shipping.carriers.forEach((o, k) => {
      const [x, y, z] = track(tick - k),
        [u, , v] = track(tick - k + 0.05);
      tag(null);
      part(
        x,
        y + 0.08,
        z,
        2.17,
        0.16,
        2.86,
        k % 4 ? steel : blue,
        Math.atan2(u - x, v - z),
      );
      if (o)
        carton("CTN " + o.id, [x, y + 0.16, z], "环线 · " + o.lane.id, 1.38);
    });
    for (const l of shipping.lanes) {
      const [x, , z] = track(l.exit);
      for (const o of l.flow) {
        const u = between(tick, o.start, o.end);
        carton(
          "CTN " + o.item.id,
          [lerp(x, l.live ? 7 : 49, u), 2 - u, z],
          l.live ? "直装" : "码托",
          1.2,
        );
      }
      if (!l.live)
        for (let n = 0; n < l.count; n++)
          carton(
            null,
            [
              49 + ((n % 3) - 1) * 0.61,
              0.29 + 0.45 * Math.floor(n / 6),
              z + 3 + ((Math.floor(n / 3) % 2) - 0.5) * 0.74,
            ],
            "码托",
            0.69,
          );
    }
  });
}
