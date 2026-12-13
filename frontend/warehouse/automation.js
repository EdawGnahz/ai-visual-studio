// One model unit represents one metre. Each aisle serves both rack faces.
const aislesPerFloor = 18,
  storeBays = 24,
  storeLevels = 16,
  faceSize = storeBays * storeLevels;
class BoxCrane {
  constructor(index, stagger = true) {
    this.index = index;
    this.floor = Math.floor(index / aislesPerFloor);
    this.column = index % aislesPerFloor;
    this.id = this.floor + 1 + "F-" + String(this.column + 1).padStart(2, "0");
    this.x = 88 + 4.1 * this.column;
    this.base = 20 * this.floor;
    this.stored = 0;
    this.sent = 0;
    this.slots = Array.from({ length: faceSize * 2 }, (_, k) =>
      (k * 137 + index * 73) % 768 < 512 ? ++this.stored : 0,
    );
    this.initial = this.stored;
    this.inbound = 0;
    this.seq = 0;
    this.changes = [];
    this.clock = 0;
    this.frozen = false;
    this.start = 0;
    this.begin();
    if (stagger) this.step((index * 17.63) % 40);
  }
  begin() {
    this.put = this.seq % 2 === 1;
    let slot = (this.index * 103 + this.seq * 317 + 51) % this.slots.length;
    if (!this.put && this.recentSlot != null && this.seq % 4 === 2)
      slot = this.recentSlot;
    const request = !this.put && this.chooseCase?.(this);
    this.restock = request?.task;
    if (request) slot = request.slot;
    while (!!this.slots[slot] === this.put)
      slot = (slot + 1) % this.slots.length;
    const local = slot % faceSize;
    this.slot = slot;
    this.level = Math.floor(local / storeBays);
    this.bay = local % storeBays;
    this.side = slot < faceSize ? -1 : 1;
    this.box = this.put ? this.initial + this.inbound + 1 : this.slots[slot];
    this.z = 32 - this.bay * 1.55;
    this.y = 1.05 + 1.1 * this.level;
    this.travel = 3 + Math.max((36 - this.z) / 2.85, (this.y - 1) / 1.65);
    this.swap = 3 + this.travel + 1.6;
    this.duration = 3 + 2 * this.travel + 3.2 + 3;
    this.changed = false;
  }
  step(dt) {
    if (this.frozen) return;
    this.clock += dt;
    while (true) {
      const age = this.clock - this.start;
      if (!this.changed && age >= this.swap) {
        this.slots[this.slot] = this.put ? this.box : 0;
        this.stored += this.put ? 1 : -1;
        this.changes.push(this.slot);
        this.changed = true;
      }
      if (age < this.duration) break;
      if (this.put) {
        this.recentSlot = this.slot;
        this.inbound++;
      } else this.sent++;
      this.start += this.duration;
      this.seq++;
      this.begin();
    }
  }
  pose() {
    const a = this.clock - this.start;
    const ramp = (b, d) => {
      const f = Math.min(1, Math.max(0, (a - b) / d));
      return f * f * (3 - 2 * f);
    };
    const dist = ramp(3, this.travel) - ramp(this.swap + 1.6, this.travel);
    const extend = ramp(this.swap - 1.6, 1.6) - ramp(this.swap, 1.6);
    const port = this.put ? 1 - ramp(0, 3) : ramp(this.duration - 3, 3);
    const state =
      a < 3
        ? "接驳"
        : a < this.swap - 1.6
          ? "驶向货位"
          : a < this.swap + 1.6
            ? this.put
              ? "存箱"
              : "取箱"
            : a < this.duration - 3
              ? "返回"
              : "交接";
    return {
      x: this.x,
      y: this.base + 1 + (this.y - 1) * dist,
      z: 36 + (this.z - 36) * dist,
      fork: this.side * 1.46 * extend,
      port: port * (this.put ? 5.6 : 3),
      loaded: !this.waiting && this.put !== this.changed,
      state: this.frozen
        ? "暂停"
        : this.blocked
          ? "工位拥堵"
          : this.waiting
            ? "等待来箱"
            : state,
    };
  }
}

// Eight picking stations alternate between the two floors. A tray advances
// one pitch per tick. Each garment order is released once at the merge.
class ApparelOrders {
  constructor() {
    this.active = [];
    this.picked = [0, 0];
    this.sorted = Array(6).fill(0);
    this.released = 0;
    this.counter = 0;
    this.waiting = [];
    this.inventory = new ApparelInventory();
    this.backlog = [];
    this.freeAt = Array(8).fill(-Infinity);
  }
  request() {
    const n = this.counter++,
      floor = n % 2,
      bench = Math.floor(n / 2) % 4,
      round = Math.floor(n / 8);
    // A popular size recurs on each floor. Other demand rotates over every variant.
    const local =
      round % 4 === 0
        ? 1
        : ((round - Math.floor(round / 4)) * 7 + bench * 5 + floor * 3) % 16;
    return {
      n,
      id: "FW-" + (n + 1),
      floor,
      bench,
      variant: bench * 16 + local,
      lane: (n * 5 + Math.floor(n / 6)) % 6,
    };
  }
  assign(tick) {
    for (let i = 0; i < this.backlog.length; i++) {
      const o = this.backlog[i];
      for (const f of [o.floor, 1 - o.floor]) {
        const cell = this.inventory.cells[64 * f + o.variant],
          team = 4 * f + o.bench;
        if (tick < this.freeAt[team] || !this.inventory.reserve(cell, o))
          continue;
        this.freeAt[team] = tick + 24;
        if (o.short) this.inventory.cells[o.floor * 64 + o.variant].short--;
        o.floor = f;
        o.start = tick;
        o.induct = tick + 47;
        this.active.push(o);
        this.backlog.splice(i, 1);
        return true;
      }
      if (
        !o.short &&
        !this.inventory.available(this.inventory.cells[o.variant]) &&
        !this.inventory.available(this.inventory.cells[o.variant + 64])
      ) {
        o.short = true;
        const origin = this.inventory.cells[o.variant + o.floor * 64];
        origin.short++;
        this.inventory.event(origin, "缺货挂起", o.id);
      }
    }
  }
  step(tick, parcels) {
    this.inventory.step(tick);
    if (tick % 3 === 0) {
      // Delayed work gets first claim on this induction slot. A blocked
      // size must not stop the other stations from receiving orders.
      if (!this.assign(tick) && this.backlog.length < 128) {
        this.backlog.push(this.request());
        this.assign(tick);
      }
    }
    for (const o of this.active) {
      if (tick === o.start + 3 && this.inventory.pick(o))
        this.picked[o.floor]++;
      if (tick === o.induct + 38 - 2 * o.lane) this.sorted[o.lane]++;
      if (tick === o.induct + 66) this.waiting.push(o);
    }
    this.active = this.active.filter((o) => tick < o.induct + 66);
    if (
      this.waiting.length &&
      !parcels.some((p) => Math.abs(tick - p.start - 11) < 1)
    ) {
      const o = this.waiting.shift();
      parcels.push({
        id: o.id,
        source: "FW" + (o.n + 1),
        pallet: o.floor + 2 + "F-W0" + (o.bench + 1),
        units: 1,
        start: tick - 11,
        garment: true,
        unit: o.unit,
        sku: o.cell.sku,
        slot: o.cell.slot,
        cellIndex: o.cell.i,
        lane: o.lane,
      });
      parcels.sort((a, b) => a.start - b.start);
      this.released++;
    }
  }
}
