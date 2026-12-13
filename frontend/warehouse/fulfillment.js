// Loose cases contain six units in this scenario. Two three-unit orders
// leave the picking bench, each with an independent parcel ID.
class Fulfillment {
  constructor() {
    this.parcels = [];
    this.picked = 0;
    this.checked = 0;
    this.sealed = 0;
    this.loaded = 0;
    this.pending = [[], [], []];
    this.moves = [];
    this.free = -Infinity;
    this.dockFree = [-Infinity, -Infinity, -Infinity];
    this.docks = [0, 0, 0];
    this.departed = 0;
    this.current = 0;
    this.latest = [];
    this.log = [];
  }
  record(
    tick,
    door,
    bill,
    boxes,
    pallet,
    tags = [],
    truck = "",
    chute = "",
    detail = {},
  ) {
    const data = {
      tick,
      door,
      bill,
      boxes,
      pallet,
      tags,
      truck,
      chute,
      ...detail,
    };
    this.log.unshift(data);
    if (this.log.length > 300) this.log.pop();
    return data;
  }
  split(p, b, tick) {
    for (let i = 0; i < 2; i++) {
      this.parcels.push({
        id: "PK-" + b.number + "-" + (i + 1),
        source: b.number,
        sku: b.sku,
        caseId: b.caseId,
        pallet: p.id,
        units: 3,
        start: tick + 3 + 2 * i,
      });
    }
  }
  collect(index, item, tick) {
    const lane = this.pending[index];
    lane.push(item);
    if (lane.length < 12) return;
    const start = Math.max(tick, this.free, this.dockFree[index]);
    this.dockFree[index] = start + 24;
    this.free = start + 14;
    const seq = ++this.current;
    this.moves.push({
      id: "OUT-" + seq,
      index,
      items: lane.splice(0),
      formed: tick,
      start,
      stage: start + 8,
      load: start + 24,
      finish: start + 32,
    });
  }
  advance(tick) {
    if (this.apparel) {
      const before = this.apparel.released;
      this.apparel.step(tick, this.parcels);
      this.picked += this.apparel.released - before;
    }
    for (const parcel of this.parcels) {
      const a = tick - parcel.start;
      if (a === 0) this.picked++;
      if (a === 16) this.checked++;
      if (a === 24) this.sealed++;
      if (a === 50) {
        this.loaded++;
        const truck =
          "PKV-" +
          String(1 + Math.floor((this.loaded - 1) / 56)).padStart(4, "0");
        const detail = {
          units: parcel.units,
          sku: parcel.sku,
          origin: parcel.caseId,
        };
        if (parcel.garment) {
          detail.slot = parcel.slot;
          const inventory = this.apparel.inventory,
            cell = inventory.cells[parcel.cellIndex];
          cell.loaded++;
          inventory.supply?.load(parcel, detail, tick, truck);
          inventory.event(cell, "已装车", parcel.id);
        }
        this.record(
          tick,
          "PARCEL",
          parcel.id,
          [parcel.source],
          parcel.pallet,
          [],
          truck,
          parcel.garment ? "F0" + (parcel.lane + 1) : "",
          detail,
        );
        this.latest.unshift(parcel);
        this.latest.length = Math.min(this.latest.length, 6);
      }
    }
    this.parcels = this.parcels.filter((p) => tick - p.start < 50);
    for (const move of this.moves) {
      if (tick === move.stage || tick === move.load || tick === move.finish) {
        const status =
          tick === move.stage
            ? "整托集货"
            : tick === move.load
              ? "整托装车中"
              : "整托已装车";
        for (const item of move.items) if (item.scan) item.scan.status = status;
        if (tick === move.finish) {
          const record = this.record(
            tick,
            "T0" + (move.index + 1),
            move.id,
            move.items.map((i) => i.id),
            move.items.map((i) => i.pallet),
            move.items.map((i) => i.epc),
          );
          if (move.items[0].caseId) {
            record.sku = [...new Set(move.items.map((o) => o.sku))].join(" / ");
            record.origin = move.items.map((o) => o.caseId).join(" / ");
            record.lines = move.items.map((o) => ({
              id: o.id,
              sku: o.sku,
              caseId: o.caseId,
              units: o.scan.units,
            }));
            record.units = move.items.reduce((sum, o) => sum + o.scan.units, 0);
            record.truck =
              "TV" +
              (move.index + 1) +
              "-" +
              String(this.docks[move.index] + 1).padStart(4, "0");
          }
          this.docks[move.index]++;
          this.departed++;
        }
      }
    }
    this.moves = this.moves.filter((m) => m.finish > tick);
  }
}
const fleet = new Fulfillment();
