// All stages share the carrier pitch clock. A blocked induction point holds
// the outbound line, including the reader. The ring itself keeps rotating.
class OutboundLine {
  constructor(stock, fulfillment = null) {
    this.fulfillment = fulfillment;
    this.stock = stock;
    this.clock = 0;
    this.loads = [];
    this.scans = [];
    this.blocked = false;
    this.labeled = 0;
    this.repack = 0;
    this.read = 0;
    this.sent = 0;
    this.total = 0;
  }
  step(tick, free, lanes) {
    const next = this.clock + 1;
    const due = this.loads.find((p) =>
      p.boxes.some((b) => !b.loose && b.join === next),
    );
    if (due && !free) {
      this.blocked = true;
      return null;
    }
    this.blocked = false;
    this.clock = next;
    if (next % 16 === 1) {
      const source = this.stock.take(tick * pitchTime);
      if (source) {
        const p = { ...source, start: next, boxes: [] };
        for (let n = 0; n < 12; n++) {
          const number = ++this.total;
          const loose = n % 4 === 3;
          const join = next + 64 + n;
          const lane = (number - Math.floor(number / 4) - 1) % 6;
          p.boxes.push({
            number,
            n,
            loose,
            join,
            lane,
            epc:
              "E280-11A0-" + number.toString(16).toUpperCase().padStart(8, "0"),
          });
          this.stock.supply?.vnaBox(p, p.boxes.at(-1), tick * pitchTime);
        }
        this.loads.push(p);
      }
    }
    let result = null;
    for (const p of this.loads)
      for (const b of p.boxes) {
        const age = next - p.start - b.n;
        if (b.loose) {
          if (age === 52) {
            this.repack++;
            if (b.task) this.stock.supply.handoff(b.task, tick * pitchTime);
            else this.fulfillment?.split(p, b, tick);
          }
          continue;
        }
        if (age === 45) this.labeled++;
        if (age === 63) {
          this.read++;
          b.scan = {
            reader: "RF-01",
            sku: b.sku,
            caseId: b.caseId,
            units: b.units,
            origin: p.dock,
            status: "已读 · 待入环",
            epc: b.epc,
            carton: b.number,
            pallet: p.id,
            slot: p.loc.code,
            lane: lanes[b.lane].id,
            time: tick * pitchTime,
          };
          this.scans.unshift(b.scan);
          this.scans.length = Math.min(12, this.scans.length);
        }
        if (age === 64) {
          this.sent++;
          b.scan.status = "环线输送";
          result = {
            id: b.number,
            scan: b.scan,
            sku: b.sku,
            caseId: b.caseId,
            epc: b.epc,
            pallet: p.id,
            lane: lanes[b.lane],
          };
        }
      }
    this.loads = this.loads.filter((p) => this.clock - p.start < 76);
    return result;
  }
}
