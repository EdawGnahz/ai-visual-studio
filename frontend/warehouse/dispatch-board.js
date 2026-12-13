// Operator controls remain live while the dispatch board is open.
let chartIndex = null,
  chosenAMR = 0;
const amrKeys = plant.collectors.map((a) =>
  btn("amrKeys", "", () => {
    chosenAMR = a.i;
    drawDispatch();
  }),
);
$("dispatchShow").onclick = () => {
  $("dispatchBoard").showModal();
  chartIndex = null;
  drawDispatch();
};
$("dispatchHide").onclick = () => $("dispatchBoard").close();
$("amrService").onclick = () => {
  const a = plant.collectors[chosenAMR];
  a.offline = !a.offline;
  drawDispatch();
};
$("amrLocate").onclick = () => {
  $("dispatchBoard").close();
  view(15);
  chosenCell = chosenAMR * 3 + 1;
  $("amrView").click();
};
const hourButtons = Array.from({ length: 9 }, (_, i) => {
  const b = btn("pulseChart", "", () => {
    chartIndex = i;
    drawDispatch();
  });
  b.innerHTML =
    "<em></em><em></em><em></em><small>" +
    String(8 + i).padStart(2, "0") +
    "</small>";
  return b;
});
function drawDispatch() {
  if (!$("dispatchBoard").open) return;
  const shift = (shiftDay - 1) * 9;
  const hours = Array.from({ length: 9 }, (_, i) =>
    plant.hourly.find((r) => r.hour === shift + i),
  );
  const current = Math.min(8, Math.floor(minutes / 60));
  const scale = Math.max(
    10,
    ...hours.filter(Boolean).flatMap((r) => [r.out, r.sorted, r.delivered]),
  );
  const selected = chartIndex ?? current;
  hourButtons.forEach((b, i) => {
    const r = hours[i];
    b.disabled = !r;
    b.classList.toggle("selected", selected === i);
    ["out", "sorted", "delivered"].forEach(
      (key, j) =>
        (b.children[j].style.height = (r ? (r[key] * 94) / scale : 0) + "px"),
    );
  });
  const r = hours[selected];
  $("pulseInfo").textContent = r
    ? 8 +
      selected +
      " 时　出库 " +
      r.out +
      "　投递 " +
      r.sorted +
      "　集货 " +
      r.delivered +
      " 箱　异常 " +
      r.blocked.toFixed(1) +
      " 分"
    : "等待本班首个节拍";
  const a = plant.collectors[chosenAMR];
  for (const m of plant.collectors) {
    const b = amrKeys[m.i];
    const status = m.task
      ? m.task.items.length
        ? "载货"
        : "取箱"
      : m.charging
        ? "充电"
        : m.offline
          ? "停派"
          : "待命";
    b.classList.toggle("selected", a === m);
    b.innerHTML =
      "<b>AMR-0" +
      (m.i + 1) +
      "　" +
      status +
      "</b><span>" +
      Math.round(m.battery) +
      "% · " +
      m.done +
      " 趟</span><i style='width:" +
      m.battery +
      "%'></i>";
  }
  $("serviceInfo").textContent =
    "AMR-0" +
    (a.i + 1) +
    "　" +
    (a.offline ? "不接新任务" : "可派车") +
    "　充满 " +
    a.cycles +
    " 次 · 覆盖 R" +
    (a.i * 3 + 1) +
    " – R" +
    (a.i * 3 + 3);
  $("amrService").textContent = a.offline ? "恢复派车" : "停止接单";
  $("dispatchTitle").textContent = "跨楼调度　D" + shiftDay;
}
