// Hourly buckets use the same shift boundaries as the headline counters.
function hourly(base, t, boxes, pallets) {
  const rows = Array.from({ length: 9 }, (_, i) => ({
    hour: 8 + i,
    scans: 0,
    stored: [],
  }));
  const index = (time) => Math.min(8, Math.floor((time - base) / 60));
  for (const { a } of boxes)
    if (a + 0.5 >= base && a + 0.5 <= t) rows[index(a + 0.5)].scans++;
  for (const job of pallets)
    if (job.vs >= base && job.vs <= t) rows[index(job.vs)].stored.push(job);
  return rows;
}
const stats = $("daily");
stats.tabIndex = 0;
stats.setAttribute("role", "button");
stats.setAttribute("aria-label", "打开本班小时趋势与上架回放");
stats.onkeydown = (e) => {
  if (["Enter", " "].includes(e.key)) {
    e.preventDefault();
    stats.click();
  }
};
let statsPause = false;
function hourlyDetails(i, rows) {
  const row = rows[i];
  [...$("bars").children].forEach((b, k) =>
    b.setAttribute("aria-pressed", i === k),
  );
  $("rangeSummary").textContent =
    row.hour +
    ":00 – " +
    (row.hour + 1) +
    ":00　扫码 " +
    row.scans +
    " 箱　上架 " +
    row.stored.length +
    " 托";
  $("hourJobs").replaceChildren();
  for (const job of row.stored) {
    const b = btn("hourJobs", "", () => {
      $("activity").close();
      paused = statsPause;
      startStory(job);
    });
    b.innerHTML =
      "<b>PLT-" +
      job.id +
      "</b><span>D0" +
      (job.d + 1) +
      " → " +
      job.loc.code +
      "</span><strong>回放 ›</strong>";
  }
  if (!row.stored.length) $("hourJobs").textContent = "这段时间没有上架记录";
}
stats.onclick = () => {
  statsPause = paused;
  paused = true;
  const rows = hourly(shiftBase, now, cartons, jobs);
  $("bars").replaceChildren();
  const high = Math.max(...rows.map((r) => r.stored.length), 1);
  for (const [i, row] of rows.entries()) {
    const count = row.stored.length;
    const b = btn("bars", "", () => hourlyDetails(i, rows));
    b.innerHTML =
      "<b>" +
      count +
      '</b><i style="height:' +
      (3 + (100 * count) / high) +
      'px"></i><span>' +
      String(row.hour).padStart(2, "0") +
      "</span>";
    b.setAttribute("aria-label", row.hour + "点上架" + count + "托");
    b.disabled = i * 60 > minutes;
  }
  hourlyDetails(Math.min(8, Math.floor(minutes / 60)), rows);
  $("activity").showModal();
  if (!reduced.matches)
    anime.animate("#bars i", {
      scaleY: [0, 1],
      duration: 500,
      delay: anime.stagger(36),
      ease: "out(4)",
    });
};
$("activity").oncancel = () => {
  paused = statsPause;
  prev = performance.now();
};
$("backStats").onclick = () => {
  $("activity").close();
  paused = statsPause;
  prev = performance.now();
};
$("inspectAction").onclick = () => {
  const job = jobs.find((j) => j.id === selectedCell?.id);
  if (!job) return;
  dialog.addEventListener("close", () => choose(job), { once: true });
  dialog.close();
};
