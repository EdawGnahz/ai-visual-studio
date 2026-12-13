let watchedBox = null,
  chosenCell = 0;
const robotViews = [
  null,
  { x: 90, y: 4.5, z: 93, size: 15, width: 15, angle: 33, tilt: 34 },
  { x: 119, y: 5, z: 93, size: 16, width: 17, angle: 30, tilt: 34 },
  { x: 146, y: 1, z: 93, size: 14, width: 16, angle: 6, tilt: 63 },
  { x: 102, y: 1, z: 112, size: 9, width: 12, angle: 12, tilt: 55 },
];
function selectPod(i) {
  chosenCell = i;
  watchedBox = null;
  hallFloor = -1;
  const c = plant.cells[i];
  campusMove(15, {
    x: c.x,
    y: 3,
    z: 97,
    size: 15,
    width: 13,
    angle: 24,
    tilt: 41,
  });
  networkPanel();
}
const pods = plant.cells.map((c) =>
  btn("pods", String(c.i + 1).padStart(2, "0"), () => selectPod(c.i)),
);
const areaKeys = ["全景", "闪攀", "多穿", "四向车", "小黄人"].map((s, i) =>
  btn("robotViews", s, () => {
    watchedBox = null;
    hallFloor = -1;
    chosenCell = [0, 2, 8, 14, 5][i];
    campusMove(15, robotViews[i]);
    networkPanel();
  }),
);
$("linkOpen").onclick = () => view(14);
$("robotOpen").onclick = () => view(15);
$("plantFeed").onclick = () => {
  plant.enabled = !plant.enabled;
  networkPanel();
};
$("pausePod").onclick = () => {
  const c = plant.cells[chosenCell];
  c.frozen = !c.frozen;
  networkPanel();
  if (paused) render();
};
$("podBot").onclick = () => {
  watchedBox = null;
  hallFloor = -1;
  campusMove(15, {
    x: cellX(chosenCell),
    y: 0.9,
    z: 111.8,
    size: 8,
    width: 7,
    angle: 15,
    tilt: 42,
  });
};
$("podTrack").onclick = () => watchBox(plant.cells[chosenCell].job);
$("plantReset").onclick = () => view(mode);
$("plantGo").onclick = () => view(mode === 14 ? 15 : 14);
function watchBox(o) {
  if (!o) return;
  watchedBox = o;
  chosenCell = o.cell;
  tourState(false);
  if (paused) render();
  networkPanel();
}
const linkRows = Array.from({ length: 8 }, () => {
  const b = btn("linkJobs", "", () => watchBox(b.order));
  return b;
});
function networkPanel() {
  const bridge = mode === 14,
    robot = mode === 15;
  $("networkUI").hidden = !bridge && !robot;
  if (!bridge && !robot) return;
  showDispatch();
  $("linkOps").hidden = !bridge;
  $("robotOps").hidden = !robot;
  $("plantGo").textContent = bridge ? "C 栋机器人 ›" : "双向连廊 ›";
  const all = plant.cells;
  const n = all.reduce((s, c) => s + c.done, 0),
    q = all.reduce((s, c) => s + c.queue.length, 0);
  $("plantTotal").textContent = bridge
    ? "供箱 " + plant.countIn + "　回传 " + plant.countOut
    : "已分拣 " + n + " 箱";
  $("plantDetail").textContent = bridge
    ? "入库在途 " +
      plant.inbox.filter(Boolean).length +
      "　出库在途 " +
      plant.road.length
    : "工位运行 " +
      all.filter((c) => !c.frozen).length +
      "/18　排队 " +
      q +
      " 箱";
  $("plantFeed").textContent = plant.enabled ? "暂停主楼供箱" : "恢复主楼供箱";
  if (bridge) {
    const ins = plant.inbox
      .filter(Boolean)
      .sort((a, b) => b.born - a.born)
      .slice(0, 4);
    const outs = [...plant.road].reverse().slice(0, 4);
    const list = ins.concat(outs);
    linkRows.forEach((b, i) => {
      const o = list[i];
      b.hidden = !o;
      b.order = o;
      if (o)
        b.textContent =
          o.id +
          "　" +
          (o.restock ? "调箱 → " + o.restock.slot : o.phase) +
          " ›";
    });
  } else {
    const c = all[chosenCell];
    pods.forEach((b, i) => {
      b.classList.toggle("active", i === chosenCell);
      b.classList.toggle("halt", all[i].frozen);
      b.style.setProperty("--travel", (all[i].clock / 32) * 100 + "%");
    });
    $("podName").textContent =
      "R" + String(c.i + 1).padStart(2, "0") + " · " + robotKinds[c.type];
    $("podInfo").textContent =
      (c.frozen
        ? "已暂停"
        : c.job
          ? c.job.id + "　" + c.job.phase
          : "等待来箱") +
      "\n待处理 " +
      c.queue.length +
      " 箱　已投递 " +
      c.done +
      " 箱\n格口 A / B / C　" +
      c.bin.join(" / ");
    $("pausePod").textContent = c.frozen ? "恢复工位" : "暂停工位";
    $("podTrack").disabled = !c.job;
    $("botHistory").textContent = plant.archive
      .slice(0, 5)
      .map(
        (o) =>
          o.id +
          "  →  R" +
          String(o.cell + 1).padStart(2, "0") +
          " · " +
          "ABC"[o.bin],
      )
      .join("\n");
  }
  const o = watchedBox;
  $("trackBox").hidden = !o;
  if (o) {
    const c = plant.machines[o.index];
    const status = cartonState(o);
    $("trackBox").textContent = "跟拍 " + o.id + "　" + status;
  }
}
function drawNetwork() {
  const section = mode === 12;
  linkHall.visible = [0, 5, 14, 15].includes(mode);
  robotHall.visible = [0, 5, 15].includes(mode) || !!watchedBox;
  if (!linkHall.visible && !section) return;
  for (const o of [...plant.inbox, ...plant.road]) {
    if (!o) continue;
    const [x, y, z] = plant.position(o);
    if (
      section &&
      (selectedCrane ||
        x < 84 ||
        (hallFloor >= 0 && plant.machines[o.index].floor !== hallFloor))
    )
      continue;
    if (x > 84 && hallFloor >= 0 && plant.machines[o.index].floor !== hallFloor)
      continue;
    caseBox(x, y, z);
    if ((x === 80 || x === 78) && y > 1 && y < 21)
      eastPart(x, y - 0.11, z, 1.42, 0.21, 1.43, rail);
  }
  if (robotHall.visible && !section) drawRobots();
  if (watchedBox && !section) {
    const o = watchedBox,
      [x, y, z] = plant.position(o);
    const upcoming = o.sent == null || o.phase === "B 栋 → 主楼";
    hallFloor = upcoming ? plant.machines[o.index].floor : -1;
    const height = upcoming && x > 84 ? 7 : 5.3;
    eastPart(x, y + 1.47, z, 0.1, 0.74, 0.1, "#00efd4");
    eastPart(x, y + 1.87, z, 0.58, 0.1, 0.58, "#00efd4");
    moveTo(
      { x, y: y + 1, z, size: height, width: height + 1, angle: 16, tilt: 53 },
      paused ? 1 : 240,
    );
  }
}
