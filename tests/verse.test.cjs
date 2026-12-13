const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  verseSite,
  verseAreas,
  deckAction,
  deckRoute,
  shoeWave,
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
        if (i === 0 && level === 0) {
          assert.equal(mode, "omni");
          continue;
        }
        const pose = actions[j + 1][2];
        assert.equal(typeof mode, "string");
        assert.ok(pose.sub && pose.dist > 0);
        assert.ok(
          [pose.x, pose.y, pose.z, pose.tilt, pose.angle, pose.dist].every(
            Number.isFinite,
          ),
        );
        assert.deepEqual([pose.x, pose.z], [x, z]);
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

test("All thirteen floor links and each station resolve inside the selected building", () => {
  let floors = 0;
  for (const [id, building] of verseSite.slice(0, 4).entries()) {
    const slug = ["omni", "asrs", "apparel", "footwear"][id];
    for (const [f, level] of building.levels.entries()) {
      floors++;
      assert.equal(deckAction(level, -1), null);
      for (let j = 0; j < level.length - 1; j++)
        assert.equal(deckAction(level, j), level[j + 1]);
      const route = slug + "-" + (f + 1);
      assert.deepEqual(deckRoute(route), [id, f, -1]);
      assert.ok(level.length >= 4);
      for (let k = 1; k < level.length; k++)
        assert.deepEqual(deckRoute(route + "-" + k), [id, f, k - 1]);
      assert.equal(deckRoute(route + "-" + level.length), null);
    }
  }
  assert.equal(floors, 13);
  for (const key of [
    "asrs-3",
    "omni-0",
    "apparel-4",
    "footwear-5-2",
    "lab-1",
    "ops",
    "omni",
    "omni-floor",
  ])
    assert.equal(deckRoute(key), null);
});
test("Shoe cartons keep the same identity, branch and dock through both transfers", () => {
  for (const n of [0, 12, 47, 360, 789]) {
    const start = 1.5 * n,
      id = "FW-" + String(n + 1).padStart(5, "0");
    for (const age of [0, 11.99, 12, 18, 23.99, 24, 35.99]) {
      const wave = shoeWave(start + age),
        box = wave.find((o) => o.id === id);
      assert.equal(new Set(wave.map((o) => o.id)).size, wave.length);
      assert.equal(box.f, 2 - Math.floor(age / 12));
      assert.equal(box.lane, n % 6);
      assert.equal(box.exit, n % 10);
      assert.ok(box.progress >= 0 && box.progress < 1);
    }
    assert.ok(!shoeWave(start + 36).some((o) => o.id === id));
  }
});
