// A cell groups one pick face with the three dedicated reserve slots behind it.
// All quantities count pieces, including goods in transit, never cartons or trays.
const apparelStyles = ["短袖 T 恤", "连帽卫衣", "长袖衬衫", "运动夹克"],
  apparelColors = ["海蓝", "珊瑚红", "松绿", "墨黑"],
  garmentPaint = ["#357ce0", "#f36e58", "#1cae99", "#31415e"],
  apparelSizes = ["S", "M", "L", "XL"];
const faceCapacity = 6,
  reserveCapacity = 3 * faceCapacity,
  reorderPoint = 2;
class ApparelInventory {
  constructor() {
    this.tick = 0;
    this.automatic = true;
    this.cells = Array.from({ length: 128 }, (_, i) => {
      const variant = i % 64,
        floor = Math.floor(i / 64),
        bench = Math.floor(variant / 16),
        color = Math.floor(variant / 4) % 4,
        size = variant % 4;
      const sku =
        "A0" +
        (bench + 1) +
        "-" +
        ["BL", "CR", "GN", "BK"][color] +
        "-" +
        apparelSizes[size];
      const face = 1 + ((variant * 7 + floor * 3) % 6),
        back = 10 + ((i * 5) % 9);
      return {
        i,
        variant,
        floor,
        bench,
        color,
        size,
        sku,
        label:
          apparelStyles[bench] +
          " · " +
          apparelColors[color] +
          " · " +
          apparelSizes[size],
        slot:
          floor + 2 + "F-W0" + (bench + 1) + "-P" + (color + 1) + (size + 1),
        face,
        back,
        opening: face + back,
        held: 0,
        moving: null,
        count: null,
        history: [],
        picked: 0,
        received: 0,
        adjustment: 0,
        loaded: 0,
        short: 0,
      };
    });
  }
  available(c) {
    return c.count ? 0 : c.face - c.held;
  }
  event(c, action, detail) {
    c.history.unshift({ at: this.tick, action, detail });
    if (c.history.length > 32) c.history.pop();
  }
  reserve(c, o) {
    if (o.cell || o.variant !== c.variant || this.available(c) < 1)
      return false;
    o.cell = c;
    c.held++;
    this.event(c, "预留", o.id);
    return true;
  }
  pick(o) {
    const c = o.cell;
    if (!c || o.taken) return false;
    if (c.held < 1 || c.face < 1 || c.count)
      throw Error("Invalid reservation " + o.id);
    o.taken = true;
    if (this.supply) {
      o.unit = c.faceUnits.shift();
      if (o.unit?.task)
        Object.assign(o.unit, {
          state: "拣出",
          bill: o.id,
          picked: this.tick * pitchTime,
        });
    }
    c.held--;
    c.face--;
    c.picked++;
    this.event(c, "拣出 −1", o.id);
    return true;
  }
  startCount(c) {
    if (c.held || c.count || c.moving) return false;
    c.count = { actual: null };
    this.event(c, "开始盘点", "拣选位冻结");
    return true;
  }
  submitCount(c, actual) {
    if (
      !c.count ||
      c.count.actual !== null ||
      !Number.isInteger(actual) ||
      actual < 0 ||
      actual > faceCapacity
    )
      return false;
    c.count.actual = actual;
    this.event(c, "待复核", "实盘 " + actual + " 件");
    return true;
  }
  resolveCount(c, accept) {
    if (!c.count || (accept && c.count.actual === null)) return false;
    if (accept) {
      const diff = c.count.actual - c.face;
      if (this.supply) {
        for (let i = 0; i < diff; i++) c.faceUnits.push({ gain: true });
        for (let i = 0; i < -diff; i++)
          this.supply.resolve(c.faceUnits.pop(), "盘亏");
      }
      c.adjustment += diff;
      c.face = c.count.actual;
      this.event(c, "盘点确认", "差异 " + (diff > 0 ? "+" : "") + diff);
    } else this.event(c, "取消盘点", "保留原账");
    c.count = null;
    return true;
  }
  receive(c, source) {
    if (this.supply) return this.supply.request(c, source);
    const incoming = reserveCapacity - c.back;
    if (!incoming) return false;
    c.back += incoming;
    c.received += incoming;
    this.event(c, "后备到货", "+" + incoming + " 件");
    return true;
  }
  refill(c) {
    if (c.moving || c.count || !c.back || c.face >= faceCapacity) return false;
    const qty = Math.min(faceCapacity - c.face, c.back);
    c.back -= qty;
    c.moving = { qty, start: this.tick, end: this.tick + 20 };
    if (this.supply) {
      c.moving.units = c.backUnits.splice(0, qty);
      for (const u of c.moving.units) if (u?.task) u.state = "移位中";
    }
    this.event(c, "发起补货", "后备 −" + qty);
    return true;
  }
  step(tick) {
    this.tick = tick;
    this.supply?.step(tick);
    for (const c of this.cells) {
      if (c.moving && tick >= c.moving.end) {
        if (this.supply) {
          c.faceUnits.push(...c.moving.units);
          for (const u of c.moving.units) if (u?.task) u.state = "拣选位";
        }
        c.face += c.moving.qty;
        this.event(c, "补货入位", "拣选 +" + c.moving.qty);
        c.moving = null;
      }
      // Reorder full cases separately from the local reserve-to-face move.
      if (this.supply && this.automatic && c.back <= 10 && !c.incoming)
        this.receive(c);
      if (
        this.automatic &&
        !c.count &&
        !c.moving &&
        this.available(c) <= reorderPoint
      ) {
        if (!this.supply && c.back < faceCapacity) this.receive(c);
        this.refill(c);
      }
    }
  }
  status(c) {
    if (c.count) return c.count.actual === null ? "盘点中" : "待复核";
    if (c.moving) return "补货中";
    if (!this.available(c)) return "缺货";
    return this.available(c) <= reorderPoint ? "低库存" : "正常";
  }
}
