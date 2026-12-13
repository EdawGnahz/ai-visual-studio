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
  take(time) {
    if (!this.auto) return null;
    const first =
      this.supply?.selectPallet(this.cells, time) ||
      this.cells.reduce(
        (best, c) =>
          c.stored !== null &&
          c.stored <= time &&
          (!best || c.stored < best.stored)
            ? c
            : best,
        null,
      );
    if (!first) return null;
    const source = { id: first.id, loc: first.loc };
    if (this.supply)
      Object.assign(source, {
        dock: first.dock,
        stored: first.initial ? null : first.stored,
      });
    this.record(time, "VNA 出库", first);
    first.initial = false;
    first.id = null;
    first.stored = null;
    first.release = time + 6 * pitchTime;
    this.shipped++;
    return source;
  }
  ready(time) {
    return this.cells.some((c) => c.id === null && !(c.release > time));
  }
  reserve(id, time) {
    for (let i = 0; i < this.cells.length; i++) {
      const c = this.cells[this.cursor];
      this.cursor = (this.cursor + 1) % this.cells.length;
      if (c.id !== null || c.release > time) continue;
      c.id = id;
      c.dock = null;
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
      if (j.d != null) cell.dock = "D0" + (j.d + 1);
      j.posted = true;
      this.record(j.vs, "上架", cell);
    }
  }
}
