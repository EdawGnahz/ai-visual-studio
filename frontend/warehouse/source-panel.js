const desk = new CartonSupply(garmentStock, stock, plant);
const sourceBoard = $("sourceBoard"),
  sourcePageSize = 30;
let sourceMode = 0,
  sourcePage = 0,
  sourceSelection = null,
  sourceEntries = [],
  sourceCache = "",
  sourceSnapshot = [],
  sourceLast = -1;
const sourceTabs = ["调箱任务", "VNA 在库", "AS/RS 在库"].map((s, i) =>
  btn("sourceTabs", s, () => switchSource(i)),
);
function switchSource(i, query = "") {
  sourceMode = i;
  sourcePage = 0;
  sourceSelection = null;
  $("sourceSearch").value = query;
  $("sourceState").value = "";
  $("sourceState").hidden = i !== 0;
  sourceTabs.forEach((b, k) => b.classList.toggle("active", k === i));
  refreshSupply(true);
}
function openSupply(i = 0, query = "") {
  if (skuBoard.open) skuBoard.close();
  if (!sourceBoard.open) sourceBoard.showModal();
  switchSource(i, query);
  sourceBoard.scrollTop = 0;
}
function sourceCatalog(mode) {
  if (!mode) return desk.records();
  // Reuse the snapshot until a physical storage or retrieval operation changes it.
  const key =
    mode === 1
      ? stock.shipped + "-" + stock.cells.filter((c) => c.stored != null).length
      : "B" + cranes.map((c) => c.inbound + c.sent + ":" + c.stored).join(",");
  if (sourceCache === key) return sourceSnapshot;
  sourceCache = key;
  const rows = [];
  if (mode === 1) {
    for (const c of stock.cells) {
      if (c.stored == null) continue;
      for (let n = 0; n < 12; n++) {
        const variant = vnaVariant(c.id, n),
          id = vnaCase(c.id, n);
        rows.push({
          id,
          carton: id,
          source: "VNA",
          from: c.loc.code,
          pallet: c.id,
          loc: c.loc,
          variant,
          sku: garmentStock.cells[variant].sku,
          origin: c.dock || "期初托盘",
          stored: c.initial ? null : c.stored,
          status: n % 4 === 3 ? "可分拆" : "整箱",
        });
      }
    }
  } else {
    for (const c of cranes)
      for (let i = 0; i < c.slots.length; i++) {
        const serial = c.slots[i];
        if (!serial) continue;
        const id = c.id + "-" + serial,
          variant = asrsVariant(c.index, serial);
        const saved =
          c.saved?.get(c.index + ":" + serial) ||
          (c.received?.serial === serial ? c.received : null);
        rows.push({
          id,
          carton: id,
          source: "AS/RS",
          from: asrsSlot(c, i),
          crane: c.index,
          variant,
          sku: garmentStock.cells[variant].sku,
          origin: saved ? "主楼供箱" : "期初箱",
          stored: saved?.stored ?? (saved ? plant.time : null),
          status: "在库",
        });
      }
  }
  return (sourceSnapshot = rows);
}
function sourceStage(t) {
  if (sourceMode) return t.status;
  if (t.arrived == null) return t.status;
  const n = t.units.filter((u) => u.loaded != null).length;
  if (n) return "装车 " + n + "/6";
  if (t.units.some((u) => u.bill)) return "已拣出";
  if (t.units.some((u) => u.state === "拣选位")) return "拣选位";
  return t.status;
}
function sourceBadge(t) {
  const tone =
    sourceMode || t.arrived != null
      ? ""
      : t.assigned != null
        ? "travel"
        : "queue";
  return '<em class="' + tone + '">' + sourceStage(t) + "</em>";
}
function sourceFilter() {
  const q = $("sourceSearch").value.toUpperCase().trim(),
    status = $("sourceState").value;
  const rows = sourceCatalog(sourceMode);
  if (!q && !status) return rows;
  return rows.filter((t) => {
    if (status === "wait" && t.assigned != null) return false;
    if (status === "moving" && (t.assigned == null || t.arrived != null))
      return false;
    if (status === "stocked" && t.arrived == null) return false;
    if (status === "sent" && !t.units.some((u) => u.loaded != null))
      return false;
    return (
      !q ||
      [
        t.sku,
        t.id,
        t.source,
        t.carton,
        t.from,
        t.slot,
        t.origin,
        t.pallet != null ? "PLT-" + t.pallet : "",
        t.ctn ? "CTN-" + t.ctn : "",
        garmentStock.cells[t.variant].label,
        ...(t.units || []).flatMap((u) => [u.bill, u.truck]),
      ]
        .join(" ")
        .toUpperCase()
        .includes(q)
    );
  });
}
function sourceAt(t) {
  return t == null ? "—" : stamp(t);
}
function supplyDetail(t) {
  $("sourceHead").innerHTML = "";
  $("sourceFlow").hidden = !t;
  $("sourceUnits").innerHTML = "";
  $("sourceLocate").hidden = $("sourceSKU").hidden = !t;
  $("sourceCancel").hidden =
    !t || !!sourceMode || !t.manual || t.assigned != null;
  if (!t) {
    $("sourceHead").textContent = "没有匹配的记录";
    return;
  }
  const c = garmentStock.cells[t.variant];
  const moving = plant.road.find((o) => o.restock === t);
  $("sourceLocate").disabled = t.from == null;
  $("sourceLocate").textContent =
    t.crane != null
      ? moving
        ? "跟拍连廊"
        : "查看巷道"
      : sourceMode
        ? "查看 VNA 货位"
        : "查看分拆区";
  $("sourceHead").innerHTML =
    '<div class="caseHeading"><div><b>' +
    t.sku +
    "</b><small>" +
    c.label +
    "　·　6 件</small></div>" +
    sourceBadge(t) +
    "</div>";
  let events = [];
  if (sourceMode) {
    events = [
      ["箱号", t.id, "", true],
      ["来源", t.origin, sourceAt(t.stored), true],
      ["货位", t.from, t.source, true],
    ];
  } else {
    events = [
      ["申请", t.id, sourceAt(t.created), true],
      [
        "取箱",
        t.from || t.source + " 等待分配",
        sourceAt(t.assigned),
        t.assigned != null,
      ],
      [
        t.source === "VNA" ? "分拆交接" : "连廊交接",
        t.carton || "等待取箱",
        sourceAt(t.handoff),
        t.handoff != null,
      ],
      [
        "后备位",
        t.slot,
        t.arrived != null
          ? sourceAt(t.arrived)
          : t.due != null
            ? "预计 " + sourceAt(t.due)
            : "—",
        t.arrived != null,
      ],
    ];
  }
  $("sourceFlow").innerHTML = events
    .map(
      ([s, x, y, done]) =>
        '<div class="caseHop ' +
        (done ? "done" : "") +
        '"><i></i><b>' +
        s +
        "</b><span>" +
        x +
        "</span><small>" +
        y +
        "</small></div>",
    )
    .join("");
  const extra = t.ctn ? " · CTN-" + t.ctn : "";
  const pallet =
    t.pallet != null
      ? " · " + (typeof t.pallet === "number" ? "PLT-" + t.pallet : t.pallet)
      : "";
  $("sourceUnits").innerHTML =
    "<small>" +
    (t.origin || "等待分配原箱") +
    pallet +
    extra +
    "</small>" +
    (sourceMode ? "<h3>箱内明细</h3>" : "<h3>逐件去向　·　" + t.id + "</h3>") +
    Array.from({ length: 6 }, (_, i) => {
      const u = t.units?.[i];
      return (
        '<div class="caseUnit"><span>0' +
        (i + 1) +
        "</span><b>" +
        (sourceMode
          ? "在库"
          : u?.state || (t.assigned != null ? "整箱调拨" : "待分配")) +
        "</b><code>" +
        (u?.bill || t.sku) +
        "</code><small>" +
        (u?.truck
          ? u.truck + " · " + stamp(u.loaded)
          : u?.picked != null
            ? stamp(u.picked)
            : c.label) +
        "</small></div>"
      );
    }).join("");
}
function refreshSupply(force = false) {
  if (!sourceBoard.open) return;
  if (!force && sourceLast === shipping.tick) return;
  sourceLast = shipping.tick;
  $("sourcePause").textContent = paused ? "继续仓库" : "暂停仓库";
  $("sourceTime").textContent =
    stamp(now) + (night ? " · 夜间快进" : paused ? " · 已暂停" : " · 运行中");
  const travel = [...desk.live].filter(
    (t) => t.assigned != null && t.arrived == null,
  ).length;
  $("sourceStats").innerHTML = [
    ["在途调箱", travel + " 箱", desk.pending.length + " 箱等待分配"],
    ["VNA 已补给", desk.receipts.VNA + " 箱", "分拆线交接"],
    ["AS/RS 已补给", desk.receipts["AS/RS"] + " 箱", "双向连廊交接"],
    ["调箱货品已装车", desk.sent + " 件", "累计 · 含开班预跑"],
  ]
    .map(
      ([s, n, l]) => "<div>" + s + "<strong>" + n + "</strong>" + l + "</div>",
    )
    .join("");
  sourceEntries = sourceFilter();
  const pages = Math.max(1, Math.ceil(sourceEntries.length / sourcePageSize));
  sourcePage = Math.max(0, Math.min(pages - 1, sourcePage));
  const page = sourceEntries.slice(
    sourcePageSize * sourcePage,
    sourcePageSize * (sourcePage + 1),
  );
  if (!sourceSelection || !sourceEntries.includes(sourceSelection)) {
    sourceSelection =
      page.find((t) => t.id === sourceSelection?.id) || page[0] || null;
  }
  const count = sourceEntries.length;
  $("sourceSize").textContent =
    count.toLocaleString() +
    (sourceMode ? " 箱 · " + (count * 6).toLocaleString() + " 件" : " 单") +
    "　" +
    (sourcePage + 1) +
    "/" +
    pages;
  $("sourcePrev").disabled = !sourcePage;
  $("sourceNext").disabled = sourcePage + 1 >= pages;
  $("sourceCSV").disabled = !count;
  const list = $("sourceList");
  if (force) list.scrollTop = 0;
  while (list.children.length > page.length) list.lastChild.remove();
  page.forEach((t, i) => {
    const b = list.children[i] || btn("sourceList", "", null);
    b.className = "caseRow";
    b.setAttribute("aria-pressed", t === sourceSelection);
    const content =
      "<span><b>" +
      t.id +
      "</b><small>" +
      (sourceMode ? t.from : t.source + " · " + (t.carton || "待分配")) +
      "</small></span><span><b>" +
      t.sku +
      "</b><small>" +
      (sourceMode ? t.origin + " · 6 件" : t.slot) +
      "</small></span>" +
      sourceBadge(t);
    if (b.innerHTML !== content) b.innerHTML = content;
    b.onclick = () => {
      sourceSelection = t;
      for (const el of list.children) el.setAttribute("aria-pressed", el === b);
      supplyDetail(t);
      if (innerWidth <= 915) $("sourceHead").scrollIntoView({ block: "start" });
    };
  });
  supplyDetail(sourceSelection);
}
$("sourcePause").onclick = () => {
  $("pause").click();
  refreshSupply(true);
};
$("sourceClose").onclick = () => sourceBoard.close();
$("sourceSearch").oninput = $("sourceState").oninput = () => {
  sourcePage = 0;
  sourceSelection = null;
  refreshSupply(true);
};
for (const [id, d] of [
  ["sourcePrev", -1],
  ["sourceNext", 1],
])
  $(id).onclick = () => {
    sourcePage += d;
    sourceSelection = null;
    refreshSupply(true);
  };
