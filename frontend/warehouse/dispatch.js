let seed = crypto.getRandomValues(new Uint32Array(1))[0];
function rand() {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
}
const lots = [],
  cartons = [],
  jobs = [],
  bins = Array.from({ length: 3 }, () => Array(6).fill(null)),
  jackFree = [-1e4, -1e4, -1e4],
  stageFree = Array.from({ length: 3 }, () => Array(3).fill(-1e4));
let rcFree = -1e4,
  vnaFree = -1e4,
  gateFree = -1e4,
  id = 0;
const assignments = [[], [], []],
  waiting = [],
  block = Array.from({ length: 3 }, () => Array(6).fill(-1e4));
function dispatch(lot, base) {
  const d = lot.d,
    s = lot.s;
  lot.jp = Math.max(base + 4.8, lot.full, jackFree[d] + 4.8);
  let st = stageFree[d].indexOf(Math.min(...stageFree[d]));
  lot.jp = Math.max(lot.jp, stageFree[d][st] - 5);
  lot.st = point(dockX(d) + (st - 1) * 2.12, stageFront + 1);
  lot.js = lot.jp + 5.0;
  jackFree[d] = lot.js + 2.5;
  block[d][s] = lot.jp + 1;
  lot.rp = Math.max(lot.js + 0.3, rcFree, gateFree - 4.7);
  lot.rs = lot.rp + 5.3;
  stageFree[d][st] = lot.rp + 0.8;
  lot.vp = Math.max(lot.rs + 1.4, vnaFree);
  gateFree = lot.vp + 1.1;
  rcFree = lot.rs + 4.1;
  lot.vs = lot.vp + 6.2;
  vnaFree = lot.vs + 3.5;
  lot.loc = stock.reserve(lot.id, base);
  jobs.push(lot);
}
let step = -84;
function generate(until) {
  while (step * 2.55 < until) {
    const base = step * 2.55;
    stock.settle(jobs, base);
    shipping.advance(base, shiftBase);
    while (waiting.length && waiting[0].full <= base && stock.ready(base))
      dispatch(waiting.shift(), base);
    for (let d = 0; d < 3; d++) {
      const a = base + d * 0.18,
        side = (step + d) & 1;
      let choices = [0, 1, 2]
        .map((i) => i + 3 * side)
        .filter((i) => !bins[d][i]?.sealed && block[d][i] <= a);
      if (!choices.length) continue;
      let last = assignments[d][side];
      if (choices.length > 1) choices = choices.filter((i) => i !== last);
      let s = choices[Math.floor(rand() * choices.length)];
      assignments[d][side] = s;
      let lot = bins[d][s];
      if (!lot || lot.sealed || lot.count === 12) {
        lot = { id: ++id, d, s, count: 0, items: [], born: a };
        bins[d][s] = lot;
        lots.push(lot);
      }
      let c = { a, pick: a + 2.6, put: a + 4.6, lot, n: lot.count++ };
      lot.items.push(c);
      cartons.push(c);
      if (lot.count === 12) {
        lot.full = c.put;
        lot.sealed = true;
        waiting.push(lot);
        waiting.sort((x, y) => x.full - y.full);
      }
    }
    step++;
    for (const j of jobs) {
      if (j.jp + 1 <= base && bins[j.d][j.s] === j) bins[j.d][j.s] = null;
    }
  }
}
