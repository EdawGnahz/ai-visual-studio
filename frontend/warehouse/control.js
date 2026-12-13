function cartonState(o) {
  const c = plant.machines[o.index];
  if (o.delivered != null) return "已集货";
  if (o.run != null) return "AMR 转运";
  if (o.sorted != null) return "等待收箱";
  if (o.sent != null || plant.inbox[o.index] === o) return o.phase;
  if (c.box === o.serial) return c.pose().state;
  return "在库";
}
function flowReport() {
  const list = new Set(plant.inbox.filter(Boolean));
  for (const c of cranes) {
    if (c.received) list.add(c.received);
    for (const o of c.saved?.values() || []) list.add(o);
  }
  for (const o of plant.road) list.add(o);
  for (const c of plant.cells) {
    if (c.job) list.add(c.job);
    for (const o of c.queue) list.add(o);
    for (const o of c.loads.flat()) list.add(o);
  }
  for (const amr of plant.collectors)
    for (const o of amr.task?.items || []) list.add(o);
  for (const o of plant.archive) list.add(o);
  return [...list].sort(
    (a, b) =>
      (b.delivered ?? b.sorted ?? b.sent ?? b.born) -
      (a.delivered ?? a.sorted ?? a.sent ?? a.born),
  );
}
function flowRow(o) {
  const c = plant.machines[o.index];
  return [
    o.id,
    cartonState(o),
    o.origin ? "主楼" : "期初箱",
    c.id,
    o.slot == null
      ? "—"
      : (o.slot < 384 ? "L" : "R") +
        "-" +
        ((o.slot % 24) + 1) +
        "-" +
        (Math.floor((o.slot % 384) / 24) + 1),
    o.restock ? o.restock.slot : "R" + String(o.cell + 1).padStart(2, "0"),
    o.restock ? "—" : "ABC"[o.bin],
    o.run == null ? "—" : "AMR-0" + (o.run + 1),
    ...[
      o.origin ? o.born : null,
      o.stored,
      o.sent,
      o.arrived,
      o.sorted,
      o.delivered,
    ].map((v) => (v == null ? "—" : stamp(v))),
    garmentStock.cells[asrsVariant(o.index, o.serial)].sku,
    caseUnits,
  ];
}
let resumeFlow = false;
function matches() {
  const q = $("flowSearch").value.trim().toUpperCase();
  return flowReport().filter((o) =>
    flowRow(o).join(" ").toUpperCase().includes(q),
  );
}
function showFlow() {
  const list = matches();
  $("flowCount").textContent = "匹配 " + list.length + " 箱 · 显示前 80 条";
  $("flowList").replaceChildren();
  for (const o of list.slice(0, 80)) {
    const row = flowRow(o);
    const b = btn("flowList", "", () => {
      $("flowBook").close();
      if (o.sent != null && o.arrived != null) view(15);
      else view(14);
      watchBox(o);
    });
    b.innerHTML =
      "<b>" +
      o.id +
      "</b><strong>" +
      row[1] +
      " ›</strong><small>" +
      row.slice(2, 8).join("　·　") +
      " · " +
      row[14] +
      " × " +
      row[15] +
      "</small><small>供箱 " +
      row[8] +
      "　入库 " +
      row[9] +
      "　出库 " +
      row[10] +
      "　投递 " +
      row[12] +
      "　集货 " +
      row[13] +
      "</small>";
  }
}
$("flowSearch").oninput = showFlow;
$("flowExport").onclick = () => {
  const lines = [
    [
      "箱号",
      "状态",
      "来源",
      "堆垛机",
      "货位",
      "工位",
      "格口",
      "收箱车",
      "供箱",
      "存入",
      "出库",
      "到达工位",
      "投递",
      "集货",
      "SKU",
      "件数",
    ],
    ...matches().map(flowRow),
  ];
  const url = URL.createObjectURL(
    new Blob(["\ufeff", lines.map((r) => r.join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "纸箱履历-D" + shiftDay + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
};
$("openFlow").onclick = () => {
  resumeFlow = !paused;
  paused = true;
  $("flowSearch").value = "";
  showFlow();
  $("flowBook").showModal();
};
$("closeFlow").onclick = () => $("flowBook").close();
$("flowBook").onclose = () => {
  paused = !resumeFlow;
  prev = performance.now();
};
$("toggleAMR").onclick = () => {
  plant.collecting = !plant.collecting;
  networkPanel();
};
function showDispatch() {
  drawDispatch();
  const full = plant.cells.reduce(
    (n, c) => n + c.loads.filter((b) => b.length === 3).length,
    0,
  );
  const blocked = cranes.filter((c) => c.blocked).length;
  $("flowAlerts").textContent =
    "满格 " + full + " / 54　受阻堆垛机 " + blocked + " 台";
  $("flowAlerts").classList.toggle("warning", blocked > 0 || !plant.collecting);
  $("amrStatus").textContent =
    "AMR 在途 " +
    plant.collectors.filter((a) => a.task).length +
    " / 6　已集货 " +
    plant.delivered +
    " 箱";
  $("toggleAMR").textContent = plant.collecting ? "暂停派车" : "恢复派车";
}
$("amrView").onclick = () => {
  watchedBox = null;
  campusMove(15, {
    x: plant.collectors[Math.floor(chosenCell / 3)].x,
    y: 0.8,
    z: 122,
    size: 12,
    width: 15,
    angle: 12,
    tilt: 52,
  });
};
