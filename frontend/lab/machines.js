function serialArm(x, z, sensor = false) {
  const g = group();
  const base = [x, 0.92, z];
  drum(g, [x, 0.25, z], 0.52, 0.48, navy);
  drum(g, [x, 0.59, z], 0.37, 0.22, teal);
  drum(g, [x, 0.8, z], 0.31, 0.29, shell);
  ball(g, base, 0.29, navy);
  const upper = drum(g, base, 0.18, 1, shell),
    lower = drum(g, base, 0.15, 1, shell),
    elbow = ball(g, base, 0.247, slate),
    wrist = ball(g, base, 0.175, navy);
  const elbowHub = drum(g, base, 0.132, 0.52, teal);
  elbowHub.rotation.z = Math.PI / 2;
  const wire = drum(g, base, 0.05, 1, slate);
  const head = group(g);
  if (sensor) {
    block(head, 0, 0, 0, 0.48, 0.32, 0.36, navy);
    block(head, 0, 0.168, 0, 0.43, 0.03, 0.27, teal);
    for (const a of [-1, 1])
      block(head, a * 0.19, 0, 0.194, 0.065, 0.25, 0.038, shell);
    for (const [r, h, c] of [
      [0.14, 0.2, edge],
      [0.114, 0.255, rubber],
      [0.076, 0.278, aqua],
    ])
      drum(head, [0, 0, h], r, 0.08, c).rotation.x = Math.PI / 2;
  } else {
    drum(head, [0, 0.25, 0], 0.095, 0.37, metal);
    block(head, 0, 0.098, 0, 0.73, 0.075, 0.45, amber);
    for (const i of [-1, 1])
      for (const j of [-1, 1])
        drum(head, [i * 0.267, 0.042, j * 0.148], 0.061, 0.08, rubber);
  }

  const reach = sensor ? 2.07 : 1.99;
  return (p, look) => {
    head.position.set(...p);
    // Only lookAt takes a world target. The entire arm solves in its parent's frame.
    if (look) head.lookAt(g.localToWorld(new THREE.Vector3(...look)));
    const tip = look
      ? new THREE.Vector3(0, 0, -0.27)
          .applyQuaternion(head.quaternion)
          .add(head.position)
          .toArray()
      : [p[0], p[1] + 0.43, p[2]];
    const direction = new THREE.Vector3(...tip).sub(new THREE.Vector3(...base));
    const length = direction.length();
    direction.normalize();
    const lift = new THREE.Vector3(0, 1, 0).addScaledVector(
      direction,
      -direction.y,
    );
    if (lift.length() < 0.07) lift.set(0, 0, -1);
    const joint = new THREE.Vector3(...mix(base, tip, 0.5))
      .addScaledVector(
        lift.normalize(),
        Math.sqrt(Math.max(0, reach ** 2 - length ** 2 / 4)),
      )
      .toArray();
    elbow.position.set(...joint);
    elbowHub.position.set(...joint);
    wrist.position.set(...tip);
    span(upper, base, joint, 0.187);
    span(lower, joint, tip, 0.141);
    span(
      wire,
      [joint[0] + 0.155, joint[1], joint[2]],
      [tip[0] + 0.155, tip[1], tip[2]],
      0.04,
    );
  };
}
const stackArm = serialArm(-7.61, -5.45),
  unstackArm = serialArm(-4.48, -2.62);
const inspectArm = serialArm(6, -5.95, true);
function armCycle(t, inbound) {
  const n = inbound ? Math.floor(t) - 1 : flip(Math.floor(t) - 5);
  const u = t % 1;
  const up = (p) => [p[0], p[1] + 0.69, p[2]];
  const p = inbound ? loadStart : stack(n),
    q = inbound ? stack(n) : loadEnd;
  if (u < 0.74) return up(carry(p, q, u / 0.74, 2.08));
  return up(
    carry(
      q,
      inbound ? loadStart : stack(flip(Math.floor(t) - 4)),
      (u - 0.74) / 0.26,
      2.38,
    ),
  );
}
const scanPoses = [
  [6.02, 3.36, -3.98],
  [4.59, 2.05, -3.19],
  [6, 1.77, -2.29],
  [7.41, 2.05, -3.19],
];
const scanAt = [0.2, 0.39, 0.58, 0.77],
  scanNames = ["顶面", "左前", "正面", "右前"];
