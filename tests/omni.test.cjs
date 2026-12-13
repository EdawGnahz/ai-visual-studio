const { test } = require("node:test");
const assert = require("node:assert/strict");
const { createOmniFlow } = require("../frontend/warehouse/omni-flow.js");
const { verseSite } = require("../frontend/warehouse/verse-layout.js");
const flow = createOmniFlow();
test("OMNI 1F keeps all seven stations in one model and each belt hands off at the same XYZ position", () => {
  const areas = verseSite[0].levels[0].slice(1);
  assert.equal(areas.length, 7);
  assert.ok(areas.every((a) => a[1] === "omni"));
  for (const paths of [flow.inbound, flow.outbound]) {
    for (const route of paths.flat()) {
      for (let i = 1; i < route.segments.length; i++) {
        const a = route.segments[i - 1].track,
          b = route.segments[i].track;
        assert.deepEqual(a.at(a.length), b.at(0));
      }
    }
  }
});
test("Four intake doors feed AS/RS or one of three inspection benches with an observable dwell", () => {
  const origins = new Set(),
    targets = new Set();
  for (let i = 115; i < 235; i++) {
    const t = flow.ticket(false, i);
    origins.add(t.source);
    targets.add(t.target);
    assert.equal(flow.locate(t, t.start).seg, "伸缩卸货");
    assert.equal(flow.locate(t, t.center + 1).seg, "收货分拣");
    const near = flow.locate(t, t.end - 0.6);
    assert.equal(near.id, t.id);
    assert.equal(near.seg, t.dest ? "台面复核" : "AS/RS 连廊");
    assert.equal(flow.locate(t, t.end).progress, 1);
    assert.equal(
      flow.active(t.end).some((item) => item.id === t.id),
      false,
    );
  }
  assert.equal(origins.size, 4);
  assert.equal(targets.size, 4);
});
test("Labelers and shipping lanes preserve carton identity and converge on all ten dock doors", () => {
  const origins = new Set(),
    targets = new Set();
  for (let i = 124; i < 210; i++) {
    const t = flow.ticket(true, i);
    origins.add(t.source);
    targets.add(t.target);
    const stages = t.path.segments.map((x) => x.track.name);
    assert.equal(stages[0], "跨区供箱");
    assert.equal(stages[1], "自动贴标");
    assert.equal(stages.at(-2), "滑道分流");
    assert.equal(stages.at(-1), "装车月台");
    assert.equal(flow.locate(t, t.end - 1).id, t.id);
  }
  assert.equal(origins.size, 6);
  assert.equal(targets.size, 10);
});
test("The day boundary preserves in-flight boxes, counters and reproducible positions on both loops", () => {
  for (const base of [0, 540, 1080, 54000]) {
    for (const dt of [0, 0.75, 67, 420, 539.99]) {
      const t = base + dt,
        active = flow.active(t);
      assert.ok(active.length < 160);
      assert.equal(new Set(active.map((c) => c.id)).size, active.length);
      for (const out of [true, false]) {
        const q = flow.counts(base, t, out);
        const sum = (arr) => arr.reduce((x, y) => x + y, 0);
        assert.equal(q.started, sum(q.sources));
        assert.equal(q.finished, sum(q.targets));
        assert.equal(q.finished, sum(q.hours));
        assert.equal(
          q.carry + q.started - q.finished,
          active.filter((o) => o.out === out).length,
        );
      }
      for (const item of active)
        assert.deepEqual(flow.locate(item, t).p, item.p);
    }
  }
});
test("Sampled transfer slots keep the cartons clear across induction, sorting and discharge", () => {
  for (let t = 0; t < 540; t += 0.85) {
    const boxes = flow.active(t);
    for (let i = 0; i < boxes.length; i++)
      for (let j = 0; j < i; j++) {
        const a = boxes[i].p,
          b = boxes[j].p;
        if (Math.abs(a[0] - b[0]) > 1.6) continue;
        assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1.46);
      }
  }
});
