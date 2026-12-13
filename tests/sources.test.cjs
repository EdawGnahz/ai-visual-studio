const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = [
  "inventory",
  "fulfillment",
  "sorter",
  "outbound",
  "sku",
  "sources",
  "automation",
  "network",
]
  .map((name) =>
    fs.readFileSync(
      path.join(__dirname, "../frontend/warehouse", name + ".js"),
      "utf8",
    ),
  )
  .join("\n");
const {
  Inventory,
  Fulfillment,
  ShippingSorter,
  OutboundLine,
  ApparelOrders,
  BoxCrane,
  TransferNetwork,
  CartonSupply,
  vnaVariant,
  asrsVariant,
} = Function(
  src +
    "\nreturn {Inventory,Fulfillment,ShippingSorter,OutboundLine,ApparelOrders,BoxCrane,TransferNetwork,CartonSupply,vnaVariant,asrsVariant}",
)();
function build() {
  const stock = new Inventory(
    Array.from({ length: 432 }, (_, i) => ({ l: 0, code: "R" + i })),
  );
  const fleet = new Fulfillment(),
    line = new OutboundLine(stock, fleet);
  const ring = new ShippingSorter((...args) => line.step(...args), fleet);
  const plant = new TransferNetwork(
    Array.from({ length: 36 }, (_, i) => new BoxCrane(i, false)),
  );
  const apparel = (fleet.apparel = new ApparelOrders()),
    inv = apparel.inventory;
  const desk = new CartonSupply(inv, stock, plant);
  return { stock, fleet, line, ring, plant, apparel, inv, desk };
}
function audit({ plant, inv, desk, stock, line }) {
  assert.equal(
    plant.countOut,
    plant.road.length + plant.arrivals + plant.diverted,
  );
  assert.equal(line.total, stock.shipped * 12);
  assert.equal(
    inv.cells.reduce((sum, c) => sum + c.received, 0),
    6 * (desk.receipts.VNA + desk.receipts["AS/RS"]),
  );
  for (const c of inv.cells) {
    assert.equal(c.faceUnits.length, c.face);
    assert.equal(c.backUnits.length, c.back);
    assert.equal(
      c.opening + c.received + c.adjustment,
      c.face + c.back + (c.moving?.qty || 0) + c.picked,
    );
    assert.ok(c.back <= 18 && c.held <= c.face);
    for (const u of [
      ...c.backUnits,
      ...c.faceUnits,
      ...(c.moving?.units || []),
    ])
      if (u?.task) assert.equal(u.task.variant, c.variant);
  }
  for (const c of plant.cells)
    assert.equal(
      c.reserved,
      plant.road.filter((o) => o.cell === c.i && !o.restock).length +
        plant.machines.filter((m) => m.column === c.i && m.permit).length,
    );
}
test("frozen sources do not create simulated receipts; only unassigned manual requests cancel", () => {
  const m = build(),
    { stock, plant, ring, inv, desk } = m;
  inv.automatic = false;
  stock.auto = false;
  for (const crane of plant.machines) crane.frozen = true;
  ring.advance(1, 0);
  const [a, b] = inv.cells.filter((c) => c.back <= 12);
  assert.ok(inv.receive(a, "VNA"));
  assert.ok(inv.receive(b, "AS/RS"));
  assert.equal(inv.receive(a, "VNA"), false);
  ring.advance(160, 0);
  assert.equal(a.received + b.received, 0);
  assert.equal(desk.pending.length, 2);
  assert.ok(desk.cancel(a));
  assert.equal(desk.cancel(a), false);
  assert.ok(inv.receive(a, "VNA"));
  const t = a.incoming,
    u = b.incoming;
  stock.auto = true;
  for (const c of plant.machines) c.frozen = false;
  ring.advance(350, 0);
  assert.equal(a.received, 6);
  assert.equal(b.received, 6);
  assert.equal(t.source, "VNA");
  assert.equal(u.source, "AS/RS");
  assert.equal(desk.handoff(t, 360), false);
  assert.equal(desk.cancel(a), false);
  assert.ok(t.assigned < t.handoff && t.handoff < t.arrived);
  assert.ok(u.assigned < u.handoff && u.handoff < u.arrived);
  audit(m);
});
test("VNA loose cartons and AS/RS bridge transfers split exactly once, with source identity through loading", () => {
  const m = build(),
    { fleet, desk, ring, line, plant } = m;
  const tasks = new Map(),
    bills = new Map(),
    cartons = new Set();
  const record = fleet.record.bind(fleet);
  fleet.record = (...args) => {
    const r = record(...args);
    bills.set(r.bill, r);
    return r;
  };
  for (let minute = 0; minute <= 3240; minute += 9) {
    ring.advance(minute, Math.floor(minute / 540) * 540);
    if (minute % 90 === 0) audit(m);
    for (const t of desk.live)
      if (t.assigned != null && !tasks.has(t.id)) {
        tasks.set(t.id, t);
        assert.ok(!cartons.has(t.carton));
        cartons.add(t.carton);
        if (t.source === "VNA")
          assert.equal(
            t.variant,
            vnaVariant(t.pallet, Number(t.carton.slice(-2)) - 1),
          );
        else
          assert.equal(
            t.variant,
            asrsVariant(t.crane, Number(t.carton.split("-").at(-1))),
          );
      }
  }
  const received = [...tasks.values()].filter((t) => t.arrived != null);
  assert.equal(received.length, desk.receipts.VNA + desk.receipts["AS/RS"]);
  assert.ok(plant.diverted > 50 && desk.receipts.VNA > 50);
  assert.ok(desk.sent > 100);
  for (const t of tasks.values()) {
    if (t.ctn) assert.ok(!bills.has("PK-" + t.ctn + "-1"));
    for (const u of t.units)
      if (u.loaded != null) {
        const r = bills.get(u.bill);
        assert.equal(r.origin, t.carton);
        assert.equal(r.task, t.id);
        assert.equal(r.truck, u.truck);
        assert.equal(r.slot, t.slot);
        assert.equal(r.sku, t.sku);
      }
  }
  const diverted = [...tasks.values()].filter(
    (t) => t.source === "VNA" && t.handoff != null,
  ).length;
  assert.equal(
    2 * (line.repack - diverted),
    fleet.parcels.filter((p) => !p.garment).length +
      [...bills.values()].filter((b) => b.bill.startsWith("PK-")).length,
  );
  assert.ok(
    [...bills.values()].some((r) => r.lines?.length === 12 && r.units === 72),
  );
  assert.ok(line.scans.every((s) => s.sku && s.caseId && s.units === 6));
});
test("a partial cycle count loss closes affected pieces without changing earlier shipments", () => {
  const m = build(),
    { ring, inv, desk } = m;
  ring.advance(800, 540);
  const c = inv.cells.find(
    (c) => c.faceUnits.some((u) => u?.task) && !c.held && !c.moving,
  );
  assert.ok(c);
  const tracked = c.faceUnits.filter((u) => u?.task);
  assert.ok(inv.startCount(c));
  assert.ok(inv.submitCount(c, 0));
  assert.ok(inv.resolveCount(c, true));
  assert.ok(tracked.every((u) => u.state === "盘亏"));
  assert.ok(desk.history.length <= 120);
  audit(m);
});
test("a missing AS/RS SKU does not block the first available compatible request", () => {
  const { inv, desk, plant } = build(),
    c = plant.machines[0];
  const [x, y] = inv.cells.slice(0, 2);
  for (const cell of [x, y]) {
    cell.back = 6;
    assert.ok(desk.request(cell, "AS/RS"));
  }
  c.slots.fill(0);
  const serial = Array.from({ length: 64 }, (_, i) => i + 1).find(
    (n) => asrsVariant(c.index, n) === y.variant,
  );
  c.slots[11] = serial;
  c.slots[0] = serial + 64;
  const choice = desk.assignCrane(c);
  assert.equal(choice.slot, 11);
  assert.equal(choice.task.cell, y.i);
  assert.deepEqual(
    desk.pending.map((t) => t.cell),
    [x.i],
  );
});
