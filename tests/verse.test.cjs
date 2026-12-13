const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  verseSite,
  verseAreas,
  verseFootwear,
} = require("../frontend/warehouse/verse-layout.js");
test("Campus keeps OMNI in front of AS/RS, apparel central, footwear east, and lab detached", () => {
  const [omni, hall, apparel, shoes, lab] = verseSite;
  assert.deepEqual(
    verseSite.map((b) => b.levels.length),
    [5, 2, 3, 3, 1],
  );
  assert.equal(hall.h, 20);
  assert.equal(omni.x, hall.x);
  assert.ok(omni.z > hall.z && omni.x < apparel.x && apparel.x < shoes.x);
  assert.equal(lab.levels[0][1][1], 16);
  for (const [i, a] of verseSite.entries())
    for (const b of verseSite.slice(i + 1)) {
      assert.ok(
        Math.abs(a.x - b.x) > (a.w + b.w) / 2 ||
          Math.abs(a.z - b.z) > (a.d + b.d) / 2,
        a.code + " overlaps " + b.code,
      );
    }
});
test("Every floor action has a clickable on-deck position and a valid equipment view", () => {
  for (const [i, b] of verseSite.slice(0, 4).entries()) {
    assert.equal(b.levels.length, verseAreas[i].length);
    for (const [level, actions] of b.levels.entries()) {
      const spots = verseAreas[i][level];
      assert.equal(actions.length - 1, spots.length);
      for (const [j, [name, mode]] of actions.slice(1).entries()) {
        const [x, z] = spots[j];
        assert.ok(Math.abs(x) <= b.w / 2 && Math.abs(z) <= b.d / 2, name);
        assert.ok(
          i === 0 && level === 0
            ? mode === "omni"
            : i === 3
              ? mode === "shoes"
              : [1, 2, 3, 4, 6, 7, 8, 9, 11, 12, 14, 15].includes(mode),
          name,
        );
      }
    }
  }
});
test("Footwear handoffs and loading conserve released boxes across shifts", () => {
  assert.deepEqual(verseFootwear(0), { released: 1, merged: 0, shipped: 0 });
  assert.deepEqual(verseFootwear(18), { released: 13, merged: 1, shipped: 0 });
  assert.deepEqual(verseFootwear(36), { released: 25, merged: 13, shipped: 1 });
  for (let t = 0; t < 2160; t += 0.5) {
    const { released, merged, shipped } = verseFootwear(t);
    assert.ok(shipped <= merged && merged <= released);
    assert.equal(released - shipped, Math.min(24, released));
  }
});
