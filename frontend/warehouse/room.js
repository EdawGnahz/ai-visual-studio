// D is an architectural neighbour. Only the camera and renderer belong to the campus.
const labRoom = ((campus) => {
  const room = new THREE.Group();
  room.position.set(5, 0, 58);
  campus.add(room);
  const scene = new THREE.Group();
  room.add(scene);
  /*LAB_TOOLS*/
  const facade = group(room),
    roof = group(room),
    front = group(room),
    rear = group(room);
  const sides = [-1, 1].map(() => group(room));
  const glass = "#46768c";
  block(facade, -3, -0.54, 0, 40.6, 0.86, 21.6, navy);
  block(facade, -3, -0.07, 0, 40.5, 0.1, 21.5, edge);
  for (const [i, s] of [-1, 1].entries()) {
    const x = -3 + s * 20.1,
      wall = sides[i];
    block(wall, x, 2.7, 0, 0.22, 5.4, 21.3, shell);
    block(wall, x, 5.2, 0, 0.32, 0.45, 21.4, navy);
    for (let z = -9; z < 11; z += 3) {
      block(wall, x + s * 0.115, 3.6, z, 0.05, 1.8, 2.91, glass);
      block(wall, x - s * 0.14, 2.48, z, 0.2, 5, 0.17, edge);
    }
  }
  for (const [g, s] of [
    [rear, -1],
    [front, 1],
  ]) {
    block(g, -3, 2.7, 10.61 * s, 40, 5.4, 0.21, shell);
    block(g, -3, 5.12, 10.61 * s, 40.4, 0.6, 0.31, navy);
    block(g, -3, 4.72, 10.61 * s, 40.4, 0.13, 0.32, aqua);
    for (let i = 0; i < 10; i++) {
      const x = -21 + 4 * i;
      block(g, x, 3.5, 10.74 * s, 3.93, 1.78, 0.08, glass);
      block(g, x, 3.44, 10.79 * s, 0.08, 1.8, 0.06, metal);
      block(g, x, 3.7, 10.46 * s, 3.84, 1.44, 0.12, "#bcdae7");
      block(g, x, 4.4, 10.28 * s, 3.53, 0.055, 0.36, "#f9ffff");
      block(g, x - 2, 2.46, 10.36 * s, 0.2, 4.97, 0.24, edge);
    }
  }
  tag(rear, "D    /    ROBOTICS   LAB", -3, 3.24, -10.16, 12, 2.2, navy, false);
  tag(rear, "INBOUND", -14, 2.3, -10.3, 4.4, 1, teal, false);
  tag(rear, "VISION   QC", 6, 2.3, -10.3, 4.4, 1, blue, false);
  // Independent pedestrian entrance on the outer facade, facing away from A.
  block(front, 7, 1.6, 10.87, 5, 3.24, 0.26, navy);
  for (const s of [-1, 1]) {
    block(front, 7 + s * 1.15, 1.42, 11.02, 2.18, 2.76, 0.06, glass);
    block(front, 7 + s * 0.17, 1.34, 11.1, 0.07, 0.94, 0.1, shell);
    block(front, 7 + s * 2.92, 1.7, 11.14, 0.16, 3.4, 0.16, teal);
  }
  block(front, 7, 3.4, 11.71, 6.66, 0.24, 2.38, navy);
  block(front, 7, 3.35, 12.93, 6.63, 0.1, 0.07, aqua);
  block(front, 7, -0.07, 11.83, 6.9, 0.14, 2.58, slate);
  tag(front, "D    /    ROBOTICS LAB", -6, 1.47, 10.78, 12, 1.92, navy, false);
  block(roof, -3, 5.51, 0, 40.55, 0.24, 21.56, "#dae7ee");
  for (let z = -10; z <= 10; z += 1)
    block(roof, -3, 5.65, z, 40.4, 0.05, 0.065, edge);
  for (const z of [-6.9, 6.9]) {
    block(roof, -5, 5.82, z, 31, 0.37, 3.25, shell);
    for (let k = 0; k < 10; k++)
      block(roof, -18.6 + k * 3.02, 6.02, z, 2.9, 0.08, 2.84, glass);
  }
  for (const z of [-6, 0, 6]) {
    block(roof, 13.5, 6.13, z, 3.71, 1.12, 3.7, shell);
    drum(roof, [13.5, 6.69, z], 1.45, 0.08, slate);
    for (let k = 0; k < 5; k++)
      block(roof, 13.5, 6.76, z, 2.61, 0.05, 0.18, edge).rotation.y =
        (k * Math.PI) / 5;
  }
  tag(roof, "D   /   ROBOT LAB", -5, 5.74, 0, 23, 6, navy);
  for (const part of [facade, front, rear, roof, ...sides]) batch(part);

  const studio = new THREE.Scene();
  const light = new THREE.DirectionalLight(0xfff8ec, 2.2);
  light.target.position.copy(room.position);
  light.position.copy(room.position).add(new THREE.Vector3(-15, 32, 14));
  light.castShadow = true;
  Object.assign(light.shadow.camera, {
    left: -27,
    right: 27,
    top: 24,
    bottom: -24,
    near: 1,
    far: 90,
  });
  light.shadow.mapSize.set(2048, 2048);
  light.shadow.normalBias = 0.019;
  light.shadow.bias = -0.00018;
  studio.add(
    light,
    light.target,
    new THREE.HemisphereLight(0xf4faff, 0xc6d4e2, 1.86),
  );

  function equip() {
    /*LAB_INTERIOR*/
    return { goods, machinery, stations, inspection };
  }

  let equipment,
    station = 0,
    closed = true,
    playing = true,
    rate = 1;
  let tick = 37.36,
    epoch = performance.now();
  function sample(ms) {
    if (playing) tick += (Math.max(0, ms - epoch) * rate) / (1000 * beat);
    epoch = ms;
    return tick;
  }
  const tabs = [];
  function activate(i) {
    station = i;
    closed = i === -1;
    $("roomInspection").hidden = closed;
    tabs.forEach((b, k) => b.setAttribute("aria-pressed", k === i + 1));
    $("roomCaption").textContent = closed
      ? "入口面向园区外侧 · 四面独立围墙"
      : equipment.stations[i][1];
  }
  function focus(i) {
    activate(i);
    if (closed)
      return moveTo({
        x: 3,
        y: 1,
        z: 55,
        size: 19,
        width: 27,
        angle: -19,
        tilt: 31,
      });
    if (i === 0) return moveTo(shot(16));
    const [, , x, y, z, size, width, a, b] = equipment.stations[i];
    moveTo({
      x: x + room.position.x,
      y,
      z: z + room.position.z,
      size,
      width,
      angle: (a * 180) / Math.PI,
      tilt: (b * 180) / Math.PI,
    });
  }
  function select(active) {
    document.body.classList.toggle("inLab", active);
    $("roomUI").hidden = !active;
    if (!active) return;
    if (!equipment) {
      equipment = equip();
      ["房间外观", ...equipment.stations.map(([s]) => s)].forEach(
        (label, i) => {
          tabs.push(btn("roomTabs", label, () => focus(i - 1)));
        },
      );
    }
    activate(0);
  }
  let lastSecond;
  function readout(t) {
    const s = Math.floor(t * beat);
    if (lastSecond === s) return;
    lastSecond = s;
    const { received, held, loaded } = totals(t);
    $("roomClock").textContent = [Math.floor(s / 60), s % 60]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
    $("roomStatus").textContent = playing ? "实验室运行中" : "实验室已暂停";
    $("roomTotals").textContent =
      "收货 " + received + "　复核 " + held + "　装车 " + loaded;
    $("roomUnit").textContent = labId(flip(Math.floor(t) - 7)) + "　视觉质检";
  }
  $("roomPause").onclick = () => {
    sample(performance.now());
    playing = !playing;
    lastSecond = null;
    $("roomPause").textContent = playing ? "暂停实验" : "继续实验";
    readout(tick);
    paintCamera();
  };
  $("roomRate").onchange = (event) => {
    sample(performance.now());
    rate = Number(event.target.value);
  };
  $("roomReturn").onclick = () => view(0);
  $("roomOpen").onclick = () => view(16);
  function paint(mode, ms, azimuth, span) {
    const inside = mode === 16;
    const root =
      inside &&
      !closed &&
      (span < 32 || Math.hypot(lens.x - 2, lens.z - 58) < 19)
        ? studio
        : campus;
    if (room.parent !== root) {
      root.add(room);
      renderer.shadowMap.needsUpdate = true;
    }
    room.visible = inside || [0, 5, 13].includes(mode);
    if (!room.visible) return campus;
    const exterior = !inside || closed || root === campus;
    roof.visible = exterior;
    rear.visible = exterior || (station === 0 && Math.cos(azimuth) > 0.15);
    front.visible = exterior || (station === 0 && Math.cos(azimuth) < -0.15);
    sides.forEach(
      (wall, i) =>
        (wall.visible =
          exterior ||
          (station === 0 && (i ? -1 : 1) * Math.sin(azimuth) > 0.08)),
    );
    scene.visible = !exterior;
    if (inside) {
      const t = sample(ms);
      if (!exterior) {
        equipment.inspection(t, studio);
        equipment.goods(t);
        equipment.machinery(t);
      }
      readout(t);
    }
    return root;
  }
  return {
    select,
    paint,
    get playing() {
      return playing;
    },
  };
})(scene);
