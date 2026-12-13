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
  }
  step(tick, parcels) {
    if (tick % 3 === 0) {
      const n = this.counter++,
        floor = n % 2,
        bench = Math.floor(n / 2) % 4;
      // Station to lift distances differ. Reserve a distinct sorter tray.
      const start = tick,
        induct = start + 47;
      this.active.push({
        n,
        floor,
        bench,
        start,
        induct,
        lane: (n * 5 + Math.floor(n / 6)) % 6,
        id: "FW-" + (n + 1),
      });
    }
    for (const o of this.active) {
      if (tick === o.start + 12) this.picked[o.floor]++;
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
        lane: o.lane,
      });
      parcels.sort((a, b) => a.start - b.start);
      this.released++;
    }
  }
}
