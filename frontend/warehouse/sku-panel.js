const garmentStock = apparel.inventory;
const skuBoard = $("skuBoard");
let skuChoice = garmentStock.cells[1],
  skuTarget = null,
  skuRows = [],
  skuStamp = "",
  skuListKey = null,
  skuEventKey = "";
const skuCode = (c) => c.sku + " " + c.label + " " + c.slot;
function stockChip(c) {
  const color = garmentPaint[c.color];
  return (
    '<span class="skuChip"><svg viewBox="0 0 28 28" style="--chip:' +
    color +
    '16" aria-hidden="true"><path fill="' +
    color +
    '" d="M9 3 3 6 0 13l5 2 2-3v13h14V12l2 3 5-2-3-7-6-3q-5 6-10 0Z"/><path d="M9 3q5 8 10 0M8 22h12" fill="none" stroke="white" stroke-opacity=".5"/></svg><span><b>' +
    c.sku +
    "</b><small>" +
    c.label +
    "</small></span></span>"
  );
}
function skuMatches() {
  const words = $("skuQuery").value.trim().toUpperCase().split(/\s+/);
  const f = $("skuFloor").value,
    s = $("skuState").value;
  return garmentStock.cells.filter(
    (c) =>
      (!f || c.floor === Number(f)) &&
      (!s ||
        (s === "已预留"
          ? c.held
          : s === "有挂单"
            ? c.short
            : garmentStock.status(c) === s)) &&
      words.every((w) =>
        apparelSizes.includes(w)
          ? apparelSizes[c.size] === w
          : skuCode(c).toUpperCase().includes(w),
      ),
  );
}
function rackLine(title, n, cap, held = 0, frozen = false) {
  let html = '<div class="skuRack"><span>' + title + " " + n + "</span>";
  for (let k = 0; k < cap; k++) {
    const paint =
      k >= n
        ? ""
        : frozen
          ? "#9572d8"
          : k < n - held
            ? cap === 6
              ? "#247aec"
              : "#1ea58e"
            : "#ec962f";
    html += '<i style="background-color:' + paint + '"></i>';
  }
  return html + "</div>";
}
function chooseSku(c) {
  skuChoice = c;
  $("skuHint").textContent = "";
  $("skuActual").value = "";
  skuEventKey = "";
  refreshSku();
}
function drawCell(c) {
  const q = garmentStock.available(c),
    move = c.moving;
  const busy = !!c.count || !!move;
  const state = garmentStock.status(c);
  const key = [
    c.i,
    c.face,
    c.held,
    c.back,
    move?.qty,
    move ? move.end - garmentStock.tick : 0,
    state,
    c.count?.actual,
    c.loaded,
    c.picked,
    c.short,
    c.incoming?.id,
    c.incoming?.status,
  ].join("/");
  if (skuEventKey === key) return;
  skuEventKey = key;
  $("skuItem").innerHTML = stockChip(c) + "<small>" + c.slot + "</small>";
  $("skuBins").innerHTML =
    rackLine("拣选", c.face, 6, c.held, !!c.count) +
    rackLine("后备", c.back, 18) +
    "<small>可用 " +
    q +
    "　预留 " +
    c.held +
    "　冻结 " +
    (c.count ? c.face : 0) +
    "　挂单 " +
    c.short +
    "</small>" +
    "<small>" +
    (move
      ? "补货 " +
        move.qty +
        " 件 · 预计 " +
        stamp(move.end * pitchTime) +
        " 到位"
      : "累计拣出 " + c.picked + " 件 · 已装车 " + c.loaded + " 件") +
    "</small>";
  $("skuRefill").disabled = busy || !c.back || c.face === faceCapacity;
  const space = reserveCapacity - c.back;
  $("skuReceive").disabled = !!c.incoming || space < caseUnits;
  $("skuSource").disabled = !!c.incoming;
  if (c.incoming) $("skuSource").value = c.incoming.source;
  $("skuReceive").textContent = c.incoming
    ? c.incoming.status
    : space < caseUnits
      ? "余位不足 6 件"
      : "申请 6 件";
  $("skuTrace").textContent = c.incoming ? c.incoming.id + " ›" : "调箱记录 ›";
  $("skuRefill").textContent = move
    ? "补货在途"
    : c.face === faceCapacity
      ? "拣选位已满"
      : !c.back
        ? "待后备到货"
        : "立即补货";
  $("skuCount").disabled = busy || !!c.held;
  $("skuCount").textContent = c.count
    ? state
    : c.held
      ? "预留中"
      : move
        ? "待入位"
        : "发起盘点";
  $("skuReview").hidden = !c.count;
  if (c.count) {
    const pending = c.count.actual !== null;
    $("skuActual").hidden = pending;
    $("skuDiff").textContent = pending
      ? "账面 " +
        c.face +
        " · 实盘 " +
        c.count.actual +
        " · 差异 " +
        (c.count.actual - c.face)
      : "已冻结拣选位，请录入实盘件数";
    $("skuSubmit").textContent = pending ? "确认调整" : "提交复核";
  }
  $("skuEvents").innerHTML =
    c.history
      .map(
        (e) =>
          '<div class="skuLine"><span>' +
          stamp(e.at * pitchTime) +
          "</span><b>" +
          e.action +
          "</b><span>" +
          e.detail +
          "</span></div>",
      )
      .join("") || "<small>期初库存 " + c.opening + " 件，暂无变动</small>";
}
function refreshSku() {
  if (!skuBoard.open) return;
  const inv = garmentStock;
  $("skuAuto").setAttribute("aria-checked", inv.automatic);
  $("skuPlay").textContent = paused ? "继续仓库" : "暂停仓库";
  $("skuTime").textContent =
    "2F / 3F　·　" +
    (night ? "夜间快进" : stamp(now)) +
    (paused ? " · 已暂停" : "");
  const rows = skuMatches(),
    key = rows.map((c) => c.i).join(",");
  if (
    rows.length &&
    !rows.includes(skuChoice) &&
    !skuChoice.count &&
    !$("skuHint").textContent
  ) {
    skuChoice = rows[0];
    $("skuActual").value = "";
  }
  if (key !== skuListKey) {
    skuListKey = key;
    $("skuList").replaceChildren();
    skuRows = rows.map((c) => {
      const b = btn("skuList", "", () => {
        chooseSku(c);
        if (innerWidth <= 960)
          $("skuItem").scrollIntoView({
            block: "nearest",
            behavior: reduced.matches ? "instant" : "smooth",
          });
      });
      b.className = "skuGrid";
      b.innerHTML =
        stockChip(c) +
        "<span>" +
        c.slot +
        "</span><span></span><span></span><span></span><em></em>";
      return b;
    });
    if (!rows.length)
      $("skuList").innerHTML =
        '<p style="text-align:center">没有匹配的货位</p>';
    $("skuList").scrollTop = 0;
  }
  let face = 0,
    held = 0,
    back = 0,
    frozen = 0,
    transit = 0,
    low = 0;
  rows.forEach((c, i) => {
    const b = skuRows[i],
      s = inv.status(c),
      q = inv.available(c);
    face += c.face;
    held += c.held;
    back += c.back;
    frozen += c.count ? c.face : 0;
    transit += c.moving?.qty || 0;
    low += Number(q <= reorderPoint && !c.count && !c.moving);
    if (b.getAttribute("aria-pressed") !== String(c === skuChoice))
      b.setAttribute("aria-pressed", c === skuChoice);
    const data = [q, c.held, c.back, s];
    data.forEach((v, j) => {
      if (b.children[j + 2].textContent !== String(v))
        b.children[j + 2].textContent = v;
    });
    if (b.lastChild.dataset.state !== s) b.lastChild.dataset.state = s;
  });
  const totalKey = [face, held, back, frozen, transit, low, rows.length].join(
    ".",
  );
  if (skuStamp !== totalKey) {
    skuStamp = totalKey;
    $("skuTotals").innerHTML = [
      ["拣选可用", face - held - frozen],
      ["订单预留", held],
      ["后备库存", back],
      ["补货在途", transit],
      ["盘点冻结", frozen],
      ["待补货位", low],
    ]
      .map(([s, n]) => "<div>" + s + "<b>" + n.toLocaleString() + "</b></div>")
      .join("");
  }
  $("skuMatches").textContent =
    new Set(rows.map((c) => c.sku)).size +
    " SKU · " +
    rows.length +
    " 个拣选位 · " +
    (face + back + transit).toLocaleString() +
    " 件";
  $("skuCsv").disabled = !rows.length;
  document.querySelector(".skuInspect").hidden =
    !rows.includes(skuChoice) && !skuChoice.count && !$("skuHint").textContent;
  drawCell(skuChoice);
}
function selectFace(slot) {
  skuTarget = slot;
  chooseSku(slot);
  skuSide();
  if (paused) render();
}
let shelfTap = null;
surface.addEventListener("pointerdown", (e) => {
  shelfTap =
    skuTarget && e.isPrimary && !story && mode === 11
      ? [e.clientX, e.clientY]
      : null;
});
surface.addEventListener("pointerup", (e) => {
  if (
    !skuTarget ||
    !shelfTap ||
    Math.hypot(e.clientX - shelfTap[0], e.clientY - shelfTap[1]) > 5
  )
    return;
  shelfTap = null;
  const index = rackLegend.hit(e);
  if (index !== null) selectFace(garmentStock.cells[index]);
});
const skuTiles = Array.from({ length: 16 }, () => btn("skuTiles", "", null));
function skuSide() {
  refreshSupply();
  refreshSku();
  if (mode !== 11) return;
  const list = garmentStock.cells;
  $("skuSummary").textContent =
    "可用 " +
    list.reduce((a, c) => a + garmentStock.available(c), 0) +
    " 件 · 补货 " +
    list.filter((c) => c.moving).length +
    " 位 · 挂单 " +
    apparel.backlog.length;
  $("skuFocus").hidden = $("skuPicker").hidden = !skuTarget;
  if (skuTarget) {
    const c = skuTarget;
    for (const [i, b] of skuTiles.entries()) {
      const slot = garmentStock.cells[Math.floor(c.i / 16) * 16 + 15 - i];
      b.textContent = garmentStock.available(slot);
      b.style.backgroundColor = garmentPaint[slot.color];
      b.title = slot.label + " · " + slot.slot;
      b.setAttribute("aria-pressed", slot === c);
      b.setAttribute("aria-label", b.title + " 可用 " + b.textContent);
      b.onclick = () => selectFace(slot);
    }
    $("skuSpot").textContent = c.sku + "　" + c.slot;
    $("skuSpotInfo").textContent =
      c.label +
      "　·　" +
      garmentStock.status(c) +
      "\n可用 " +
      garmentStock.available(c) +
      "　预留 " +
      c.held +
      "　后备 " +
      c.back +
      "　›";
  }
}
function openSku() {
  if (!skuBoard.open) skuBoard.showModal();
  if (innerWidth > 960) $("skuQuery").focus({ preventScroll: true });
  refreshSku();
  skuBoard.scrollTop = 0;
}
function skuAction(fn, ok) {
  const done = fn();
  $("skuHint").textContent = done ? ok : "当前货位状态已变化，请检查数量和任务";
  skuEventKey = "";
  nextUI = 0;
  refreshSku();
  if (paused) render();
}
function clearSku() {
  for (const id of ["skuFloor", "skuState", "skuQuery"]) $(id).value = "";
  refreshSku();
}
$("skuHome").onclick = () => {
  view(11);
  openSku();
};
$("skuOpen").onclick = openSku;
$("skuFocus").onclick = () => {
  clearSku();
  chooseSku(skuTarget);
  openSku();
};
$("skuClose").onclick = () => skuBoard.close();
$("skuClear").onclick = clearSku;
for (const id of ["skuFloor", "skuState", "skuQuery"])
  $(id).oninput = () => {
    $("skuHint").textContent = "";
    const rows = skuMatches();
    if (rows.length && !rows.includes(skuChoice)) chooseSku(rows[0]);
    refreshSku();
  };
