const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = ["sku", "automation", "fulfillment"]
  .map((name) =>
    fs.readFileSync(
      path.join(__dirname, "../frontend/warehouse/" + name + ".js"),
      "utf8",
    ),
  )
  .join("\n");
const { ApparelInventory, ApparelOrders, Fulfillment } = Function(
  src + "\nreturn {ApparelInventory,ApparelOrders,Fulfillment}",
)();
function checkCell(c) {
  assert.ok(c.held >= 0 && c.held <= c.face && c.face <= 6);
  assert.ok(c.back >= 0 && c.back <= 18);
  assert.ok(c.loaded <= c.picked);
  assert.equal(
    c.opening + c.received + c.adjustment,
    c.face + c.back + (c.moving?.qty || 0) + c.picked,
    c.slot,
  );
}
test("64 styles/colors/sizes each have two distinct faces and independent balances", () => {
  const inv = new ApparelInventory();
  assert.equal(new Set(inv.cells.map((c) => c.sku)).size, 64);
  assert.equal(new Set(inv.cells.map((c) => c.slot)).size, 128);
  for (let i = 0; i < 64; i++) {
    const a = inv.cells[i],
      b = inv.cells[i + 64];
    assert.equal(a.sku, b.sku);
    assert.notEqual(a.floor, b.floor);
    assert.equal(
      inv.reserve(a, { id: "x", variant: (a.variant + 1) % 64 }),
      false,
    );
  }
});
test("last piece is reserved once and debited once, even with a repeated pick", () => {
  const inv = new ApparelInventory(),
    c = inv.cells[0];
  const a = { id: "a", variant: c.variant },
    b = { id: "b", variant: c.variant };
  assert.equal(c.face, 1);
  assert.ok(inv.reserve(c, a));
  assert.equal(inv.available(c), 0);
  assert.equal(inv.reserve(c, b), false);
  assert.equal(inv.startCount(c), false);
  assert.ok(inv.pick(a));
  assert.equal(inv.pick(a), false);
  assert.equal(c.face, 0);
  checkCell(c);
});
test("counting freezes the exact face until review, cancel preserves the book balance", () => {
  const inv = new ApparelInventory(),
    c = inv.cells[2],
    start = c.face;
  assert.ok(inv.startCount(c));
  assert.equal(inv.available(c), 0);
  assert.equal(inv.refill(c), false);
  assert.equal(inv.reserve(c, { variant: c.variant }), false);
  for (const n of [-1, 7, 1.2, NaN]) assert.equal(inv.submitCount(c, n), false);
  assert.ok(inv.submitCount(c, 0));
  assert.equal(inv.submitCount(c, 1), false);
  assert.equal(c.face, start);
  assert.ok(inv.resolveCount(c, false));
  assert.equal(c.face, start);
  assert.ok(inv.startCount(c));
  assert.ok(inv.submitCount(c, 0));
  assert.ok(inv.resolveCount(c, true));
  assert.equal(inv.resolveCount(c, true), false);
  assert.equal(c.face, 0);
  assert.equal(c.adjustment, -start);
  checkCell(c);
});
test("reserve stock in transit is not available and arrives once across shift change", () => {
  const inv = new ApparelInventory(),
    c = inv.cells[0];
  inv.automatic = false;
  inv.step(895);
  assert.equal(c.moving, null);
  assert.ok(inv.refill(c));
  assert.equal(inv.refill(c), false);
  assert.equal(inv.startCount(c), false);
  assert.equal(inv.available(c), 1);
  inv.step(900);
  assert.equal(c.moving.qty, 5);
  checkCell(c);
  inv.step(915);
  inv.step(916);
  assert.equal(c.face, 6);
  assert.equal(c.moving, null);
  assert.ok(inv.receive(c));
  assert.equal(inv.receive(c), false);
  checkCell(c);
});
test("alternate floor can fulfil the exact SKU, two blocked faces queue without substitution", () => {
  const a = new ApparelOrders(),
    stock = a.inventory;
  stock.startCount(stock.cells[1]);
  a.step(0, []);
  assert.equal(a.active[0].cell, stock.cells[65]);
  const b = new ApparelOrders(),
    inv = b.inventory;
  inv.startCount(inv.cells[1]);
  inv.startCount(inv.cells[65]);
  for (let t = 0; t < 15; t++) b.step(t, []);
  assert.ok(b.active.length);
  assert.equal(b.backlog[0].id, "FW-1");
  assert.equal(b.backlog[1].id, "FW-2");
  assert.equal(inv.cells[1].short, 1);
  inv.resolveCount(inv.cells[1], false);
  inv.resolveCount(inv.cells[65], false);
  for (let t = 15; t <= 40; t++) b.step(t, []);
  // A later order can still be waiting for a busy station. Check the two original IDs.
  assert.equal(b.backlog.some(o=>o.n<2),false);
  assert.ok(b.active.some(o=>o.n===1 && o.taken));
  assert.ok(
    b.active.some(
      (o) => o.id === "FW-1" && o.cell.sku === "A01-BL-M" && o.taken,
    ),
  );
  assert.equal(inv.cells[1].short + inv.cells[65].short, 0);
});
test("automatic supply, order identity and location balances survive 20 working days", () => {
  const fleet = new Fulfillment(),
    w = (fleet.apparel = new ApparelOrders()),
    cells = w.inventory.cells;
  const billed = new Set();
  for (let t = -340; t <= 18000; t++) {
    fleet.advance(t);
    const row = fleet.log[0];
    if (row?.tick === t) {
      assert.ok(!billed.has(row.bill));
      billed.add(row.bill);
      const c = cells.find((c) => c.slot === row.slot);
      assert.equal(row.sku, c.sku);
      assert.equal(row.pallet, c.slot.slice(0, 6));
    }
    if (t % 30 !== 0) continue;
    cells.forEach(checkCell);
    assert.equal(
      w.counter,
      w.active.length + w.released + w.waiting.length + w.backlog.length,
    );
    assert.equal(
      w.picked[0] + w.picked[1],
      cells.reduce((n, c) => n + c.picked, 0),
    );
    assert.equal(
      billed.size,
      cells.reduce((n, c) => n + c.loaded, 0),
    );
    assert.ok(w.active.every((o) => o.cell.variant === o.variant));
  }
  assert.ok(cells.every((c) => c.picked > 0 && c.received > 0));
  assert.ok(cells.every((c) => c.history.length <= 32));
  assert.ok(billed.size > 5500);
});
