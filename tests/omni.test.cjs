const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const {
  omniFlow,
  omniStaging,
  omniDoor,
  omniColumns,
  omniDock,
  linkX,
  aisleX,
} = require("../frontend/warehouse/omni-flow.js");
const {
  rackSpec,
  rackRows,
  rackPose,
} = require("../frontend/warehouse/omni-racks.js");
const { verseSite } = require("../frontend/warehouse/verse-layout.js");
const { BoxCrane, TransferNetwork, bridgeAllocation } = Function(
  ["automation", "network"]
    .map((n) =>
      fs.readFileSync(
        path.join(__dirname, "../frontend/warehouse/" + n + ".js"),
        "utf8",
      ),
    )
    .join("\n") + "\nreturn {BoxCrane,TransferNetwork,bridgeAllocation}",
)();
const build = () =>
  new TransferNetwork(
    Array.from({ length: 36 }, (_, i) => new BoxCrane(i, false)),
  );
const near = (a, b) =>
  assert.ok(Math.abs(a - b) < 0.0001, a + " differs from " + b);
const sum = (values) => values.reduce((a, b) => a + b, 0);
test("OMNI receiving sits in the southwest beside QA, west of all dispatch chutes", () => {
  const qa = verseSite[0].levels[0].find((a) => a[1] === "qa")[2];
  for (let i = 0; i < 4; i++) {
    const [x, , z] = omniFlow.incoming(
      { ...bridgeAllocation(i), born: 0 },
      0,
    ).p;
    assert.equal(x, omniDoor(i));
    assert.ok(z > 0 && x < omniDock(0));
    assert.ok(Math.abs(x * 0.65 - qa.x) < 6);
  }
  const marks = omniStaging();
  assert.deepEqual(
    Object.values(marks).map((a) => a.length),
    [300, 84, 252, 255],
  );
  assert.equal(
    new Set(
      Object.values(marks)
        .flat()
        .map(([x, z]) => x + "," + z),
    ).size,
    891,
  );
  for (let k = 0; k < 10; k++)
    for (const side of [-1, 1])
      assert.equal(
        marks.chutes.filter(
          ([x, z, j]) => j === k && Math.sign(x - omniDock(k)) === side,
        ).length,
        15,
      );
});
test("both shoe floors have single and double bays with four mesh pitches and clear headroom", () => {
  for (let floor of [1, 2])
    for (let mode of ["refill", "pickShoe", "pack", "rack"])
      assert.ok(verseSite[0].levels[floor].some((a) => a[1] === mode));
  for (let floor of [3, 4])
    assert.ok(verseSite[0].levels[floor].some((a) => a[1] === "pallet"));
  const rows = rackRows();
  assert.deepEqual([...new Set(rows.map((r) => r.depth))], [0.8, 1.8]);
  assert.deepEqual(
    rackSpec.widths.map((n) => rackSpec.span / n),
    [10, 6, 5, 4],
  );
  assert.deepEqual(rackSpec.clearance, [0.42, 0.82, 0.82]);
  near(sum(rackSpec.clearance) + 3 * rackSpec.beam, 2.3);
  for (let j = 1; j < rows.length; j++) {
    const a = rows[j - 1],
      b = rows[j];
    near(b.z - a.z - (a.depth + b.depth) / 2, 1.8);
  }
  near(rackPose(4).z, (rows[5].z + rows[6].z) / 2);
});
test("400 consecutive actual allocations give 300 west, 100 east and 200 per floor", () => {
  const p = build();
  const cells = [];
  while (p.countIn < 400) {
    p.advance(p.time + 1.5);
    assert.ok(p.time < 600);
  }
  const { west, east, spiral, direct, lines } = p.bridge;
  assert.deepEqual([west, east, spiral, direct], [300, 100, 200, 100]);
  assert.deepEqual(lines, [67, 67, 67, 67, 66, 66]);
  for (const c of p.machines)
    cells.push(c.inbound + Number(!!c.received) + Number(!!p.inbox[c.index]));
  assert.deepEqual([sum(cells.slice(0, 18)), sum(cells.slice(18))], [200, 200]);
  assert.ok(cells.every(Boolean));
});
test("blocked floor holds its turn and simulated shifts conserve all cartons", () => {
  const p = build(),
    n = p.countIn,
    blocked = Number(bridgeAllocation(n).upper);
  for (const c of p.machines) c.frozen = c.floor === blocked;
  p.advance(10);
  assert.equal(p.countIn, n);
  for (const c of p.machines) c.frozen = false;
  for (const t of [540, 1080, 1620]) {
    p.advance(t);
    const a = p.bridge;
    assert.equal(a.west + a.east, p.countIn);
    assert.equal(a.west, a.spiral + a.direct);
    assert.equal(a.spiral, Math.ceil(p.countIn / 2));
    assert.equal(a.whole + a.each, p.countOut);
    assert.equal(sum(a.docks) + p.transfers.length, p.countOut);
    const ids = new Set();
    for (const o of [...p.transfers, ...p.inbox.filter(Boolean)]) {
      assert.ok(!ids.has(o.id));
      ids.add(o.id);
      if (o.sent != null)
        assert.equal(o.outSide, o.restock || o.bin === 0 ? -1 : 1);
      else assert.equal(o.index >= 18, o.upper);
    }
  }
});
// Check every handoff in common campus coordinates, with exploded views closed.
function campus({ deck, p: [x, y, z] }) {
  const b = verseSite[Number(deck.startsWith("A"))],
    u = deck === "G" ? 0.65 : 1;
  return [b.x + x * u, y * u + b.h * Number(deck[1] || 0), b.z + z * u];
}
function continuous(fn, o, times) {
  for (const t of times) {
    const before = campus(fn(o, t - 1e-7)),
      after = campus(fn(o, t));
    before.forEach((n, k) => near(n, after[k]));
  }
}
test("each of six northbound lines climbs to OMNI 2F and keeps its route to the assigned lower ring", () => {
  const lanes = new Set();
  for (let n = 0; n < 72; n++) {
    const o = { ...bridgeAllocation(n), born: 0, cell: n % 18, route: [[55]] };
    const at = (t) => omniFlow.incoming(o, t);
    assert.equal(at(18).deck, "P1");
    lanes.add(at(18).p[0]);
    assert.equal(at(23).deck, "A0");
    near(at(23).p[0], linkX(o.inSide, false));
    assert.equal(at(41).deck, o.upper ? "A1" : "A0");
    near(at(55).p[1], 1);
    near(at(55).p[0], aisleX(o.cell));
    continuous(omniFlow.incoming, o, [4, 9, 18, 23, 26, 30, 39, 40, 55]);
  }
  assert.equal(lanes.size, 6);
});
test("each upper ring dispatches whole cases west and picking cartons east to the correct OMNI floor", () => {
  for (let index = 0; index < 36; index++)
    for (let outSide of [-1, 1])
      for (let dock = 0; dock < 10; dock++) {
        const o = { sent: 0, index, outSide, dock, cell: index % 18 };
        const at = (t) => omniFlow.outgoing(o, t);
        near(at(0).p[1], 3.55);
        near(at(12).p[0], linkX(outSide, true));
        assert.equal(at(15).deck, index >= 18 ? "P2" : "P1");
        assert.match(at(22).state, outSide === 1 ? /零拣/ : /整箱/);
        assert.equal(at(47).p[0], omniDock(dock));
        continuous(omniFlow.outgoing, o, [12, 15, 21, 26, 29, 30, 35, 42, 47]);
      }
});

test("six inbound lines clear every structural column", () => {
  const columns = omniColumns();
  assert.equal(columns.length, 40);
  const lines = omniFlow.tracks.filter(
    (t) => t.deck === "G" && t.nodes.at(-1)[2] === -46,
  );
  assert.equal(lines.length, 6);
  for (const { path } of lines)
    for (let d = 0; d < path.length; d += 0.1) {
      const [x, , z] = path.at(d);
      for (const [u, v] of columns) assert.ok(Math.hypot(u - x, v - z) > 1);
    }
});