$("skuAuto").onclick = () => {
  garmentStock.automatic = !garmentStock.automatic;
  refreshSku();
};
$("skuPlay").onclick = () => {
  $("pause").click();
  refreshSku();
};
$("skuLocate").onclick = () => {
  skuBoard.close();
  const c = skuChoice;
  view(11);
  skuTarget = c;
  fashionFloor = c.floor;
  pickButtons.forEach((b, i) =>
    b.classList.toggle("active", i === c.floor + 1),
  );
  campusMove(11, {
    x: 35.55,
    y: deck + 5 * c.floor + 1.2,
    z: 52 + 4 * c.bench,
    size: 2.46,
    width: 3.05,
    angle: 90,
    tilt: 5,
  });
  skuSide();
};
$("skuRefill").onclick = () =>
  skuAction(
    () => garmentStock.refill(skuChoice),
    "已从后备位发出，入位后增加可用量",
  );
$("skuReceive").onclick = () =>
  skuAction(
    () => garmentStock.receive(skuChoice, $("skuSource").value),
    "已申请整箱，交接入位后计入后备库存",
  );
$("skuCount").onclick = () => {
  $("skuActual").value = "";
  skuAction(
    () => garmentStock.startCount(skuChoice),
    "盘点期间该拣选位暂停分配",
  );
  if (skuChoice.count) $("skuActual").focus();
};
$("skuSubmit").onclick = () => {
  if (!skuChoice.count) return;
  if (skuChoice.count.actual !== null)
    return skuAction(
      () => garmentStock.resolveCount(skuChoice, true),
      "已按实盘数调整并解冻",
    );
  const q = $("skuActual").valueAsNumber;
  if (!Number.isInteger(q) || q < 0 || q > faceCapacity) {
    $("skuHint").textContent = "请输入 0 至 6 之间的整数";
    return;
  }
  skuAction(
    () => garmentStock.submitCount(skuChoice, q),
    "请核对差异，确认后才会调整账面",
  );
};
$("skuCancel").onclick = () =>
  skuAction(
    () => garmentStock.resolveCount(skuChoice, false),
    "已取消盘点，账面数量不变",
  );
