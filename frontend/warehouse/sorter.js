// One clock tick advances the closed loop by one carrier pitch.
// Orders come from an independent outbound picking wave, not the FIFO demo.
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
  constructor() {
    this.tick = -61;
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
    this.advance(0, 0);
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
        const k = slot(lane.exit),
          item = this.carriers[k];
        if (item?.lane === lane) {
          if (lane.open && tick - lane.last >= 2) {
            this.carriers[k] = null;
            lane.last = tick;
            lane.flow.push({ item, start: tick, end: tick + 8 });
          } else if (tick * pitchTime >= base) lane.passed++;
        }
        if (lane.flow.length && lane.flow[0].end <= tick) {
          lane.flow.shift();
          lane.count++;
          if (tick * pitchTime >= base) lane.today++;
        }
      }
      const k = slot(0);
      if (!this.carriers[k]) {
        const id = this.induced++;
        const index = (id * 5 + Math.floor(id / 6) * 2) % 6;
        this.carriers[k] = { id, lane: this.lanes[index] };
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
