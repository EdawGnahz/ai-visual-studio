const stock = new Inventory(rackSlots);
let aisleIndex = 0,
  selectedCell = null,
  wasPaused = false;
const dialog = $("ledger");
$("fifo").onchange = (e) => {
  stock.auto = e.target.checked;
};
for (const [index] of aisleCenters.entries()) {
  const btn = document.createElement("button");
  btn.textContent = "巷道 0" + (index + 1);
  btn.onclick = () => {
    aisleIndex = index;
    showSlots();
  };
  $("ranges").append(btn);
}
function describeCell(c) {
  const state =
    c.stored !== null ? "已占用" : c.id === null ? "空闲" : "已预留";
  return (
    c.loc.code +
    " · " +
    state +
    (c.id === null ? "" : " · " + (c.initial ? c.id : "PLT-" + c.id))
  );
}
function showSlots() {
  selectedCell = null;
  $("inspectAction").hidden = true;
  $("inspect").textContent = "点击货位查看关联托盘";
  $("locations").replaceChildren();
  [...$("ranges").children].forEach((b, i) =>
    b.classList.toggle("active", i === aisleIndex),
  );
  for (const side of [-1, 1]) {
    const grid = document.createElement("div");
    grid.className = "cells";
    const cells = stock.cells
      .filter((c) => c.loc.aisle === aisleIndex && c.loc.side === side)
      .sort((a, b) => b.loc.l - a.loc.l || a.loc.x - b.loc.x);
    for (const c of cells) {
      const button = document.createElement("button");
      button.className =
        c.stored !== null ? "used" : c.id === null ? "" : "held";
      button.textContent = c.loc.l + 1 + "层";
      button.title = describeCell(c);
      button.setAttribute("aria-label", button.title);
      button.onclick = () => {
        selectedCell = c;
        $("inspect").textContent =
          describeCell(c) + (c.initial ? " · 期初库存无轨迹" : "");
        $("inspectAction").hidden = typeof c.id !== "number";
        $("inspectAction").textContent = c.stored === null ? "跟踪" : "回放";
      };
      grid.append(button);
    }
    $("locations").append(side < 0 ? "A 排" : "B 排", grid);
  }
  $("records").textContent = stock.history
    .map((e) => {
      const m = Math.floor(e.time),
        hour = 480 + (((m % 540) + 540) % 540);
      const label =
        m < 0
          ? "期初"
          : "D" +
            (Math.floor(m / 540) + 1) +
            " " +
            Math.floor(hour / 60) +
            ":" +
            String(hour % 60).padStart(2, "0");
      return [
        label,
        e.action,
        e.code,
        typeof e.id === "number" ? "PLT-" + e.id : e.id,
      ].join("  ");
    })
    .join("\n");
}
$("warehouseStock").onclick = () => {
  wasPaused = paused;
  paused = true;
  showSlots();
  dialog.showModal();
};
dialog.onclose = () => {
  paused = wasPaused;
  prev = performance.now();
};
