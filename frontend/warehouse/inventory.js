class Inventory {
  constructor(locations) {
    this.cells = locations.map((loc, i) => ({
      loc,
      initial: loc.l < 3,
      id: loc.l < 3 ? "INIT-" + (i + 1) : null,
      stored: loc.l < 3 ? -10000 + i : null,
    }));
    this.byLocation = new Map(this.cells.map((c) => [c.loc, c]));
    this.history = [];
    this.auto = true;
    this.shipped = 0;
    this.cursor = 0;
  }
  record(time, action, cell) {
    this.history.unshift({ time, action, code: cell.loc.code, id: cell.id });
    this.history.length = Math.min(this.history.length, 12);
  }
  ready(time) {
    const occupied = this.cells.filter((c) => c.stored !== null);
    if (this.auto && occupied.length >= Math.ceil(0.85 * this.cells.length)) {
      const first = occupied.reduce((a, b) => (a.stored < b.stored ? a : b));
      this.record(time, "模拟出库", first);
      first.initial = false;
      first.id = null;
      first.stored = null;
      this.shipped++;
    }
    return this.cells.some((c) => c.id === null);
  }
  reserve(id, time) {
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[this.cursor];
      this.cursor = (this.cursor + 1) % this.cells.length;
      if (c.id !== null) continue;
      c.id = id;
      this.record(time, "预留", c);
      return c.loc;
    }
    throw new Error("没有空货位");
  }
  has(job) {
    return this.byLocation.get(job.loc)?.id === job.id;
  }
  settle(jobs, time) {
    for (const j of jobs) {
      if (j.posted || j.vs > time) continue;
      const cell = this.byLocation.get(j.loc);
      if (!this.has(j) || cell.stored !== null)
        throw new Error("预留货位不匹配");
      cell.stored = j.vs;
      j.posted = true;
      this.record(j.vs, "上架", cell);
    }
  }
}
