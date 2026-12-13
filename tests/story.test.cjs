const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
const source = (name) =>
  fs.readFileSync(
    path.join(__dirname, "../frontend/warehouse", name + ".js"),
    "utf8",
  );
const ctx = vm.createContext({});
const layout = source("layout");
vm.runInContext(
  [
    layout.slice(
      layout.indexOf("const point ="),
      layout.indexOf("function rect("),
    ),
    "const slotX=()=>-1.67,slotZ=()=>-7.25,wallZ=15,handoff=18,crossX=-12.3,dockX=()=>0;",
    source("routes"),
    source("story").split("function listJobs")[0],
    source("activity").split("const stats =")[0],
    source("../vendor/hyperframes/frame"),
  ].join("\n"),
  ctx,
);
const job = {
  born: 17,
  items: [{ pick: 19.6 }],
  d: 1,
  s: 1,
  jp: 140,
  js: 145,
  st: { x: -2, z: 6, y: 0.13 },
  rp: 172,
  rs: 177.3,
  vp: 181,
  vs: 187.2,
  loc: { x: -4, az: 24, z: 26.1, y: 5.83, side: 1 },
};
test("all seven chapters follow recorded events and never rewind during playback", () => {
  const beats = [0, 2, 5, 8, 10, 13, 17];
  const times = [17, 19.6, 140, 145, 172, 181, 187.2];
  for (const [i, s] of beats.entries()) {
    const { t, i: phase } = ctx.sample(job, s);
    assert.equal(t, times[i]);
    assert.equal(phase, i);
    assert.equal(ctx.stageOf(job, t), i);
  }
  let last = -Infinity;
  for (let f = 0; f <= 432; f++) {
    const { t } = ctx.sample(job, f / 24);
    assert.ok(t >= last);
    last = t;
  }
  assert.equal(ctx.stamp(540), "D2 08:00");
});
test("the same pallet reaches staging, handoff and its reserved slot", () => {
  const close = (p, q) =>
    assert.ok(["x", "y", "z"].every((k) => Math.abs(p[k] - q[k]) < 1e-6));
  close(ctx.position(job, job.js), job.st);
  close(ctx.position(job, job.rs), { x: 0, z: 18, y: 0.13 });
  close(ctx.position(job, job.vs), job.loc);
});
test("hourly detail counts the same events as the shift counters", () => {
  const rows = ctx.hourly(
    540,
    721,
    [539, 539.5, 599, 599.5, 720, 721].map((a) => ({ a })),
    [539, 540, 599, 600, 721, 722].map((vs) => ({ vs })),
  );
  assert.equal(rows.length, 9);
  assert.equal(rows[0].scans, 2);
  assert.equal(rows[0].stored.length, 2);
  assert.equal(
    rows.reduce((n, r) => n + r.scans, 0),
    4,
  );
  assert.equal(
    rows.reduce((n, r) => n + r.stored.length, 0),
    4,
  );
});
test("HyperFrames samples identical chapter boundaries for MP4 and GIF", () => {
  for (const fps of [8, 24]) {
    let t = -1;
    const adapter = ctx.createGSAPFrameAdapter({
      fps,
      timeline: { duration: () => 18, seek: (s) => (t = s) },
    });
    assert.equal(adapter.getDurationFrames(), 18 * fps);
    for (const time of [0, 2, 5, 8, 10, 13, 17]) {
      adapter.seekFrame(time * fps);
      assert.equal(t, time);
    }
  }
});