$("sourceCancel").onclick = () => {
  if (sourceSelection) desk.cancel(garmentStock.cells[sourceSelection.cell]);
  refreshSupply(true);
};
$("sourceSKU").onclick = () => {
  const t = sourceSelection;
  sourceBoard.close();
  clearSku();
  $("skuQuery").value = t.sku;
  chooseSku(garmentStock.cells[t.cell ?? t.variant]);
  openSku();
};
$("sourceLocate").onclick = () => {
  const t = sourceSelection;
  sourceBoard.close();
  if (t.crane != null) {
    const o = plant.road.find((o) => o.restock === t);
    if (o) {
      view(14);
      watchBox(o);
    } else {
      view(12);
      showCrane(cranes[t.crane]);
    }
  } else if (t.loc) {
    view(4);
    const { x, y, z } = t.loc;
    campusMove(4, { x, y, z, size: 6, width: 8, angle: 18, tilt: 44 });
    $("legend").textContent = t.from + " · " + t.carton;
  } else {
    view(7);
    select2(3);
  }
};
$("sourceCSV").onclick = () => {
  const rows = [
    [
      "单号",
      "来源",
      "原箱",
      "原货位",
      "SKU",
      "目标",
      "件序",
      "状态",
      "订单",
      "车次",
      "装车时间",
    ],
  ];
  for (const t of sourceEntries)
    for (let i = 0; i < caseUnits; i++) {
      const u = t.units?.[i];
      rows.push([
        sourceMode ? "" : t.id,
        t.source,
        t.carton,
        t.from,
        t.sku,
        t.slot,
        i + 1,
        u?.state || t.status,
        u?.bill,
        u?.truck,
        sourceAt(u?.loaded),
      ]);
    }
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob(["\ufeff" + rows.map((r) => r.join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  a.download = ["调箱履历", "VNA原箱", "ASRS原箱"][sourceMode] + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 3000);
};
$("supplyHome").onclick = () => openSupply();
$("vnaCases").onclick = () => openSupply(1);
$("hallCases").onclick = () => openSupply(2);
$("skuTrace").onclick = () => openSupply(0, skuChoice.slot);
