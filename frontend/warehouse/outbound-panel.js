const details2 = [
  ["钢平台总览", 25, 4, 31, 19, 11, 54, 18],
  ["流利架拣箱", 18, 4.6, 32, 9, 22, 44, 8],
  ["整箱自动贴标", 18.9, 5.35, 21.5, 4.5, 34, 25, 6],
  ["零件分拆", 32, 5.2, 22, 5.8, -20, 43, 6],
  ["下行输送线", 16.4, 3.1, 11, 12, -30, 39, 10],
];
function select2(index) {
  const [label, x, y, z, size, angle, tilt, width] = details2[index];
  tourState(false);
  moveTo({ x, y, z, size, angle, tilt, width });
  $("title").textContent = label;
  [...$("angles2").children].forEach((b, i) =>
    b.classList.toggle("active", i === index),
  );
}
details2.forEach(([s], i) => btn("angles2", s, () => select2(i)));
$("showRF").onclick = () => view(mode === 8 ? 7 : 8);
$("showLoop").onclick = () => view(6);
$("deckEnter").onclick = () => view(7);
$("rfEnter").onclick = () => view(8);
let heldRead = null,
  displayRead = null,
  lastScan = -1;
function readTime(t) {
  if (t < 0) return "开班预跑";
  const seconds = Math.round(t * 60);
  return stamp(seconds / 60) + ":" + String(seconds % 60).padStart(2, "0");
}
function readCard() {
  const r = heldRead || outbound.scans[0];
  const visible = mode === 8 && !!r;
  document.body.classList.toggle("reading", visible);
  $("readerCard").hidden = $("readerData").hidden = !visible;
  if (!visible) {
    heldRead = null;
    displayRead = null;
    return;
  }
  const route = r.lane + (r.lane.startsWith("L") ? " · 直装" : " · 码托");
  const changed = displayRead !== r;
  displayRead = r;
  const values = {
    readerMode: heldRead ? "已锁定" : "最新读取",
    holdRead: heldRead ? "恢复实时" : "锁定此箱",
    tagValue: r.epc,
    codeValue: r.epc,
    readerName: r.reader + " · 1F 分拣入口",
    readAt: readTime(r.time),
    caseNum: "CTN-" + r.carton,
    skuRead: r.sku + " × " + r.units + " 件",
    caseOrigin: r.caseId + " · " + (r.origin || "期初"),
    palletNum: typeof r.pallet === "number" ? "PLT-" + r.pallet : r.pallet,
    binNum: r.slot,
    laneNum: route,
    caseStatus: r.status,
    readRoute: "CTN-" + r.carton + " → " + route,
    readStatus: r.status,
  };
  for (const [k, v] of Object.entries(values))
    if ($(k).textContent !== v) $(k).textContent = v;
  $("holdRead").setAttribute("aria-pressed", !!heldRead);
  if (changed && !reduced.matches)
    $("tagValue").animate([{ color: "#54ffe0" }, { color: "#fff" }], {
      duration: 420,
    });
}
$("holdRead").onclick = () => {
  tourState(false);
  heldRead = heldRead ? null : displayRead;
  readCard();
};
$("findLane").onclick = () => {
  if (displayRead)
    focusLane(shipping.lanes.findIndex((l) => l.id === displayRead.lane));
};

function outboundPanel() {
  readCard();
  const on = mode === 7 || mode === 8;
  document.body.classList.toggle("outbound", on);
  $("outUI").hidden = !on;
  if (!on) return;
  $("angles2").hidden = mode === 8;
  $("showRF").textContent =
    mode === 8 ? "查看二楼钢平台 ›" : "查看 RFID 通道 ›";
  $("lineState").textContent = outbound.blocked
    ? "等待空载盘"
    : stock.auto
      ? "VNA 自动供托"
      : "已停止补托";
  $("sum2").textContent =
    "VNA 出库 " + stock.shipped + " 托 · 整箱贴标 " + outbound.labeled + " 箱";
  $("sum3").textContent =
    "分拆到达 " + outbound.repack + " 箱 · 已入环 " + outbound.sent + " 箱";
  if (lastScan === outbound.read) {
    for (const [i, r] of outbound.scans.entries())
      $("rfLog").children[i].querySelector("strong").textContent =
        r.status + " ›";
    return;
  }
  lastScan = outbound.read;
  $("reads").textContent = lastScan;
  $("rfLog").replaceChildren();
  for (const r of outbound.scans) {
    const el = document.createElement("button");
    const name = typeof r.pallet === "number" ? "PLT-" + r.pallet : r.pallet;
    el.innerHTML =
      "<b>" +
      r.epc +
      "</b><span>" +
      stamp(r.time) +
      " · CTN-" +
      r.carton +
      " → " +
      r.lane +
      "</span><small>" +
      name +
      " · " +
      r.slot +
      "</small><strong>" +
      r.status +
      " ›</strong>";
    el.onclick = () =>
      focusLane(shipping.lanes.findIndex((l) => l.id === r.lane));
    $("rfLog").append(el);
  }
  if ($("rfLog").firstChild) animateIn($("rfLog").firstChild);
}
