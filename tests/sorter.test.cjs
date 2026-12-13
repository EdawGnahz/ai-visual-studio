const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
const { ShippingSorter, loopAt } = vm.runInNewContext(
  fs.readFileSync(
    path.join(__dirname, "../frontend/warehouse/sorter.js"),
    "utf8",
  ) + "\n;({ShippingSorter,loopAt})",
);
function testRing() {
  let id = 0;
  return new ShippingSorter((tick, free, lanes) =>
    free ? { lane: lanes[id % 6], id: id++ } : null,
  );
}
function audit(s) {
  const all = [
    ...s.carriers.filter(Boolean),
    ...s.lanes.flatMap((l) => l.flow.map(({ item }) => item)),
  ];
  assert.equal(new Set(all.map((x) => x.id)).size, all.length);
  assert.equal(
    s.induced,
    s.inFlight + s.lanes.reduce((n, l) => n + l.count, 0),
  );
  for (const l of s.lanes) assert.ok(l.flow.every((e) => e.item.lane === l));
}
test("closed loop and aligned live / pallet exits", () => {
  const s = testRing();
  for (let k = -48; k <= 48; k++) {
    assert.deepEqual(loopAt(k), loopAt(k + 48));
    const a = loopAt(k),
      b = loopAt(k + 1);
    assert.ok(Math.hypot(b.x - a.x, b.z - a.z) < 1.2);
  }
  for (let i = 0; i < 3; i++) {
    const a = loopAt(s.lanes[i].exit),
      b = loopAt(s.lanes[i + 3].exit);
    assert.ok(Math.abs(a.x - b.x) < 0.001);
    assert.equal(a.z, -2);
    assert.equal(b.z, 6);
  }
});
test("blocked lanes recirculate, full ring stops induction, recovery conserves boxes", () => {
  const s = testRing();
  for (const l of s.lanes) l.open = false;
  s.advance(100, 0);
  audit(s);
  const before = s.induced;
  assert.equal(s.inFlight, 48);
  s.advance(300, 0);
  assert.equal(s.induced, before);
  assert.ok(s.lanes.every((l) => l.passed > 0));
  for (const l of s.lanes) l.open = true;
  for (let i = 301; i <= 540; i++) {
    s.advance(i, 0);
    audit(s);
  }
  assert.ok(s.lanes.every((l) => l.today > 12));
  s.advance(540, 540);
  assert.ok(s.lanes.every((l) => l.today === 0));
  audit(s);
});
test("single paused chute drains while other lanes keep running and shifts preserve WIP", () => {
  const s = testRing();
  s.lanes[1].open = false;
  s.advance(12, 0);
  const stop = s.lanes[1].count;
  s.advance(86, 0);
  assert.equal(s.lanes[1].count, stop);
  assert.ok(s.lanes[0].today > 0);
  s.lanes[1].open = true;
  for (let day = 0; day < 12; day++) {
    s.advance(540 * (day + 1), 540 * day);
    audit(s);
    assert.ok(s.lanes.every((l) => l.today > 0));
  }
});