const aim = [6, 1.16, -4];
function cameraPoint(u) {
  const keys = [[0, [6, 3.4, -4]]];
  scanAt.forEach((v, i) => {
    keys.push([v - 0.049, scanPoses[i]], [v + 0.049, scanPoses[i]]);
  });
  keys.push([1, [6, 3.4, -4]]);
  return keyPath(u, keys);
}
function stacker(right) {
  const x = right ? 14.65 : 11.55,
    g = group(),
    platform = group(g),
    fork = group(platform);
  block(g, 0, 0.33, 0, 1.18, 0.26, 1.48, slate);
  for (const a of [-1, 1]) block(g, 0, 2.33, a * 0.68, 0.22, 4.14, 0.15, amber);
  block(g, 0, 4.4, 0, 0.45, 0.16, 1.59, slate);
  block(platform, 0, -0.155, 0, 1.03, 0.19, 1.37, blue);
  for (let a of [-1, 1])
    block(fork, 0, -0.035, a * 0.245, 0.91, 0.065, 0.12, metal);
  return (t) => {
    const k = Math.floor(t) - (right ? 14 : 8),
      n = flip(k),
      u = t % 1,
      r = shelf(n),
      v = shelf(flip(k + 1));
    let q;
    if (right)
      q = keyPath(u, [
        [0, [x, r[1], r[2]]],
        [0.17, [x, r[1], r[2]]],
        [0.6, [x, 1, 3.7]],
        [0.78, [x, 1, 3.7]],
        [1, [x, v[1], v[2]]],
      ]);
    else
      q = keyPath(u, [
        [0, [x, 1, -4]],
        [0.2, [x, 1, -4]],
        [0.61, [x, r[1], r[2]]],
        [0.82, [x, r[1], r[2]]],
        [1, [x, 1, -4]],
      ]);
    g.position.set(x, 0, q[2]);
    platform.position.y = q[1];
    fork.position.x = reject(n)
      ? 0
      : right
        ? -1.55 * (1 - sCurve(u / 0.17))
        : 1.55 * sCurve((u - 0.61) / 0.13) * (1 - sCurve((u - 0.74) / 0.16));
  };
}
const storeMove = stacker(false),
  takeMove = stacker(true);
const refill = group(),
  tray = group(refill);
block(refill, 0, 0.58, 0, 1.32, 0.43, 0.91, teal);
block(tray, 0, 0.902, 0, 1.13, 0.15, 1.04, metal);
for (const s of [-1, 1])
  block(refill, 0.45 * s, 0.63, 0.47, 0.14, 0.069, 0.03, aqua);
