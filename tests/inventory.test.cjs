const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = fs.readFileSync(
  path.join(__dirname, "../frontend/warehouse/inventory.js"),
  "utf8",
);
const Inventory = vm.runInNewContext(
  "const pitchTime=.6;" + source + "\nInventory",
);

test("full racks block new work, including reserved positions", () => {
  const stock = new Inventory([
    { l: 0, code: "A" },
    { l: 4, code: "B" },
  ]);
  stock.auto = false;
  const loc = stock.reserve(12, 1);
  assert.equal(stock.ready(2), false);
  assert.throws(() => stock.reserve(13, 2));
  const job = { id: 12, loc, vs: 4 };
  stock.settle([job], 3);
  assert.equal(stock.cells[1].stored, null);
  stock.settle([job], 4);
  stock.settle([job], 5);
  assert.equal(stock.history.length, 2);
  stock.auto = true;
  stock.take(5);
  assert.equal(stock.ready(5), false);
  assert.ok(stock.ready(9));
  assert.equal(stock.shipped, 1);
  assert.equal(stock.history[0].id, "INIT-1");
  assert.equal(stock.reserve(13, 9).code, "A");
  assert.ok(stock.has(job));
});

test("multi-day turnover conserves inventory", () => {
  const stock = new Inventory(
    Array.from({ length: 360 }, (_, i) => ({ code: String(i), l: i % 5 })),
  );
  for (let i = 1; i <= 750; i++) {
    if (i % 2 || i > 220) stock.take(i);
    assert.ok(stock.ready(i));
    const job = { id: i, loc: stock.reserve(i, i), vs: i + 0.5 };
    stock.settle([job], i + 0.5);
    const stored = stock.cells.filter((c) => c.stored !== null);
    assert.equal(stored.length, 216 + i - stock.shipped);
    assert.equal(new Set(stored.map((c) => c.id)).size, stored.length);
  }
});
