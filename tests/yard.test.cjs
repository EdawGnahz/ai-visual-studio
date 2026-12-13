const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  vm = require("node:vm"),
  path = require("node:path");
const src = ["yard", "sorter", "fulfillment"]
  .map((name) =>
    fs.readFileSync(
      path.join(__dirname, "../frontend/warehouse", name + ".js"),
      "utf8",
    ),
  )
  .join("\n");
const { YardDock, ShippingSorter, Fulfillment } = vm.runInNewContext(
  src + "\n;({YardDock,ShippingSorter,Fulfillment})",
);
function build() {
  const fleet = new Fulfillment();
  let id = 0;
  const ring = new ShippingSorter(
    (tick, free, lanes) =>
      tick >= 0 && free && id < 123
        ? { id: ++id, lane: lanes[0], epc: "E" + id }
        : null,
    fleet,
  );
  const lane = ring.lanes[0],
    dock = (lane.dock = new YardDock(2));
  return {
    lane,
    dock,
    fleet,
    run: (tick) => ring.advance(tick * 0.6, Math.floor(tick / 900) * 540),
    ring,
  };
}
test("late truck holds the 61st case on the ring and records distinct trailer loads", () => {
  const { lane, dock, fleet, run, ring } = build();
  dock.schedule(0, 900);
  run(920);
  assert.equal(dock.state(920), "待车");
  assert.equal(lane.count, 60);
  assert.equal(lane.flow.length, 0);
  assert.ok(lane.passed > 0);
  dock.schedule(920, 0);
  run(921);
  assert.equal(dock.state(921), "倒车靠台");
  run(3000);
  assert.equal(dock.trips, 2);
  assert.equal(ring.inFlight, 0);
  assert.equal(new Set(fleet.log.map((r) => r.tags[0])).size, 123);
  for (const [id, count] of [
    ["Y3-001", 60],
    ["Y3-002", 60],
    ["Y3-003", 3],
  ])
    assert.equal(fleet.log.filter((r) => r.truck === id).length, count);
});
test("repair leaves manual holds intact and only drains committed cartons", () => {
  const { lane, run, ring } = build();
  run(35);
  const committed = lane.count + lane.flow.length;
  lane.fault = true;
  run(400);
  assert.equal(lane.count, committed);
  lane.open = false;
  lane.fault = false;
  run(910);
  assert.equal(lane.count, committed);
  lane.open = true;
  run(3000);
  assert.equal(lane.count, 123);
  assert.equal(ring.inFlight, 0);
});
test("adjacent docks share a single approach road", () => {
  const road = { free: 0 },
    a = new YardDock(0, road),
    b = new YardDock(1, road);
  a.loaded(500, 60);
  b.loaded(501, 60);
  assert.equal(b.exit, 514);
  for (let i = 502; i <= 560; i++) {
    a.step(i);
    b.step(i);
    if (i === 528) assert.deepEqual([a.back, b.back], [528, null]);
    if (i === 544) assert.deepEqual([a.trips, b.back], [1, 544]);
  }
  assert.equal(b.trips, 1);
});
