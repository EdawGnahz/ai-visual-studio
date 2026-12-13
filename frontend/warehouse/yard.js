// The same tick drives gate appointments, trailer exchanges and the sorter.
class YardDock {
  constructor(index, road = { free: -Infinity }) {
    this.road = road;
    this.index = index;
    this.trips = 0;
    this.exit = null;
    this.back = null;
    this.arrival = index * 210 - 45;
    this.history = [];
  }
  truck(offset = 0) {
    return (
      "Y" +
      (this.index + 1) +
      "-" +
      String(this.trips + offset + 1).padStart(3, "0")
    );
  }
  event(tick, text) {
    this.history.unshift({ tick, text });
    if (this.history.length > 8) this.history.pop();
  }
  schedule(tick, delay) {
    if (this.back !== null || tick >= this.arrival) return;
    this.arrival = delay ? Math.max(tick, this.arrival) + delay : tick;
    this.event(tick, this.truck(1) + (delay ? " 预约顺延" : " 已签到"));
  }
  step(tick) {
    if (tick === this.arrival) this.event(tick, this.truck(1) + " 预约到场");
    if (this.exit === null) return;
    if (
      this.back === null &&
      tick >= this.exit + 14 &&
      tick >= this.arrival &&
      tick >= this.road.free
    ) {
      this.back = tick;
      this.road.free = tick + 16;
    }
    if (this.back !== null && tick >= this.back + 16) {
      this.trips++;
      this.event(tick, this.truck() + " 靠台");
      this.exit = this.back = null;
      this.arrival = tick + 320 + 30 * this.index;
    }
  }
  loaded(tick, count) {
    if (count % 60 === 0) {
      this.exit = Math.max(tick, this.road.free);
      this.road.free = this.exit + 14;
      this.event(tick, this.truck() + " 满载");
    }
  }
  available(lane) {
    return this.exit === null && (lane.count % 60) + lane.flow.length < 60;
  }
  state(tick) {
    if (this.exit === null) return "装车";
    if (tick < this.exit) return "等候离台";
    if (this.back !== null) return "倒车靠台";
    if (tick >= this.exit + 14 && tick >= this.arrival) return "等候靠台";
    return tick < this.exit + 14 ? "离台" : "待车";
  }
}
function canDivert(lane) {
  return lane.open && !lane.fault && (!lane.dock || lane.dock.available(lane));
}
