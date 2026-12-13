const { test } = require("node:test");
const assert = require("node:assert/strict");
const vm = require("node:vm"),
  path = require("node:path"),
  fs = require("node:fs");
const src = ["inventory", "fulfillment", "sorter", "outbound"]
  .map((n) =>
    fs.readFileSync(
      path.join(__dirname, "../frontend/warehouse", n + ".js"),
      "utf8",
    ),
  )
  .join("\n");
const { Inventory, ShippingSorter, OutboundLine, Fulfillment } =
  vm.runInNewContext(
    src + "\n;({Inventory,ShippingSorter,OutboundLine,Fulfillment})",
  );
function build(n) {
  const inventory = new Inventory(
    Array.from({ length: n }, (_, i) => ({ code: "X" + i, l: 0 })),
  );
  const east = new Fulfillment(),
    line = new OutboundLine(inventory, east);
  const ring = new ShippingSorter(
    (tick, free, lanes) => line.step(tick, free, lanes),
    east,
  );
  return { inventory, east, line, ring };
}
function audit({ inventory, east, line, ring }) {
  assert.equal(east.parcels.length + east.loaded, line.repack * 2);
  assert.equal(line.total, inventory.shipped * 12);
  assert.ok(
    east.picked >= east.checked &&
      east.checked >= east.sealed &&
      east.sealed >= east.loaded,
  );
  assert.equal(east.current, east.departed + east.moves.length);
  assert.equal(
    east.departed,
    east.docks.reduce((a, b) => a + b, 0),
  );
  assert.equal(
    ring.induced,
    ring.inFlight + ring.lanes.reduce((s, l) => s + l.count, 0),
  );
  for (let i = 0; i < 3; i++)
    assert.equal(
      ring.lanes[i + 3].count,
      12 * (east.docks[i] + east.moves.filter((m) => m.index === i).length) +
        east.pending[i].length,
    );
}
test("16 pallets close out as 72 live cases, six full pallets and 96 parcels", () => {
  const m = build(16);
  m.ring.advance(600, 540);
  audit(m);
  assert.equal(m.east.loaded, 96);
  assert.equal(m.east.departed, 6);
  assert.equal(m.east.log.length, 72 + 6 + 96);
  const boxes = m.east.log
    .filter((r) => r.door !== "PARCEL")
    .flatMap((r) => r.boxes);
  const parcels = m.east.log.filter((r) => r.door === "PARCEL");
  assert.equal(new Set(boxes).size, 144);
  assert.equal(new Set(parcels.map((r) => r.bill)).size, 96);
  assert.ok(parcels.every((r) => r.boxes[0] % 4 === 0));
  assert.ok(boxes.every((n) => n % 4 !== 0));
  assert.equal(new Set(m.east.log.flatMap((r) => r.tags)).size, 144);
});
test("no phantom loads, losses or duplicate dispatch after chute holds and shift boundaries", () => {
  const m = build(720);
  const bills = new Set();
  const record = m.east.record.bind(m.east);
  m.east.record = (...args) => {
    assert.ok(!bills.has(args[2]));
    bills.add(args[2]);
    record(...args);
  };
  for (let t = 0; t < 8100; t += 6) {
    for (let i = 0; i < 6; i++)
      m.ring.lanes[i].open =
        t > 5900 || (t % 450 > 80 && i !== Math.floor(t / 96) % 6);
    m.ring.advance(t, Math.floor(t / 540) * 540);
    audit(m);
  }
  m.ring.advance(20000, 19980);
  audit(m);
  assert.equal(m.east.loaded, 4320);
  assert.equal(m.east.departed, 270);
  assert.equal(m.east.log.length, 300);
  assert.equal(m.ring.inFlight, 0);
  assert.equal(m.east.moves.length, 0);
});
test("one incomplete pallet is retained until the twelfth distinct case arrives", () => {
  const f = new Fulfillment();
  for (let i = 0; i < 11; i++) f.collect(0, { id: i }, i);
  f.advance(100);
  assert.equal(f.current, 0);
  assert.equal(f.pending[0].length, 11);
  f.collect(0, { id: 11 }, 101);
  for (let i = 101; i < 145; i++) f.advance(i);
  assert.equal(f.current, 1);
  assert.equal(f.departed, 1);
  assert.equal(f.log[0].boxes.length, 12);
});
test("successive pallets wait for their dock to clear", () => {
  const f = new Fulfillment();
  for (let i = 0; i < 24; i++) f.collect(0, { id: i }, i);
  const [first, second] = f.moves;
  assert.ok(second.stage >= first.finish);
  for (let i = 24; i <= second.finish; i++) f.advance(i);
  assert.equal(f.docks[0], 2);
});
