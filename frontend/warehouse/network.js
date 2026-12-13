// Work time is measured in simulated minutes. A box keeps its aisle and serial
// number from induction through storage, retrieval and final diversion.
const robotKinds = ["闪攀", "多层穿梭车", "四向 Shuttle"];
const cellX = (i) => 80 + 4.6 * i;
function interpolateRoute(nodes, age) {
  let i = 1;
  while (i < nodes.length - 1 && age > nodes[i][0]) i++;
  const a = nodes[i - 1],
    b = nodes[i],
    u = Math.max(0, Math.min(1, (age - a[0]) / (b[0] - a[0])));
  return a.slice(1).map((n, k) => n + (b[k + 1] - n) * u);
}
// Reserve the next destination before releasing a carton. A blocked floor
// holds the next turn rather than silently sending its work elsewhere.
function bridgeAllocation(n) {
  const east = n % 4 === 3,
    upper = n % 2 === 0;
  return { inSide: east ? 1 : -1, upper, line: n % 6, door: n % 4 };
}
class TransferNetwork {
  constructor(machines) {
    this.machines = machines;
    this.time = -430;
    this.next = -430;
    this.cursor = [0, 0];
    this.transfers = [];
    this.bridge = {
      west: 0,
      east: 0,
      spiral: 0,
      direct: 0,
      whole: 0,
      each: 0,
      lines: Array(6).fill(0),
      docks: Array(10).fill(0),
      picked: [0, 0],
      cases: [0, 0],
    };
    this.inbox = machines.map(() => null);
    this.road = [];
    this.archive = [];
    this.countIn = 0;
    this.countOut = 0;
    this.arrivals = 0;
    this.diverted = 0;
    this.enabled = true;
    this.windows = [];
    this.collecting = true;
    this.delivered = 0;
    this.runs = 0;
    this.hourly = [];
    this.completed = 0;
    this.collectors = Array.from({ length: 6 }, (_, i) => ({
      i,
      x: cellX(i * 3 + 1) + 1.45,
      task: null,
      battery: 100 - 7 * i,
      charging: false,
      cycles: 0,
      offline: false,
      done: 0,
    }));
    this.cells = Array.from({ length: 18 }, (_, i) => ({
      i,
      x: cellX(i),
      type: Math.floor(i / 6),
      queue: [],
      job: null,
      clock: 0,
      done: 0,
      frozen: false,
      bin: [0, 0, 0],
      loads: [[], [], []],
      reserved: 0,
    }));
    for (const c of machines) {
      c.until = this.time + c.index * 0.72;
      c.waiting = false;
    }
    this.advance(0);
  }
  carton(c, n) {
    return {
      id: c.id + "-" + n,
      serial: n,
      index: c.index,
      cell: c.column,
      born: this.time,
      phase: "主楼供箱",
      level: (n + c.index) % 6,
      bay: ((n * 7 + c.index) % 3) * 3 + (n % 2) * 2,
      bin: (n + c.index) % 3,
    };
  }
  supply() {
    const branch = bridgeAllocation(this.countIn);
    const floor = Number(branch.upper);
    for (let j = 0; j < 18; j++) {
      const i = floor * 18 + (this.cursor[floor]++ % 18),
        c = this.machines[i];
      if (c.frozen || this.inbox[i]) continue;
      const o = this.carton(
        c,
        c.initial + c.inbound + (c.put && c.received ? 2 : 1),
      );
      Object.assign(o, branch);
      o.origin = "OMNI";
      const tally = this.bridge;
      if (branch.inSide > 0) tally.east++;
      else {
        tally.west++;
        if (floor) tally.spiral++;
        else tally.direct++;
      }
      tally.lines[o.line]++;
      this.countIn++;
      // Keep the operations panel's coordinates and the campus handoff
      // on one clock. The upper branch needs a further ten minutes to climb.
      const enter = 30 + floor * 10;
      o.route = [
        [0, 59, 5.38, 41.6],
        [23, 59, 5.38, 41.6],
        [26, 80, 5.38, 41.6],
        [enter, 80, c.base + 1, 41.6],
        [enter + 12 + c.column * 0.31, c.x, c.base + 1, 41.6],
      ];
      this.inbox[i] = o;
      return;
    }
  }
  dispatch(c) {
    const key = c.index + ":" + c.box;
    const o = c.saved?.get(key) || this.carton(c, c.box);
    c.saved?.delete(key);
    o.slot = c.slot;
    o.sent = this.time;
    // Fulfilment class, independent of the inbound split. Dedicated carton
    // replenishments require the intact case, other work uses a demo order mix.
    o.outSide = c.restock || o.bin === 0 ? -1 : 1;
    o.dock = this.countOut % 10;
    this.bridge[o.outSide < 0 ? "whole" : "each"]++;
    this.transfers.push(o);
    const run = (c.x - 78) / 4;
    let lift = this.time + run;
    for (const t of this.windows) if (Math.abs(t - lift) < 1.5) lift = t + 1.5;
    this.windows.push(lift);
    this.windows.sort((a, b) => a - b);
    const wait = lift - this.time - run,
      d = wait + run,
      x = cellX(o.cell);
    o.route = [
      [0, c.x, c.base + 1, 39],
      [wait, c.x, c.base + 1, 39],
      [d, 78, c.base + 1, 39],
      [d + 1.25, 78, 5.38, 39],
      [d + 2.5, 73, 5.38, 39],
      [d + 11, 73, 5.38, 73],
      [d + 13, 73, 1, 79],
      [d + 13 + (x - 73) / 4, x, 1, 79],
      [d + 14 + (x - 73) / 4, x, 1, 83],
    ];
    if (c.restock) {
      o.restock = c.restock;
      o.route = o.route.slice(0, 5);
      c.restock.dispatched = this.time;
      c.restock.status = "连廊输送";
    }
    o.phase = "出库输送";
    this.road.push(o);
    this.countOut++;
  }
  runCrane(c, dt) {
    if (c.frozen || this.time < c.until) return;
    const cell = this.cells[c.column];
    if (!c.put && !c.restock && !c.permit) {
      if (cell.queue.length + cell.reserved >= 3) {
        c.blocked = true;
        return;
      }
      c.blocked = false;
      cell.reserved++;
      c.permit = true;
    }
    if (c.put && !c.received) {
      const o = this.inbox[c.index];
      c.waiting = !o || !o.ready;
      if (c.waiting) return;
      this.inbox[c.index] = null;
      c.received = o;
      o.accepted = this.time;
      c.box = o.serial;
      o.slot = c.slot;
    }
    const remaining = c.duration - (c.clock - c.start);
    const storing = c.put,
      box = c.box,
      slot = c.slot,
      restock = c.restock;
    c.step(Math.min(remaining + 1e-8, dt));
    if (c.put === storing) return;
    if (storing) {
      c.saved ??= new Map();
      c.received.stored = this.time;
      c.saved.set(c.index + ":" + box, c.received);
      c.received = null;
    } else {
      this.dispatch({ ...c, box, slot, restock });
      c.permit = false;
      c.waiting = true;
    }
  }
  step(dt) {
    this.time += dt;
    if (this.time >= this.next) {
      if (this.enabled) this.supply();
      this.next = this.time + 1.5 - 1e-7;
    }
    for (const o of this.inbox)
      if (o) {
        o.ready = this.time - o.born >= o.route.at(-1)[0];
        o.phase = o.ready ? "等待入库" : "主楼 → B 栋";
      }
    this.windows = this.windows.filter((t) => t > this.time - 2);
    for (const c of this.machines) this.runCrane(c, dt);
    while (this.transfers.length && this.time - this.transfers[0].sent >= 47) {
      const item = this.transfers.shift();
      this.bridge.docks[item.dock]++;
    }
    for (const item of this.transfers)
      if (!item.packed && this.time - item.sent >= 30) {
        item.packed = this.time;
        this.bridge[item.outSide > 0 ? "picked" : "cases"][
          Math.floor(item.index / 18)
        ]++;
      }
    this.road = this.road.filter((o) => {
      const a = this.time - o.sent;
      o.phase = a >= o.route[4][0] ? "主楼 → C 栋" : "B 栋 → 主楼";
      if (a < o.route.at(-1)[0]) return true;
      o.arrived = this.time;
      if (o.restock) {
        this.supplyDesk.handoff(o.restock, this.time);
        o.phase = "服装后备补给";
        this.diverted++;
        return false;
      }
      this.cells[o.cell].reserved--;
      o.phase = "工位排队";
      this.cells[o.cell].queue.push(o);
      this.arrivals++;
      return false;
    });
    for (const cell of this.cells) {
      if (cell.frozen) continue;
      if (!cell.job && cell.queue.length) {
        cell.job = cell.queue.shift();
        cell.clock = 0;
      }
      if (!cell.job) continue;
      const o = cell.job;
      if (
        cell.clock >= 21.99 &&
        cell.clock < 28 &&
        cell.loads[o.bin].length >= 3
      ) {
        o.phase = "格口满 · 等待换箱";
        continue;
      }
      const a = (cell.clock += dt);
      o.phase =
        a < 8
          ? "暂存入位"
          : a < 11
            ? "库内缓存"
            : a < 19
              ? "取箱至工作站"
              : a < 22
                ? "扫码交接"
                : a < 28
                  ? "小黄人分拣"
                  : "回位";
      if (a >= 28 && o.sorted == null) {
        o.sorted = this.time;
        cell.done++;
        this.completed++;
        cell.bin[o.bin]++;
        cell.loads[o.bin].push(o);
        this.archive.unshift(o);
        if (this.archive.length > 120) this.archive.pop();
      }
      if (a >= 32) {
        cell.job = null;
        cell.clock = 0;
      }
    }
  }
  collect() {
    for (const amr of this.collectors) {
      if (amr.task) amr.battery = Math.max(0, amr.battery - 0.05 * 0.31);
      else if (amr.charging || amr.battery <= 22) {
        amr.charging = true;
        amr.battery = Math.min(100, amr.battery + 0.05 * 2.6);
        if (amr.battery >= 100) {
          amr.charging = false;
          amr.cycles++;
        }
        continue;
      }
      if (!amr.task && this.collecting && !amr.offline) {
        let pick;
        for (const c of this.cells.slice(amr.i * 3, amr.i * 3 + 3)) {
          for (const bin of c.loads) {
            if (bin.length === 3 && (!pick || bin[0].sorted < pick[0].sorted))
              pick = bin;
          }
        }
        if (pick) {
          const o = pick[0],
            x = cellX(o.cell) + 2.68,
            z = 110 + 4 * o.bin;
          const at = 4 + Math.abs(x - amr.x) / 2 + (124 - z) / 2;
          amr.task = {
            start: this.time,
            pick,
            at,
            x,
            z,
            items: [],
            end: at * 2 + 2,
          };
        }
      }
      const r = amr.task;
      if (!r) continue;
      const a = this.time - r.start;
      if (a >= r.at && !r.items.length) {
        r.items = r.pick.splice(0, 3);
        for (const o of r.items) {
          o.run = amr.i;
          o.collected = this.time;
        }
      }
      if (a >= r.end) {
        for (const o of r.items) o.delivered = this.time;
        this.delivered += r.items.length;
        amr.done++;
        this.runs++;
        amr.task = null;
      }
    }
  }
  advance(t) {
    const end = Math.floor(t * 20 + 1e-6);
    for (let k = Math.round(this.time * 20) + 1; k <= end; k++) {
      this.time = (k - 1) / 20;
      this.step(0.05);
      this.collect();
      if (k > 0) {
        const hour = Math.floor((k - 1) / 1200);
        let row = this.hourly.at(-1);
        if (!row || row.hour !== hour) {
          row = { hour, out: 0, sorted: 0, delivered: 0, blocked: 0 };
          this.hourly.push(row);
          if (this.hourly.length > 18) this.hourly.shift();
        }
        row.out += this.countOut - this.previousOut;
        row.delivered += this.delivered - this.previousDelivered;
        row.sorted += this.completed - this.previousSorted;
        if (
          this.cells.some(
            (c) => c.frozen || c.job?.phase === "格口满 · 等待换箱",
          )
        )
          row.blocked += 0.05;
      }
      this.previousOut = this.countOut;
      this.previousDelivered = this.delivered;
      this.previousSorted = this.completed;
    }
  }
  position(o) {
    if (o.delivered != null) return [this.collectors[o.run].x, 1, 128];
    if (o.run != null)
      return collectorPosition(this.collectors[o.run], this.time);
    if (o.sorted != null) return [cellX(o.cell) + 1.4, 0.6, 110 + o.bin * 4];
    if (o.phase === "工位排队")
      return [cellX(o.cell), 1, 82 - 1.2 * this.cells[o.cell].queue.indexOf(o)];
    if (o.sent == null) {
      const c = this.machines[o.index];
      if (this.inbox[o.index] === o)
        return interpolateRoute(o.route, this.time - o.born);
      if (c.box === o.serial && c.pose().loaded) {
        const p = c.pose();
        return [p.x + p.fork, p.y, p.z + p.port];
      }
      return [
        c.x + (o.slot < 384 ? -1.46 : 1.46),
        c.base + 1.05 + Math.floor((o.slot % 384) / 24) * 1.1,
        32 - (o.slot % 24) * 1.55,
      ];
    }
    if (this.cells[o.cell].job === o) return robotPose(this.cells[o.cell]).box;
    return interpolateRoute(o.route, this.time - o.sent);
  }
}
function robotPose(c) {
  const x = c.x,
    o = c.job,
    a = c.clock,
    l = o?.level || 0,
    y = 2.35 + l * 1.34,
    z = 86 + 1.75 * (o?.bay || 0),
    goal = 110 + 4 * (o?.bin || 0);
  const mid =
    c.type === 0
      ? [
          [2, x, 1, z],
          [5, x, y, z],
        ]
      : c.type === 1
        ? [
            [3, x, y, 83],
            [6, x, y, z],
          ]
        : [
            [2, x, 1, z - 1],
            [4, x + 1.05, 1, z - 1],
            [6, x + 1.05, 1, z],
          ];
  const h = c.type === 2 ? 1 : y,
    side = c.type === 2 ? 1.05 : -1.27;
  const retrieve =
    c.type === 0
      ? [
          [12, x, h, z],
          [15, x, 1, z],
        ]
      : c.type === 1
        ? [
            [12, x, h, z],
            [15, x, h, 103],
          ]
        : [
            [12, x + 1.05, 1, z - 1],
            [14, x, 1, z - 1],
          ];
  const box = interpolateRoute(
    [
      [0, x, 1, 83],
      ...mid,
      [8, x + side, h, z],
      [11, x + side, h, z],
      ...retrieve,
      [18, x, 1, 103],
      [20, x, 1, 105],
      [22, x, 0.82, 107],
      [26, x, 0.82, goal],
      [27, x, 0.82, goal],
      [28, x + 1.4, 0.54, goal],
    ],
    a,
  );
  const bot = interpolateRoute(
    [
      [0, x - 0.93, 0.82, 108],
      [17, x - 0.93, 0.82, 108],
      [20, x, 0.82, 107],
      [22, x, 0.82, 107],
      [26, x, 0.82, goal],
      [28, x, 0.82, goal],
      [31, x, 0.82, 107],
      [32, x - 0.93, 0.82, 108],
    ],
    a,
  );
  return {
    box,
    bot,
    y,
    z,
    l,
    goal,
    tip: Math.max(0, 1 - Math.abs(a - 27.65) / 0.65),
  };
}

function collectorPosition(amr, t) {
  const r = amr.task,
    h = amr.x;
  if (!r) return [h, 0.66, 128];
  const { at, x, z, end } = r,
    m = 3 + Math.abs(x - h) / 2;
  return interpolateRoute(
    [
      [0, h, 0.66, 128],
      [3, h, 0.66, 124],
      [m, x, 0.66, 124],
      [at - 1, x, 0.66, z],
      [at, x - 1.23, 0.55, z],
      [at + 1, x, 0.66, z],
      [end - m, x, 0.66, 124],
      [end - 3, h, 0.66, 124],
      [end, h, 0.66, 128],
    ],
    t - r.start,
  );
}
