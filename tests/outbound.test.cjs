const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"),
  path = require("node:path"),
  fs = require("node:fs");
const src = ["inventory", "sorter", "outbound"]
  .map((n) =>
    fs.readFileSync(
      path.join(__dirname, "../frontend/warehouse", n + ".js"),
      "utf8",
    ),
  )
  .join("\n");
const { Inventory, ShippingSorter, OutboundLine } = vm.runInNewContext(
  src + "\n;({Inventory,ShippingSorter,OutboundLine})",
);
function model(count) {
  const stock = new Inventory(
    Array.from({ length: count }, (_, i) => ({ code: "FR" + i, l: 0 })),
  );
  const line = new OutboundLine(stock);
  const seen = [];
  const ring = new ShippingSorter((t, free, lanes) => {
    const item = line.step(t, free, lanes);
    if (item) {
      assert.ok(free);
      assert.equal(item.epc, item.scan.epc);
      assert.equal(item.lane.id, item.scan.lane);
      seen.push(item);
    }
    return item;
  });
  return { stock, line, ring, seen };
}
test("one source pallet supplies three break-pack cartons and nine uniquely scanned full cases", () => {
  const { stock, line, ring, seen } = model(1);
  ring.advance(120, 0);
  assert.equal(stock.shipped, 1);
  assert.equal(line.repack, 3);
  assert.equal(line.labeled, 9);
  assert.equal(line.read, 9);
  assert.equal(ring.induced, 9);
  assert.equal(new Set(seen.map((x) => x.epc)).size, 9);
  assert.deepEqual(
    seen.map((x) => x.id),
    [1, 2, 3, 5, 6, 7, 9, 10, 11],
  );
  for (const item of seen) {
    assert.equal(item.pallet, "INIT-1");
    assert.equal(item.scan.slot, "FR0");
    assert.equal(item.scan.status, item.lane.live ? "已装车" : "已码托");
  }
  assert.equal(ring.inFlight, 0);
});
test("blocked ring holds the reader, stops pallet release and resumes without duplicate EPCs", () => {
  const { stock, line, ring, seen } = model(60);
  ring.lanes.forEach((l) => (l.open = false));
  ring.advance(160, 0);
  assert.equal(ring.inFlight, 48);
  assert.equal(line.blocked, true);
  const checkpoint = [stock.shipped, line.read, line.clock];
  ring.advance(300, 0);
  assert.deepEqual([stock.shipped, line.read, line.clock], checkpoint);
  ring.lanes.forEach((l) => (l.open = true));
  ring.advance(1400, 1080);
  assert.equal(stock.shipped, 60);
  assert.equal(line.read, 540);
  assert.equal(new Set(seen.map((x) => x.epc)).size, 540);
  assert.equal(ring.lanes.reduce((n, l) => n + l.count, 0) + line.repack, 720);
});
test("disabling VNA releases cannot create phantom sorter cartons", () => {
  const { stock, line, ring } = model(12);
  stock.auto = false;
  ring.advance(540, 0);
  assert.equal(line.total, 0);
  assert.equal(ring.induced, 0);
  stock.auto = true;
  ring.advance(1080, 540);
  assert.equal(ring.induced, 108);
});
