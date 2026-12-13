// The same deterministic manifest is used at receiving, in storage and at issue.
// A carton contains six units of one variant, never a substitute size.
const caseUnits = 6;
function vnaVariant(pallet, n) {
  const number =
    typeof pallet === "number" ? pallet : Number(pallet.slice(5)) + 17;
  return (number * 13 + n * 17) % 64;
}
function vnaCase(pallet, n) {
  return (
    "V-" +
    (typeof pallet === "number" ? "P" + pallet : pallet) +
    "-" +
    String(n + 1).padStart(2, "0")
  );
}
const asrsVariant = (index, serial) => (index * 19 + serial * 7) % 64;
function asrsSlot(crane, slot) {
  return (
    crane.id +
    "-" +
    (slot < 384 ? "L" : "R") +
    ((slot % 24) + 1) +
    "-" +
    (Math.floor((slot % 384) / 24) + 1)
  );
}
class CartonSupply {
  constructor(inventory, stock, plant) {
    this.inv = inventory;
    this.stock = stock;
    this.plant = plant;
    this.serial = 0;
    this.pending = [];
    this.live = new Set();
    this.history = [];
    this.receipts = { VNA: 0, "AS/RS": 0 };
    this.sent = 0;
    this.time = 0;
    inventory.supply = this;
    stock.supply = this;
    plant.supplyDesk = this;
    for (const crane of plant.machines)
      crane.chooseCase = (c) => this.assignCrane(c);
    for (const c of inventory.cells) {
      c.faceUnits = Array(c.face).fill(null);
      c.backUnits = Array(c.back).fill(null);
    }
  }
  request(c, source = "") {
    if (
      c.incoming ||
      c.back + caseUnits > reserveCapacity ||
      !["", "VNA", "AS/RS"].includes(source)
    )
      return false;
    const task = {
      id: "RPL-" + String(++this.serial).padStart(4, "0"),
      source: source || (c.floor ? "AS/RS" : "VNA"),
      manual: !!source,
      cell: c.i,
      variant: c.variant,
      sku: c.sku,
      slot: c.slot,
      created: this.time,
      status: "等待调箱",
      units: [],
    };
    c.incoming = task;
    this.pending.push(task);
    this.live.add(task);
    this.inv.event(c, "申请调箱", task.id);
    return true;
  }
  cancel(c) {
    const task = c.incoming,
      i = this.pending.indexOf(task);
    if (i < 0 || !task.manual) return false;
    this.pending.splice(i, 1);
    this.live.delete(task);
    c.incoming = null;
    this.inv.event(c, "取消申请", task.id);
    return true;
  }
  matches(t, source) {
    return (
      t.source === source ||
      (!t.manual && this.time - Math.max(0, t.created) >= 60)
    );
  }
  assign(t, source, carton, slot, at, origin) {
    const i = this.pending.indexOf(t);
    if (i < 0) throw Error("Duplicate allocation " + t.id);
    this.pending.splice(i, 1);
    Object.assign(t, {
      source,
      carton,
      from: slot,
      assigned: at,
      origin,
      status: source === "VNA" ? "整托出库" : "堆垛机取箱",
    });
    this.inv.event(this.inv.cells[t.cell], "已分配", carton);
  }
  // Among pallets that can satisfy the oldest pending order, take the oldest.
  selectPallet(cells, time) {
    for (const t of this.pending) {
      if (!this.matches(t, "VNA")) continue;
      let selected = null;
      for (const c of cells) {
        if (
          c.stored == null ||
          c.stored > time ||
          (selected && selected.stored <= c.stored)
        )
          continue;
        if ([3, 7, 11].some((n) => vnaVariant(c.id, n) === t.variant))
          selected = c;
      }
      if (selected) return selected;
    }
    return null;
  }
  vnaBox(p, b, time) {
    const variant = vnaVariant(p.id, b.n);
    b.sku = this.inv.cells[variant].sku;
    b.caseId = vnaCase(p.id, b.n);
    b.units = caseUnits;
    if (!b.loose) return;
    const task = this.pending.find(
      (t) => t.variant === variant && this.matches(t, "VNA"),
    );
    if (!task) return;
    b.task = task;
    task.pallet = p.id;
    task.ctn = b.number;
    task.dock = p.dock;
    task.stored = p.stored;
    this.assign(task, "VNA", b.caseId, p.loc.code, time, p.dock || "期初托盘");
  }
  assignCrane(c) {
    // An unavailable manual SKU must not stall compatible requests behind it.
    if (!this.pending.length) return null;
    const available = new Map();
    for (let i = 0; i < c.slots.length; i++) {
      const n = c.slots[i];
      if (!n) continue;
      const variant = asrsVariant(c.index, n),
        prev = available.get(variant);
      if (prev == null || n < c.slots[prev]) available.set(variant, i);
    }
    const t = this.pending.find(
      (task) => this.matches(task, "AS/RS") && available.has(task.variant),
    );
    if (!t) return null;
    const slot = available.get(t.variant);
    const serial = c.slots[slot];
    const saved =
      c.saved?.get(c.index + ":" + serial) ||
      (serial === c.received?.serial ? c.received : null);
    t.crane = c.index;
    t.stored = saved ? (saved.stored ?? this.plant.time) : null;
    this.assign(
      t,
      "AS/RS",
      c.id + "-" + serial,
      asrsSlot(c, slot),
      this.plant.time,
      saved ? "主楼供箱" : "期初箱",
    );
    return { task: t, slot };
  }
  handoff(t, time) {
    if (!this.live.has(t) || t.handoff != null || t.assigned == null)
      return false;
    t.handoff = time;
    t.due = time + (this.inv.cells[t.cell].floor ? 12 : 9);
    t.status = "转运至后备位";
    return true;
  }
  step(tick) {
    this.time = tick * pitchTime;
    this.plant.advance(this.time);
    for (const t of this.live) {
      if (t.due == null || t.arrived != null || t.due > this.time + 1e-7)
        continue;
      const c = this.inv.cells[t.cell];
      if (
        t !== c.incoming ||
        c.variant !== t.variant ||
        c.back + caseUnits > reserveCapacity
      )
        throw Error("Invalid receipt " + t.id);
      t.arrived = this.time;
      t.status = "后备在库";
      t.units = Array.from({ length: caseUnits }, (_, i) => ({
        task: t,
        serial: i + 1,
        state: "后备",
      }));
      c.backUnits.push(...t.units);
      c.back += caseUnits;
      c.received += caseUnits;
      c.incoming = null;
      this.receipts[t.source]++;
      this.inv.event(c, "后备 +6", t.carton);
    }
  }
  resolve(u, state) {
    if (!u?.task) return;
    u.state = state;
    const t = u.task;
    if (
      !t.units.every((item) => item.state === "已装车" || item.state === "盘亏")
    )
      return;
    t.status = t.units.some((item) => item.state === "盘亏")
      ? "已结清 · 有盘差"
      : "整箱已发";
    this.live.delete(t);
    this.history.unshift(t);
    if (this.history.length > 120) this.history.pop();
  }
  load(p, record, tick, truck) {
    const u = p.unit;
    record.origin = u?.task?.carton || (u?.gain ? "盘盈" : "期初拣选库存");
    if (!u?.task) return;
    const t = u.task;
    record.task = t.id;
    record.sourceSlot = t.from;
    record.sourceStore = t.source;
    u.truck = truck;
    u.loaded = tick * pitchTime;
    this.sent++;
    this.resolve(u, "已装车");
  }
  records() {
    return [...this.live, ...this.history].sort(
      (a, b) => b.created - a.created || b.id.localeCompare(a.id),
    );
  }
}
