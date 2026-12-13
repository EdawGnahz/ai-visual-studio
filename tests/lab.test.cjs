const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path");
const src = fs.readFileSync(
  path.join(__dirname, "../frontend/lab/model.js"),
  "utf8",
);
const { release, flip, shelf, locationOf, totals, reject, shoe } = Function(
  src + ";return {release,flip,shelf,locationOf,totals,reject,shoe}",
)();
test("lab pallets unload top first with no duplicated carton", () => {
  for (let i = 0; i < 160; i += 4)
    assert.deepEqual(
      [0, 1, 2, 3].map((k) => flip(i + k)),
      [i + 3, i + 2, i + 1, i],
    );
});
test("rejects go to review and accepted products reach the right station", () => {
  for (let i = 0; i < 400; i++) {
    const b = release(i);
    assert.deepEqual(locationOf(i, b + 2.39), [6, 1, -4]);
    if (reject(i)) {
      assert.equal(locationOf(i, b + 4), null);
      continue;
    }
    assert.deepEqual(locationOf(i, b + 6), shelf(i));
    assert.ok(Math.abs(locationOf(i, b + 13)[0] - (shoe(i) ? 0 : -6)) < 1e-7);
    assert.ok(locationOf(i, b + 16.9)[0] < -16);
    assert.equal(locationOf(i, b + 17), null);
  }
});
test("inventory and throughput agree with visible work in progress for 500 beats", () => {
  for (let t = 30; t < 530; t += 0.25) {
    const stats = totals(t),
      bins = new Set();
    let active = 0;
    for (let i = Math.floor(t) - 26; i <= t; i++) {
      const p = locationOf(i, t);
      if (!p) continue;
      active++;
      assert.ok(p.every(Number.isFinite));
      if (t - release(i) >= 4 && t - release(i) < 9) {
        const key = p.join();
        assert.ok(!bins.has(key));
        bins.add(key);
      }
    }
    assert.equal(active, stats.active);
  }
});
