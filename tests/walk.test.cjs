const { test } = require("node:test"),
  assert = require("node:assert/strict");
const fs = require("node:fs"),
  path = require("node:path"),
  vm = require("node:vm");
function read(name) {
  return fs.readFileSync(
    path.join(__dirname, "../frontend/warehouse", name + ".js"),
    "utf8",
  );
}
const layout = read("layout");
const { dockX, dockPos, jackPose, idleJack, packerPose } = vm.runInNewContext(
  layout.slice(
    layout.indexOf("const pitch ="),
    layout.indexOf("function rect("),
  ) +
    read("routes") +
    "\n;({dockX,dockPos,jackPose,idleJack,packerPose})",
);
function feet(p) {
  return [p.x + 1.84 * Math.cos(p.rot), p.z - 1.84 * Math.sin(p.rot)];
}
function distance(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
test("tiller, worker and load stay connected through approach, staging and parking", () => {
  for (let d = 0; d < 3; d++)
    for (let s = 0; s < 6; s++)
      for (const dx of [-2.12, 0, 2.12]) {
        const job = { d, s, jp: 5, js: 10, st: { x: dockX(d) + dx, z: 6 } };
        const a = dockPos(job),
          start = jackPose(job, 0),
          end = jackPose(job, 1);
        assert.ok(distance([a.x, a.z], [start.x, start.z]) < 1e-8);
        assert.ok(distance([job.st.x, 6], [end.x, end.z]) < 1e-8);
        let prev;
        for (let i = 0; i <= 1300; i++) {
          const t = i / 100,
            pose =
              t < 5
                ? idleJack(d, null, job, t)
                : t < 10
                  ? jackPose(job, (t - 5) / 5)
                  : idleJack(d, job, null, t);
          const pos = feet(pose);
          if (prev) assert.ok(distance(pos, prev) < 0.17, "jump at " + t);
          assert.ok(Math.abs(pos[0] - dockX(d)) < 4.12, "neighboring dock");
          for (let k = 0; k < 6; k++) {
            const c = dockPos({ d, s: k });
            assert.ok(
              Math.abs(pos[0] - c.x) > 0.96 || Math.abs(pos[1] - c.z) > 0.82,
              "worker enters pallet",
            );
          }
          prev = pos;
        }
      }
});
test("packers walk in the inner strip and reach the selected position before pick", () => {
  for (let d = 0; d < 3; d++)
    for (let side = 0; side < 2; side++)
      for (let i = 0; i < 3; i++)
        for (let k = 0; k < 3; k++) {
          const a = { lot: { d, s: side * 3 + i }, pick: 0, put: 2 },
            b = { lot: { d, s: side * 3 + k }, pick: 5.1, put: 7.1 };
          for (let t = 0; t <= 5.1; t += 0.025) {
            const p = packerPose(d, side, a, b, t);
            const x = Math.abs(p.x - dockX(d));
            assert.ok(x > 0.89 && x < 1.13);
            if (t <= 2) assert.equal(p.travel, 0);
          }
          assert.ok(
            Math.abs(
              packerPose(d, side, a, b, 5.1).z - dockPos(b.lot).z - 0.42,
            ) < 1e-7,
          );
        }
});
