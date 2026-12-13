const { test } = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const src = ["automation", "network"]
  .map((name) =>
    fs.readFileSync(
      path.join(__dirname, "../frontend/warehouse", name + ".js"),
      "utf8",
    ),
  )
  .join("\n");
const { BoxCrane, TransferNetwork } = Function(
  src + "\nreturn {BoxCrane,TransferNetwork}",
)();
const build = () =>
  new TransferNetwork(
    Array.from({ length: 36 }, (_, i) => new BoxCrane(i, false)),
  );
const sum = (list, fn) => list.reduce((n, c) => n + fn(c), 0);
function audit(p) {
  const ms = p.machines,
    cells = p.cells;
  assert.equal(
    p.countIn,
    sum(ms, (c) => c.inbound + Number(!!c.received)) +
      p.inbox.filter(Boolean).length,
  );
  assert.equal(
    p.countOut,
    sum(ms, (c) => c.sent),
  );
  assert.equal(p.countOut, p.road.length + p.arrivals);
  assert.equal(
    p.arrivals,
    sum(
      cells,
      (c) => c.queue.length + Number(!!c.job && c.job.sorted == null) + c.done,
    ),
  );
  assert.equal(
    sum(cells, (c) => c.done),
    p.delivered +
      sum(cells, (c) => c.loads.flat().length) +
      sum(p.collectors, (a) => a.task?.items.length || 0),
  );
  for (const c of cells) {
    assert.ok(c.queue.length + c.reserved <= 3);
    assert.ok(c.loads.every((b) => b.length <= 3));
    assert.equal(
      c.reserved,
      p.road.filter((o) => o.cell === c.i).length +
        ms.filter((m) => m.column === c.i && m.permit).length,
    );
  }
  for (const c of ms) {
    assert.equal(c.stored, c.slots.filter(Boolean).length);
    assert.equal(
      c.stored,
      c.initial + c.inbound - c.sent + (c.changed ? (c.put ? 1 : -1) : 0),
    );
    assert.equal(new Set(c.slots.filter(Boolean)).size, c.stored);
  }
}
test("one carton keeps its ID through induction, rack, bridge, robot, chute and collection", () => {
  const p = build();
  audit(p);
  const tracked = p.inbox.filter(Boolean);
  p.advance(400);
  audit(p);
  const done = tracked.filter((o) => o.delivered != null);
  assert.ok(done.length >= 4);
  for (const o of done) {
    const times = [
      o.born,
      o.accepted,
      o.stored,
      o.sent,
      o.arrived,
      o.sorted,
      o.collected,
      o.delivered,
    ];
    assert.ok(
      times.every((v, i) => Number.isFinite(v) && (!i || v > times[i - 1])),
    );
    assert.equal(p.machines[o.index].slots.includes(o.serial), false);
    assert.equal(o.id, p.machines[o.index].id + "-" + o.serial);
  }
});
test("full bins block releases and resume without phantom boxes or overflow", () => {
  const p = build();
  p.collecting = false;
  p.advance(750);
  audit(p);
  assert.ok(p.machines.every((c) => c.blocked));
  const sent = p.countOut;
  p.advance(1000);
  assert.equal(p.countOut, sent);
  audit(p);
  p.collecting = true;
  p.advance(1800);
  audit(p);
  assert.ok(p.countOut > sent + 200);
  assert.ok(p.cells.every((c) => c.done > 0 && c.bin.every((x) => x > 0)));
  assert.ok(p.collectors.every((c) => c.done > 0));
});
test("feed, crane and cell holds preserve work across shift boundaries", () => {
  const p = build(),
    c = p.machines[20],
    cell = p.cells[3];
  p.enabled = false;
  c.frozen = true;
  cell.frozen = true;
  const state = [p.countIn, c.clock, cell.clock];
  p.advance(541);
  assert.deepEqual([p.countIn, c.clock, cell.clock], state);
  audit(p);
  p.enabled = true;
  c.frozen = cell.frozen = false;
  p.advance(1080);
  audit(p);
  assert.ok(c.clock > state[1] && p.countIn > state[0]);
});
test("discrete simulation agrees across frame rates and long time jumps", () => {
  const a = build(),
    b = build();
  a.advance(545);
  for (let n = 1; n <= 5450; n++) b.advance(n / 10);
  audit(a);
  audit(b);
  assert.deepEqual(
    a.archive.map((o) => o.id),
    b.archive.map((o) => o.id),
  );
  assert.equal(a.delivered, b.delivered);
});

test("a vehicle finishes its current pickup before maintenance and resumes after charging", () => {
  const p = build(),
    amr = p.collectors.find((a) => a.task);
  assert.ok(amr);
  amr.offline = true;
  const done = amr.done,
    delivered = p.delivered,
    sent = p.countOut;
  p.advance(100);
  assert.equal(amr.done, done + 1);
  assert.equal(
    p.hourly.reduce((n, h) => n + h.out, 0),
    p.countOut - sent,
  );
  assert.equal(
    p.hourly.reduce((n, h) => n + h.delivered, 0),
    p.delivered - delivered,
  );
  amr.battery = 21;
  p.advance(101);
  assert.ok(amr.charging);
  amr.offline = false;
  p.advance(200);
  assert.ok(!amr.charging && amr.done > done + 1);
  audit(p);
});
