function dockPos(j) {
  return point(slotX(j.d, j.s), slotZ(j.s));
}
function jackRoute(j) {
  let a = dockPos(j),
    edge = dockX(j.d) + (j.s < 3 ? -3 : 3);
  return [a, point(edge, a.z), point(edge, j.st.z), j.st];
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
  if (t < j.js) return path(jackRoute(j), between(t, j.jp, j.js));
  if (t < j.rp) return j.st;
  if (t < j.rs) return path(rcRoute(j), between(t, j.rp, j.rs));
  if (t < j.vp) return point(0, handoff);
  return lifted(j, t);
}
