function campusMove(i, pose) {
  tourState(false);
  moveTo(pose || shot(i));
  if (paused) render();
}
const pickButtons = ["全部", "二楼", "三楼", "服装分拣", "工作台"].map(
  (label, i) =>
    btn("pickTabs", label, () => {
      skuTarget = null;
      fashionFloor = [-1, 0, 1, 0, 0][i];
      pickButtons.forEach((b, k) => b.classList.toggle("active", i === k));
      campusMove(
        11,
        [
          null,
          { x: 34, y: 5.5, z: 58, size: 14, width: 12, angle: 16, tilt: 53 },
          { x: 34, y: 10.5, z: 58, size: 14, width: 12, angle: 16, tilt: 53 },
          { x: 57, y: 5.3, z: 60, size: 12, width: 15, angle: 5, tilt: 61 },
          { x: 38, y: 5.5, z: 56, size: 5.25, width: 5.3, angle: 33, tilt: 38 },
        ][i],
      );
    }),
);
const floorButtons = ["全楼", "一层", "二层"].map((label, i) =>
  btn("floorTabs", label, () => {
    hallFloor = i - 1;
    selectedCrane = null;
    followCrane = false;
    campusMove(
      12,
      i
        ? {
            x: 122.85,
            y: 9 + 20 * hallFloor,
            z: 16,
            size: 36,
            width: 45,
            angle: 9,
            tilt: 58,
          }
        : null,
    );
    campusPanel();
  }),
);
function showCrane(c) {
  selectedCrane = c;
  followCrane = false;
  hallFloor = c.floor;
  campusMove(12, {
    x: c.x,
    y: c.base + 9,
    z: 17,
    size: 18,
    width: 27,
    angle: 76,
    tilt: 19,
  });
  campusPanel();
}
const craneButtons = cranes.map((c) =>
  btn("machines" + c.floor, c.id.slice(-2), () => showCrane(c)),
);
$("cranePause").onclick = () => {
  selectedCrane.frozen = !selectedCrane.frozen;
  if (paused) render();
  campusPanel();
};
$("craneFocus").onclick = () => {
  if (followCrane) {
    showCrane(selectedCrane);
    return;
  }
  const { x, y, z } = selectedCrane.pose();
  followCrane = true;
  campusMove(12, { x, y: y + 1, z, size: 5.2, width: 6, angle: 61, tilt: 21 });
  campusPanel();
};
function setupCampus() {
  selectedCrane = null;
  followCrane = false;
  hallFloor = -1;
  fashionFloor = -1;
  skuTarget = null;
  pickButtons.forEach((b, i) => b.classList.toggle("active", i === 0));
  campusPanel();
  if (paused) render();
}
function campusPanel() {
  networkPanel();
  skuSide();
  document.body.classList.toggle("campus", [11, 12, 14, 15, 16].includes(mode));
  $("fashionUI").hidden = mode !== 11;
  $("asrsUI").hidden = mode !== 12;
  if (mode === 11) {
    $("pickedFloors").textContent = apparel.picked
      .map((n, i) => i + 2 + "F  ·  " + n + " 件")
      .join("　 /　 ");
    $("apparelStats").textContent =
      "已合流 " +
      apparel.released +
      " 件　等待 " +
      apparel.waiting.length +
      " 件";
    const max = Math.max(1, ...apparel.sorted);
    $("destinations").innerHTML = apparel.sorted
      .map(
        (n, i) =>
          "<div>F0" +
          (i + 1) +
          '<i><em style="background:' +
          swatches[i] +
          ";width:" +
          (n * 100) / max +
          '%"></em></i>' +
          n +
          "</div>",
      )
      .join("");
    $("pickOrders").textContent = apparel.active
      .filter(
        (o) =>
          o.induct <= shipping.tick &&
          shipping.tick < o.induct + 38 - o.lane * 2,
      )
      .slice(-5)
      .reverse()
      .map(
        (o) =>
          o.id +
          " · " +
          o.cell.sku +
          "   ·   " +
          (o.floor + 2) +
          "F W0" +
          (o.bench + 1) +
          "   →   F0" +
          (o.lane + 1),
      )
      .join("\n");
  }
  if (mode !== 12) return;
  floorButtons.forEach((b, i) =>
    b.classList.toggle("active", !selectedCrane && hallFloor === i - 1),
  );
  const total = cranes.reduce((n, c) => n + c.stored, 0);
  $("hallStats").textContent =
    cranes.filter((c) => !c.frozen).length + " / 36 台运行";
  $("hallStock").textContent =
    "在库 " + total.toLocaleString() + " / 27,648 箱";
  $("hallFlow").textContent =
    "累计入库 " +
    cranes.reduce((n, c) => n + c.inbound, 0) +
    "　出库 " +
    cranes.reduce((n, c) => n + c.sent, 0);
  for (const [i, c] of cranes.entries()) {
    const b = craneButtons[i];
    b.classList.toggle("active", selectedCrane === c);
    b.classList.toggle("halt", c.frozen);
    b.title = c.id + " · " + c.pose().state;
    b.style.setProperty(
      "--travel",
      Math.round(((36 - c.pose().z) / 40) * 100) + "%",
    );
  }
  const c = selectedCrane;
  $("unit").hidden = !c;
  if (c) {
    const p = c.pose();
    $("craneTask").textContent =
      c.id + "   /   " + (c.put ? "入库" : "出库") + " · " + p.state;
    $("craneInfo").textContent =
      "箱号 " +
      c.id +
      "-" +
      c.box +
      "\n" +
      (c.side < 0 ? "左排" : "右排") +
      "  " +
      (c.bay + 1) +
      " 列 · " +
      (c.level + 1) +
      " 层　提升 " +
      (p.y - c.base).toFixed(1) +
      " m\n巷道库存 " +
      c.stored +
      " / 768";
    $("cranePause").textContent = c.frozen ? "恢复运行" : "暂停本机";
    $("craneFocus").textContent = followCrane ? "整条巷道" : "跟拍载货台";
  }
}
$("fashionLog").onclick = () => {
  $("manifestOpen").click();
  $("manifestFilter").value = "FW-";
  renderManifest();
};
$("goFashion").onclick = () => view(11);
$("goHall").onclick = () => view(12);
