let selectedLane = -1;
function focusLane(i) {
  view(6);
  selectedLane = i;
  const m = laneModels[i],
    l = shipping.lanes[i];
  moveTo({
    x: m.x,
    y: 1.35,
    z: l.live ? -8.4 : 10.7,
    size: l.live ? 9 : 7.6,
    width: 6,
    angle: 12,
    tilt: 54,
  });
  $("title").textContent = l.id + " · " + (l.live ? "直接装车" : "滑道码托");
  $("legend").textContent = l.live
    ? "Live Loading · 每车 60 箱"
    : "Palletize · 每托 12 箱";
  shippingPanel();
}
const laneControls = shipping.lanes.map((l, i) => {
  const row = document.createElement("div");
  row.className = "shipLane";
  const b = document.createElement("button"),
    toggle = document.createElement("button");
  b.innerHTML =
    "<strong>" +
    l.id +
    " ›</strong><span></span><i><em></em></i><small></small>";
  b.onclick = () => focusLane(i);
  toggle.onclick = () => {
    l.open = !l.open;
    shippingPanel();
    if (paused) render();
  };
  row.append(b, toggle);
  $(l.live ? "liveLanes" : "palletLanes").append(row);
  return { b, toggle, row };
});
$("shipHome").onclick = () => view(6);
$("shipEnter").onclick = () => view(6);
function shippingPanel() {
  $("shipUI").hidden = mode !== 6;
  document.body.classList.toggle("shipping", mode === 6);
  if (mode !== 6) return;
  const lanes = shipping.lanes;
  const sums = lanes.reduce(
    (a, l) => {
      a[l.live ? 0 : 1] += l.today;
      a[2] += l.passed;
      return a;
    },
    [0, 0, 0],
  );
  $("shipStats").textContent =
    "环上 " +
    shipping.carriers.filter(Boolean).length +
    " 箱 · 本班回流 " +
    sums[2] +
    " 次";
  $("liveTotal").textContent = sums[0] + " 箱";
  $("palletTotal").textContent = sums[1] + " 箱";
  for (const [i, l] of lanes.entries()) {
    const { b, toggle, row } = laneControls[i],
      cap = l.live ? 60 : 12;
    row.classList.toggle("highlight", selectedLane === i);
    b.querySelector("span").textContent = "本班 " + l.today + " 箱";
    b.querySelector("em").style.width = ((l.count % cap) * 100) / cap + "%";
    b.querySelector("small").textContent =
      (l.live ? "车内 " : "在码 ") +
      (l.count % cap) +
      " / " +
      cap +
      " · " +
      (l.fault
        ? "故障回流"
        : !l.open
          ? "已暂停"
          : l.dock?.exit != null
            ? l.dock.state(shipping.tick)
            : "运行");
    toggle.textContent = l.open ? "暂停" : "恢复";
    toggle.classList.toggle("stopped", !l.open);
    toggle.setAttribute("aria-label", l.id + toggle.textContent);
  }
}
