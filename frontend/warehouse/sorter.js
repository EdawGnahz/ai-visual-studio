// One clock tick advances the closed loop by one carrier pitch.
// The induction point accepts labeled cartons from the mezzanine.
const carrierCount = 48,
  pitchTime = 0.6,
  loopLength = 32 + 8 * Math.PI;
const exits = [8, 12, 16, 40, 36, 32];
function loopAt(slot) {
  let d = ((((slot % 48) + 48) % 48) * loopLength) / 48 - 2 * Math.PI;
  if (d < 0) d += loopLength;
  if (d < 16) return { x: 23 + d, z: -2, yaw: 0 };
  if (d < 16 + 4 * Math.PI) {
    const theta = (d - 16) / 4;
    return {
      x: 39 + 4 * Math.sin(theta),
      z: 2 - 4 * Math.cos(theta),
      yaw: -theta,
    };
  }
  if (d < 32 + 4 * Math.PI)
    return { x: 39 - (d - 16 - 4 * Math.PI), z: 6, yaw: -Math.PI };
  const theta = (d - 32 - 4 * Math.PI) / 4;
  return {
    x: 23 - 4 * Math.sin(theta),
    z: 2 + 4 * Math.cos(theta),
    yaw: -Math.PI - theta,
  };
}
class ShippingSorter {
  constructor(feed, fulfillment = null) {
    this.fulfillment = fulfillment;
    this.feed = feed;
    this.tick = fulfillment ? -341 : -161;
    this.carriers = Array(carrierCount).fill(null);
    this.induced = 0;
    this.lanes = exits.map((exit, i) => ({
      exit,
      id: (i < 3 ? "L" : "P") + "0" + (1 + (i % 3)),
      live: i < 3,
      open: true,
      count: 0,
      today: 0,
      passed: 0,
      flow: [],
      last: -Infinity,
    }));
    this.day = -1;
  }
  advance(t, base) {
    const end = Math.floor(t / pitchTime + 1e-8);
    if (this.day !== base) {
      this.day = base;
      for (const lane of this.lanes) {
        lane.today = 0;
        lane.passed = 0;
      }
    }
    while (this.tick < end) {
      const tick = ++this.tick;
      const slot = (offset) => (((tick - offset) % 48) + 48) % 48;
      for (const lane of this.lanes) {
        lane.dock?.step(tick);
        const k = slot(lane.exit),
          item = this.carriers[k];
        if (item?.lane === lane) {
          if (
            lane.open &&
            !lane.fault &&
            (!lane.dock || lane.dock.available(lane)) &&
            tick - lane.last >= 2
          ) {
            if (item.scan) item.scan.status = "滑道分流";
            this.carriers[k] = null;
            lane.last = tick;
            lane.flow.push({ item, start: tick, end: tick + 8 });
          } else if (tick * pitchTime >= base) lane.passed++;
        }
        if (lane.flow.length && lane.flow[0].end <= tick) {
          const { item } = lane.flow.shift();
          if (item.scan) item.scan.status = lane.live ? "已装车" : "已码托";
          if (lane.live) {
            const record = this.fulfillment?.record(
              tick,
              lane.id,
              "CTN-" + item.id,
              [item.id],
              item.pallet,
              [item.epc],
              lane.dock?.truck(),
            );
            if (record && item.caseId)
              Object.assign(record, {
                origin: item.caseId,
                sku: item.sku,
                units: item.scan.units,
              });
          }
          item.seq = lane.count;
          lane.count++;
          lane.dock?.loaded(tick, lane.count);
          if (!lane.live)
            this.fulfillment?.collect(this.lanes.indexOf(lane) - 3, item, tick);
          if (tick * pitchTime >= base) lane.today++;
        }
      }
      this.fulfillment?.advance(tick);
      const k = slot(0);
      const incoming = this.feed?.(tick, !this.carriers[k], this.lanes);
      if (incoming) {
        this.induced++;
        this.carriers[k] = incoming;
      }
    }
  }
  get inFlight() {
    return (
      this.carriers.filter(Boolean).length +
      this.lanes.reduce((n, l) => n + l.flow.length, 0)
    );
  }
}