function driveRefill(t) {
  const u = t % 1,
    n = flip(Math.floor(t) - 15),
    x = shoe(n) ? 0 : -6;
  const p = keyPath(u, [
    [0, [12.8, 1, 3.7]],
    [0.16, [11.6, 1, 0.45]],
    [0.65, [x, 1, 0.45]],
    [0.75, [x, 0.98, 1.46]],
    [0.82, [x, 1, 0.45]],
    [0.96, [11.6, 1, 0.45]],
    [1, [12.8, 1, 3.7]],
  ]);
  refill.position.set(p[0], 0, p[2]);
}
function android(x, accent) {
  const base = group(),
    body = group(base),
    head = group(body, 0, 1.641, 0);
  block(body, 0, 0.95, 0, 0.395, 0.22, 0.265, navy);
  ball(body, [0, 1.089, 0], [0.2, 0.2, 0.137], rubber);
  ball(body, [0, 1.316, 0], [0.315, 0.268, 0.195], shell);
  block(body, 0, 1.326, 0.184, 0.233, 0.104, 0.033, navy);
  block(body, 0, 1.327, 0.204, 0.141, 0.023, 0.015, aqua);
  block(body, 0, 1.317, -0.171, 0.276, 0.275, 0.119, slate);
  block(body, 0, 1.33, -0.237, 0.134, 0.027, 0.023, accent);
  drum(body, [0, 1.535, 0], 0.085, 0.165, navy);
  ball(head, [0, 0.061, 0], [0.199, 0.213, 0.177], shell);
  ball(head, [0, 0.062, 0.102], [0.184, 0.124, 0.114], rubber);
  for (let s of [-1, 1]) {
    ball(head, [s * 0.071, 0.067, 0.206], [0.024, 0.019, 0.012], aqua);
    ball(head, [s * 0.181, 0.079, 0], [0.038, 0.078, 0.071], accent);
  }
  const limbs = [-1, 1].map((s) => {
    const shoulder = [s * 0.306, 1.398, 0],
      hipPoint = [s * 0.135, 0.916, 0];
    ball(body, shoulder, 0.104, accent);
    const arm = drum(body, shoulder, 0.08, 0.31, shell),
      fore = drum(body, shoulder, 0.075, 0.31, shell);
    const hand = block(body, 0, 0, 0, 0.081, 0.134, 0.183, rubber),
      elbow = ball(body, shoulder, 0.083, navy);
    const thigh = drum(body, hipPoint, 0.092, 0.39, shell),
      shin = drum(body, hipPoint, 0.083, 0.4, shell),
      knee = ball(body, hipPoint, 0.092, navy),
      boot = block(body, 0, 0, 0, 0.179, 0.13, 0.316, rubber);
    return (a, u, active) => {
      const stride = Math.sin(Math.PI * clamp((u - 0.19) / 0.62)),
        swing = stride * Math.sin(u * 22) * s;
      const h = [s * 0.14, 0.147 + Math.max(0, swing) * 0.14, 0.22 * swing],
        j = [
          s * 0.149,
          0.536 + 0.105 * Math.max(swing, 0),
          0.108 + 0.11 * swing,
        ];
      boot.position.set(h[0], h[1] - 0.043, h[2] + 0.035);
      knee.position.set(...j);
      span(thigh, hipPoint, j, 0.102);
      span(shin, j, h, 0.085);
      const reach = active ? 1 - sCurve((u - 0.86) / 0.14) : 0.06;
      const grip = mix(
        [s * 0.347, 0.852, 0.155],
        [
          s * (x ? 0.362 : 0.457),
          1.128 + 0.17 * Math.sin(Math.PI * clamp(u / 0.88)),
          0.68,
        ],
        reach,
      );
      const e = [s * 0.394, 1.069 + 0.14 * reach, 0.105 + 0.19 * reach];
      elbow.position.set(...e);
      hand.position.set(...grip);
      span(arm, shoulder, e, 0.083);
      span(fore, e, grip, 0.073);
    };
  });
  return (t) => {
    const k = Math.floor(t),
      u = t - k,
      n = flip(k - 18),
      active = shoe(n) === (x === 0) && !reject(n);
    const prev = flip(k - 19),
      back = shoe(prev) === (x === 0) && !reject(prev);
    const age = active ? u : back ? 1 - u : 0;
    const z = 3.91 + 2.26 * sCurve((age - 0.19) / 0.62);
    base.position.set(x, 0, z);
    body.rotation.y = active ? personYaw(u) : Math.PI;
    head.rotation.x = 0.13 + 0.11 * Math.cos(u * 6.28);
    limbs.forEach((f) => f(0, age, active));
  };
}
const shoeBot = android(0, teal),
  wearBot = android(-6, blue);
function machinery(t) {
  const u = t % 1;
  stackArm(armCycle(t, true));
  unstackArm(armCycle(t, false));
  cutter.position.x =
    -0.53 + 1.06 * sCurve((u - 0.29) / 0.32) - 1.06 * sCurve((u - 0.8) / 0.2);
  cutter.position.y =
    0.36 * (1 - sCurve((u - 0.19) / 0.12) + sCurve((u - 0.6) / 0.11));
  inspectArm(cameraPoint(u), aim);
  storeMove(t);
  takeMove(t);
  driveRefill(t);
  shoeBot(t);
  wearBot(t);
}
