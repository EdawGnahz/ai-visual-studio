function dockPos(j) {
  return point(slotX(j.d, j.s), slotZ(j.s));
}
function smooth(u) {
  return u * u * (3 - 2 * u);
}
// Each waypoint is a cart centre and a tiller angle. Reverse the same approach
// when putting the forks under the next pallet.
function jackPose(j, u, loaded = true) {
  const a = dockPos(j),
    mid = dockX(j.d),
    side = j.s < 3 ? -1 : 1,
    edge = mid + side * 3.52,
    sideAngle = side < 0 ? -Math.PI : 0;
  const poses = [
    [a.x, a.z, sideAngle],
    [mid + side * 2.62, a.z, lerp(sideAngle, -Math.PI / 2, 0.52)],
    [edge, a.z + 0.68, -Math.PI / 2],
    [edge, 1.2, -Math.PI / 2],
    [edge, 2.3, side < 0 ? 0 : -Math.PI],
    [loaded ? j.st.x : mid, 2.3, side < 0 ? 0 : -Math.PI],
    [loaded ? j.st.x : mid, 2.3, Math.PI / 2 + (side < 0 ? 0 : -2 * Math.PI)],
    [
      loaded ? j.st.x : mid,
      loaded ? j.st.z : 2.3,
      Math.PI / 2 + (side < 0 ? 0 : -2 * Math.PI),
    ],
  ];
  const stops = loaded
    ? [0, 0.055, 0.125, 0.55, 0.64, 0.76, 0.86, 1]
    : [0, 0.07, 0.16, 0.63, 0.74, 0.9, 1];
  let i = 1;
  while (i < stops.length - 1 && u > stops[i]) i++;
  const v = between(u, stops[i - 1], stops[i]);
  const [x, z, rot] = poses[i - 1].map((n, k) =>
    lerp(n, poses[i][k], k === 2 ? smooth(v) : v),
  );
  return { x, z, y: 0.13, rot };
}
function idleJack(d, last, next, t) {
  const mid = dockX(d);
  if (next && t >= next.jp - 4.8)
    return jackPose(next, between(next.jp - t, 0, 4.8), false);
  if (!last) return { x: mid, z: 2.3, y: 0.13, rot: Math.PI / 2 };
  const u = between(t, last.js, last.js + 2.5);
  return {
    x: lerp(last.st.x, mid, smooth(between(u, 0.6, 1))),
    z: lerp(last.st.z, 2.3, smooth(between(u, 0, 0.6))),
    y: 0.13,
    rot: Math.PI / 2,
  };
}
function packerPose(d, side, last, next, t) {
  const sign = side ? 1 : -1,
    z = slotZ(last?.lot.s ?? next?.lot.s ?? 1),
    dest = next ? slotZ(next.lot.s) : z,
    travel = next ? between(t, next.pick - 2.54, next.pick) : 0,
    reach = last
      ? smooth(between(t, last.pick, last.put)) *
        (1 - smooth(between(t, last.put, last.put + 0.46)))
      : 0;
  const heading = -sign * (reach + 0.5) * Math.PI;
  const turn =
    dest === z
      ? 0
      : smooth(between(travel, 0, 0.17)) *
        (1 - smooth(between(travel, 0.83, 1)));
  const facing = dest > z ? 0 : -sign * Math.PI;
  return {
    x: dockX(d) + sign * (0.98 + 0.1 * reach),
    z: lerp(z, dest, smooth(travel)) + 0.42,
    yaw: lerp(heading, facing, turn),
    travel,
    reach,
    dist: Math.abs(dest - z),
  };
}
function rcRoute(j) {
  return [
    j.st,
    point(j.st.x, 9),
    point(0, 10),
    point(0, wallZ - 2),
    point(0, wallZ + 1),
    point(0, handoff),
  ];
}
function approach(j, u) {
  const v = j.loc,
    pts = [
      point(0, handoff),
      point(crossX, handoff),
      point(crossX, v.az),
      point(v.x, v.az),
    ];
  const lengths = [-crossX, v.az - handoff, v.x - crossX];
  let left = clamp(u) * lengths.reduce((a, b) => a + b, 0);
  for (let k = 0; k < 3; k++) {
    if (left <= lengths[k] || k === 2)
      return path([pts[k], pts[k + 1]], left / lengths[k]);
    left -= lengths[k];
  }
}
function lifted(j, t) {
  const loc = j.loc,
    age = t - j.vp,
    track = approach(j, between(age, 0.4, 2.8)),
    up = between(age, 2.8, 4.6),
    extend = between(age, 4.6, 5.9),
    down = between(age, 5.9, 6.2);
  return point(
    track.x,
    track.z + 2.1 * loc.side * extend,
    lerp(0.24, loc.y + 0.12, up) - 0.12 * down,
  );
}
function position(j, t) {
  if (j.jp === undefined || t < j.jp) return dockPos(j);
  if (t < j.js) return jackPose(j, between(t, j.jp, j.js));
  if (t < j.rp) return j.st;
  if (t < j.rs) return path(rcRoute(j), between(t, j.rp, j.rs));
  if (t < j.vp) return point(0, handoff);
  return lifted(j, t);
}
