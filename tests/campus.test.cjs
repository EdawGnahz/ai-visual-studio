const { test } = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
const src = ["sku", "automation", "fulfillment"]
  .map((n) =>
    fs.readFileSync(
      path.join(__dirname, "../frontend/warehouse", n + ".js"),
      "utf8",
    ),
  )
  .join("\n");
const { BoxCrane, ApparelOrders, Fulfillment } = vm.runInNewContext(
  src + "\n;({BoxCrane,ApparelOrders,Fulfillment})",
);
test("two 20 m floors with 18 independent double-sided aisles on each", () => {
  const list = Array.from({ length: 36 }, (_, i) => new BoxCrane(i));
  assert.equal(new Set(list.map((c) => c.id)).size, 36);
  for (const base of [0, 20])
    assert.equal(
      new Set(list.filter((c) => c.base === base).map((c) => c.x)).size,
      18,
    );
  assert.equal(
    list.reduce((n, c) => n + c.slots.length, 0),
    27648,
  );
  for (const c of list) {
    for (let k = 0; k < 400; k++) {
      c.step(0.55);
      const p = c.pose();
      assert.ok(p.y >= c.base && p.y + 0.7 < c.base + 20);
      assert.ok(Math.abs(p.fork) <= 1.46);
      if (p.fork !== 0) assert.ok(Math.abs(p.z - c.z) < 0.00001);
      assert.equal(
        c.stored,
        c.initial + c.inbound - c.sent + (c.changed ? (c.put ? 1 : -1) : 0),
      );
    }
    const ids = c.slots.filter(Boolean);
    assert.equal(c.stored, ids.length);
    assert.equal(new Set(ids).size, ids.length);
    assert.ok(c.inbound > 0 && c.sent > 0);
  }
});
test("single machine pause holds its task and large time jumps preserve state", () => {
  const a = new BoxCrane(21),
    b = new BoxCrane(21);
  a.frozen = true;
  a.step(350);
  assert.equal(a.clock, b.clock);
  a.frozen = false;
  a.step(5400);
  for (let n = 0; n < 5400; n++) b.step(1);
  assert.deepEqual(a.slots, b.slots);
  assert.equal(a.seq, b.seq);
});
test("garment orders use both floors and every chute, merge once, and load once", () => {
  const fleet = new Fulfillment(),
    w = (fleet.apparel = new ApparelOrders());
  for (let t = 0; t < 420; t++) {
    if (t % 3 === 2)
      fleet.parcels.push({ id: "test" + t, start: t, source: t });
    fleet.advance(t);
    assert.equal(w.counter, w.active.length + w.waiting.length + w.released);
    assert.equal(
      w.released,
      fleet.log.filter((r) => r.bill.startsWith("FW-")).length +
        fleet.parcels.filter((p) => p.garment).length,
    );
    assert.equal(
      new Set(fleet.parcels.map((p) => p.start)).size,
      fleet.parcels.length,
    );
  }
  assert.ok(w.sorted.every((n) => n > 0));
  assert.equal(
    new Set(
      fleet.log.filter((r) => r.bill.startsWith("FW-")).map((r) => r.chute),
    ).size,
    6,
  );
  assert.ok(w.picked.every((n) => n > 0));
  assert.equal(new Set(fleet.log.map((r) => r.bill)).size, fleet.log.length);
  assert.equal(
    new Set(
      fleet.log.filter((r) => r.bill.startsWith("FW-")).map((r) => r.pallet),
    ).size,
    8,
  );
});
