const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const THREE = require("../frontend/vendor/three/three.min.js");

const source = (name) =>
  fs.readFileSync(path.join(__dirname, "../frontend", name + ".js"), "utf8");
function buildRoom() {
  const campus = new THREE.Scene();
  const elements = {
    gallery: { append() {} },
    qcState: { classList: { toggle() {} } },
  };
  const $ = (key) => (elements[key] ??= {});
  const tabs = [];
  const btn = (parent, name, click) => {
    const tab = { name, click, setAttribute() {} };
    tabs.push(tab);
    return tab;
  };
  const document = {
    body: { classList: { toggle() {} } },
    createElement: () => ({
      firstChild: {},
      toDataURL() {
        return "mock";
      },
      getContext: () => ({ fillText() {}, fillRect() {}, drawImage() {} }),
    }),
  };
  const clock = { now: () => 0 };
  const script = source("warehouse/room")
    .replace("/*LAB_TOOLS*/", () =>
      ["model", "geometry"].map((s) => source("lab/" + s)).join("\n"),
    )
    .replace("/*LAB_INTERIOR*/", () =>
      ["scene", "machines", "products", "inspection"]
        .map((s) => source("lab/" + s))
        .join("\n"),
    );
  // No warehouse model, shift clock or network provided to the component.
  const room = Function(
    "THREE",
    "scene",
    "document",
    "$",
    "btn",
    "performance",
    "renderer",
    "paintCamera",
    "moveTo",
    "shot",
    script + "\nreturn labRoom;",
  )(
    THREE,
    campus,
    document,
    $,
    btn,
    clock,
    {
      shadowMap: {},
      domElement: { width: 1440, height: 920 },
      getPixelRatio: () => 1,
      setViewport() {},
      render(root, optic) {
        const axis = optic.getWorldDirection(new THREE.Vector3());
        const target = new THREE.Vector3(11, 1.16, 54)
          .sub(optic.position)
          .normalize();
        assert.ok(
          axis.dot(target) > 0.9999,
          "inspection lens points at product in room coordinates",
        );
      },
    },
    () => {},
    () => {},
    () => {},
  );
  let ms = 0;
  clock.now = () => ms;
  const draw = (view, elapsed) => {
    ms += elapsed;
    return room.paint(view, ms, 0.15, 16);
  };
  return { room, campus, $, tabs, draw };
}
test("lab clock survives leaving the room, and lab pause and speed are local", () => {
  const { room, draw, $ } = buildRoom();
  room.select(true);
  draw(16, 0);
  assert.equal($("roomClock").textContent, "04:58");
  room.select(false);
  draw(0, 5000);
  room.select(true);
  draw(16, 0);
  assert.equal($("roomClock").textContent, "05:03");
  $("roomPause").onclick();
  draw(16, 60000);
  assert.equal($("roomClock").textContent, "05:03");
  $("roomRate").onchange({ target: { value: "4" } });
  $("roomPause").onclick();
  draw(16, 2000);
  assert.equal($("roomClock").textContent, "05:11");
});
test("all ten stations stay inside the translated shell, including the camera arm", () => {
  const { room, campus, draw, tabs } = buildRoom();
  const building = campus.children[0];
  const envelope = new THREE.Box3().setFromObject(building);
  assert.ok(envelope.min.z > 45 && envelope.max.x < 25);
  room.select(true);
  assert.equal(tabs.length, 12);
  tabs[0].click();
  assert.equal(draw(16, 0), campus);
  for (const tab of tabs.slice(1)) {
    tab.click();
    const focus = draw(16, 703);
    assert.notEqual(focus, campus);
    const box = new THREE.Box3().setFromObject(building);
    assert.ok(envelope.clone().expandByScalar(0.05).containsBox(box), tab.name);
  }
  room.select(false);
  assert.equal(draw(0, 0), campus);
  assert.equal(building.parent, campus);
  assert.equal(campus.children.length, 1);
});
