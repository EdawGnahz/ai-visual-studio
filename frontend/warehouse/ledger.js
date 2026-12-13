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
        $("inspect").textContent = describeCell(c);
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
function updateLedger() {
  const used = stock.cells.filter((c) => c.stored !== null).length;
  const held = stock.cells.filter(
    (c) => c.id !== null && c.stored === null,
  ).length;
  const free = stock.cells.length - used - held;
  $("inventory").innerHTML =
    stat("在库 / 总货位", used + " / " + stock.cells.length) +
    stat("预留 / 空闲", held + " / " + free) +
    stat("累计模拟出库", stock.shipped + " 托") +
    (free === 0 ? "<small>满仓，待空位后继续分配</small>" : "");
}