$("skuBills").onclick = () => {
  skuBoard.close();
  $("manifestOpen").click();
  $("manifestFilter").value = skuChoice.slot;
  renderManifest();
};
$("skuCsv").onclick = () => {
  const rows = skuMatches().map((c) => [
    c.sku,
    c.label,
    c.slot,
    c.face,
    garmentStock.available(c),
    c.held,
    c.count ? c.face : 0,
    c.back,
    c.moving?.qty || 0,
    c.incoming?.id,
    c.incoming?.source,
    c.incoming?.carton,
    c.picked,
    c.loaded,
    c.short,
    c.incoming?.id,
    c.incoming?.status,
    garmentStock.status(c),
  ]);
  rows.unshift([
    "SKU",
    "款色码",
    "拣选位",
    "账面",
    "可用",
    "预留",
    "冻结",
    "后备",
    "在途",
    "调箱任务",
    "调箱来源",
    "原箱号",
    "累计拣货",
    "已装车",
    "挂单",
    "状态",
  ]);
  const url = URL.createObjectURL(
    new Blob(["\ufeff" + rows.map((r) => r.join(",")).join("\r\n")], {
      type: "text/csv;charset=utf-8",
    }),
  );
  const a = document.createElement("a");
  a.href = url;
  a.download = "SKU-D" + shiftDay + "-" + Math.floor(minutes) + ".csv";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 3000);
};
