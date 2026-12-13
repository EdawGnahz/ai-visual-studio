const reduced = matchMedia("(prefers-reduced-motion: reduce)");
const poses = [
  "全仓",
  "收货",
  "暂存",
  "G1 通道",
  "VNA 高位",
  "俯视",
  "出货分拣",
  "2F 平台",
  "RFID",
  "东区发运",
  "控制塔",
  "服装拣选",
  "AS/RS",
  "主楼",
  "连廊",
  "机器人",
  "实验室",
];
const shots = [
  [63, 7, 45, 102, 6, 51, 119],
  [0, 1, -7, 10, 12, 49, 16],
  [0, 1, 6, 9, 17, 42, 17],
  [0, 2, 15, 7, 15, 38, 9],
  [-10, 4, 32, 19, 18, 41, 26],
  [63, 0, 41, 103, 0, 89.99, 113],
  [31, 1, 1.5, 23, 0, 59, 17],
  [25, 4, 31, 19, 11, 54, 18],
  [17.5, 1.8, 2, 5.2, -28, 39, 6],
  [57, 2, 14, 35, 10, 59, 24],
  [38, 1, -23, 26, -6, 54, 30],
  [48, 6, 57, 24, 9, 51, 29],
  [123, 19, 16, 46, 12, 33, 51],
  [18, 2, 12, 56, 6, 48, 65],
  [76, 7, 40, 16, -21, 34, 20],
  [117, 2, 104, 41, 5, 54, 54],
  [2, 1, 58, 16, 10, 47, 24],
];
function shot(i, d) {
  if (i === 13 && $("mount").clientWidth < $("mount").clientHeight * 0.8)
    return { x: 18, y: 2, z: 15, size: 42, angle: 0, tilt: 60, width: 60 };
  if (i === 7 && $("mount").clientWidth < $("mount").clientHeight * 0.8)
    return { x: 25, y: 4, z: 31, size: 21, angle: 6, tilt: 55, width: 19 };
  const [x, y, z, size, angle, tilt, width] = shots[i];
  return d == null
    ? { x, y, z, size, angle, tilt, width }
    : { x: dockX(d), y: 1, z: -7, size: 7.8, angle: 22, tilt: 38, width: 6 };
}
let mode = 0,
  focusDock = null,
  touring = false,
  nextCut = 0,
  cut = 0,
  moving = 0,
  follow = false,
  trackAt = 0;
const lens = Ola(shot(0), 850),
  mount = $("mount");
const animateIn = (el) => {
  if (!reduced.matches)
    el.animate(
      [
        { opacity: 0.68, transform: "translateY(6px)" },
        { opacity: 1, transform: "none" },
      ],
      { duration: 350, easing: "ease-out" },
    );
};
function moveTo(target, ms = 850) {
  const duration = reduced.matches ? 1 : ms;
  lens.set(target, duration);
  moving = performance.now() + duration + 50;
}
function tourState(value) {
  touring = value;
  if (!value) {
    follow = false;
    $("shotLabel").hidden = true;
  }
  $("tour").classList.toggle("active", value);
  $("tour").textContent = value ? "■ 结束巡览" : "▶ 自动巡览";
}
function view(i, d = null, auto = false) {
  if (document.body.classList.contains("verseMode") && !verse.internal)
    verse.leave();
  clearTrace();
  if (!auto) tourState(false);
  watchedBox = null;
  mode = i;
  labRoom.select(i === 16);
  selectedLane = -1;
  shippingPanel();
  outboundPanel();
  eastPanel();
  towerPanel();
  setupCampus();
  if (i === 9)
    [...$("eastViews").children].forEach((b, k) =>
      b.classList.toggle("active", k === 0),
    );
  if (i === 7)
    [...$("angles2").children].forEach((b, k) =>
      b.classList.toggle("active", k === 0),
    );
  focusDock = d;
  follow = i === 3 && d === -1;
  if (follow) {
    focusDock = d = null;
    trackAt = performance.now() + 950;
  }
  moveTo(
    follow
      ? { ...shot(3), x: rc.position.x, z: rc.position.z, tilt: 54, size: 8 }
      : shot(i, d),
    auto ? 1450 : 850,
  );
  [...$("views").children].forEach((b, k) => {
    b.classList.toggle("active", k === mode);
    b.setAttribute("aria-pressed", k === mode);
    if (k === mode)
      b.scrollIntoView({
        block: "nearest",
        inline: "nearest",
        behavior: "instant",
      });
  });
  slideSelection();
  $("title").textContent =
    d != null
      ? "D0" + (d + 1) + " 收货口"
      : [
          "物流园区",
          "三门收货",
          "暂存区",
          "G1 通道",
          "VNA 高位区",
          "平面总览",
          "环形出货分拣",
          "二楼钢平台",
          "RFID 通道机",
          "东区发运",
          "运营控制塔",
          "服装拣选中心",
          "箱式 AS/RS",
          "主楼总览",
          "双向连廊",
          "C 栋机器人中心",
          "D 栋机器人实验室",
        ][i];
  $("legend").textContent =
    d != null
      ? "左右各 3 个码托位 · 12 箱成托"
      : [
          "三门收货 → VNA → 二楼 → 分拣",
          "随机分箱 · 18 个线侧托盘位",
          "距滚筒线末端 5 个托盘位",
          "RC 叉车穿门转运至交接位",
          "720 个货位 · 3 条窄巷道",
          "拖动旋转 · 点击区域进入近景",
          "Shipping Sorter · 48 个载盘",
          "流利架拣箱 → 自动贴标 / 零件分拆",
          "1F · 整箱读码后进入分拣环线",
          "整托集货 · 小件复核与包装",
          "直装堆场 · 预约与设备调度",
          "2F / 3F · 拣货、分拣与合流",
          "B 栋 · 2 层 × 20 米 · 每层 18 台",
          "收货、上架与发运",
          "A 栋 ⇄ B 栋 · 纸箱直存",
          "攀爬、穿梭、扫码与翻盘投递",
          "独立测试间 · 10 个工位",
        ][i];
  if (follow) {
    $("title").textContent = "RC-02 跟拍";
    $("legend").textContent = "从暂存区穿过 G1，送至 VNA 交接位";
  }
  const label = $("shotLabel");
  label.hidden = !auto && !follow;
  label.firstChild.textContent =
    (auto ? String(cut + 1).padStart(2, "0") + "   /   " : "") +
    $("title").textContent;
  label.lastChild.textContent = $("legend").textContent;
  if (!label.hidden && !reduced.matches)
    label.animate(
      [
        { opacity: 0, translate: "0 14px" },
        { opacity: 1, translate: "0 0" },
      ],
      { duration: 650 },
    );
  animateIn($("title").parentElement);
}
const tourShots = [
  [1, 0],
  [1],
  [2],
  [3, -1],
  [4],
  [7],
  [8],
  [6],
  [9],
  [10],
  [11],
  [12],
  [14],
  [15],
  [5],
  [0],
];
function tourStep(ts) {
  view(tourShots[cut][0], tourShots[cut][1] ?? null, true);
  cut = (cut + 1) % tourShots.length;
  nextCut = ts + 7200;
}
$("tour").onclick = () => {
  tourState(!touring);
  if (touring) {
    cut = 0;
    tourStep(performance.now());
  }
};
function btn(parent, name, fn) {
  let b = document.createElement("button");
  b.textContent = name;
  b.onclick = fn;
  $(parent).append(b);
  return b;
}
poses.forEach((p, i) => btn("views", p, () => view(i)));
const indicator = document.createElement("i");
indicator.className = "selection";
$("views").after(indicator);
let segmentTween;
function slideSelection() {
  const el = $("views").children[mode],
    nav = $("views");
  if (!el || !nav.clientWidth) return;
  const x = el.offsetLeft - nav.scrollLeft;
  const target = {
    left: nav.offsetLeft + x,
    top: nav.offsetTop + el.offsetTop,
    width: el.offsetWidth,
    height: el.offsetHeight,
  };
  segmentTween?.pause();
  if (reduced.matches || !indicator.style.width) {
    for (const k in target) indicator.style[k] = target[k] + "px";
  } else
    segmentTween = anime.animate(indicator, {
      ...target,
      duration: 410,
      ease: "out(4)",
    });
}
new ResizeObserver(slideSelection).observe($("views"));
$("views").onscroll = slideSelection;
const pins = [
  [1, 0, 3, -9],
  [2, 0, 1, 6],
  [4, -11, 9, 32],
  [6, 31, 2, 2],
  [7, 27, 6, 31],
  [9, 56, 2, 8],
  [10, 34, 2, -24],
  [11, 49, 10, 57],
  [12, 123, 40, 18],
  [14, 77, 7, 41],
  [15, 117, 8, 102],
  [16, 2, 5, 58],
].map(([i, x, y, z]) => {
  const b = btn("mount", poses[i] + "  ›", () => view(i));
  b.className = "pin";
  return { i, b, v: new THREE.Vector3(x, y, z) };
});
function zoom(f) {
  tourState(false);
  const k =
    Math.max(skuTarget ? 1.5 : 3, Math.min(150, lens.$size * f)) / lens.$size;
  moveTo({ size: lens.$size * k, width: lens.$width * k }, 260);
}
$("plus").onclick = () => zoom(0.78);
$("minus").onclick = () => zoom(1.28);
$("reset").onclick = () => view(mode, focusDock);
const surface = renderer.domElement;
surface.onwheel = (e) => {
  e.preventDefault();
  zoom(Math.exp(Math.sign(e.deltaY) * 0.09));
};
let drag = null,
  pinch = null;
const pointers = new Map();
function distance() {
  const [a, b] = [...pointers.values()];
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
surface.onpointerdown = (e) => {
  if (tracked) view(mode);
  tourState(false);
  surface.setPointerCapture(e.pointerId);
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pointers.size >= 2) {
    drag = null;
    pinch = Math.max(1, distance());
    return;
  }
  drag = [e.clientX, e.clientY, lens.angle, lens.tilt];
  moveTo({ angle: lens.angle, tilt: lens.tilt }, 90);
};
surface.onpointermove = (e) => {
  if (!pointers.has(e.pointerId)) return;
  pointers.set(e.pointerId, [e.clientX, e.clientY]);
  if (pinch && pointers.size === 2) {
    const next = Math.max(1, distance());
    zoom(pinch / next);
    pinch = next;
    return;
  }
  if (drag)
    moveTo(
      {
        angle: drag[2] - (e.clientX - drag[0]) * 0.36,
        tilt: Math.min(
          89.99,
          Math.max(skuTarget ? 4 : 17, drag[3] + (e.clientY - drag[1]) * 0.23),
        ),
      },
      100,
    );
};
surface.onlostpointercapture = (e) => {
  pointers.delete(e.pointerId);
  drag = null;
  pinch = null;
};
new ResizeObserver(
  () => (moving = Math.max(moving, performance.now() + 150)),
).observe(mount);
let lastShadow = -Infinity;
function paintCamera() {
  const w = exporting ? 1280 : mount.clientWidth,
    h = exporting ? 720 : mount.clientHeight;
  if (!w || !h) return;
  if (
    surface.width !== Math.floor(w * renderer.getPixelRatio()) ||
    surface.height !== Math.floor(h * renderer.getPixelRatio())
  )
    renderer.setSize(w, h, false);
  if (verse.active && verse.paint(w, h)) return;
  if (follow && performance.now() > trackAt) {
    trackAt = performance.now() + 85;
    if (
      Math.abs(lens.$x - rc.position.x) + Math.abs(lens.$z - rc.position.z) >
      0.02
    )
      moveTo({ x: rc.position.x, z: rc.position.z }, 360);
  }
  const { x, y, z, size, angle, tilt, width } = story
      ? storyFrame().focus
      : lens,
    span = Math.max(size, (width * h) / w),
    a = (angle * Math.PI) / 180,
    b = (tilt * Math.PI) / 180;
  cam.left = (-span * w) / h;
  cam.right = -cam.left;
  cam.top = span - 0.025 * span;
  cam.bottom = -span - 0.025 * span;
  // A frontal rack section removes the operator and monitor between the lens and the bins.
  cam.near =
    skuTarget &&
    !story &&
    Math.sin(a) > 0.999 &&
    tilt < 7 &&
    Math.abs(x - 35.55) < 0.06
      ? 174.26
      : 0.1;
  cam.far = cam.near > 1 ? 176.1 : 390;
  cam.updateProjectionMatrix();
  cam.position.set(
    x + 175 * Math.sin(a) * Math.cos(b),
    y + 175 * Math.sin(b),
    z + 175 * Math.cos(a) * Math.cos(b),
  );
  cam.lookAt(x, y, z);
  const stampMs = performance.now();
  renderer.shadowMap.autoUpdate = false;
  if (story || stampMs - lastShadow >= 55 || paused) {
    renderer.shadowMap.needsUpdate = true;
    lastShadow = stampMs;
  }
  const viewport = labRoom.paint(story ? -1 : mode, stampMs, a, span);
  if (mode === 12 && !story) paintSection();
  else renderer.render(viewport, cam);
  for (const { i, b, v } of pins) {
    const p = v.clone().project(cam);
    b.hidden =
      !!tracked ||
      !!drag ||
      performance.now() < moving - 60 ||
      (mode !== 0 && mode !== 5 && mode !== 13) ||
      (mode === 13 && i !== 16 && (v.z > 45 || v.x > 74)) ||
      (mode !== 13 && v.x < 80 && ![6, 2, 4, 11, 14, 16].includes(i)) ||
      Math.abs(p.x) > 0.82 ||
      Math.abs(p.y) > 0.83;
    if (!b.hidden) {
      b.style.left = ((1 + p.x) * w) / 2 + "px";
      b.style.top = ((1 - p.y) * h) / 2 - 18 + "px";
    }
  }
}
function write(el, value) {
  if (el.textContent !== String(value)) {
    el.textContent = value;
    if (!reduced.matches)
      anime.animate(el, {
        translateY: [4, 0],
        opacity: [0.7, 1],
        duration: 280,
        ease: "out(3)",
      });
  }
}
function metric(id, key, i) {
  const el =
    i == null
      ? document.createElement("div")
      : btn(id, "", () => view(i, i === 3 ? -1 : null));
  if (i == null) $(id).append(el);
  el.className = "stat";
  el.innerHTML = "<span>" + key + "</span><b></b>";
  return (value) => write(el.lastElementChild, value);
}
const scanCount = metric("daily", "本班扫码 / 箱"),
  putCount = metric("daily", "本班上架 / 托"),
  opsRows = ["满托待拉", "暂存待取", "RC-02", "VNA-01"].map((s, i) =>
    metric("ops", s + "  ›", i + 1),
  );
const dockRows = docks.map((_, d) => {
  const el = btn("docks", "D0" + (d + 1) + "  ›", () => view(1, d));
  el.insertAdjacentHTML(
    "beforeend",
    '<span class="meter"><i></i></span><b></b>',
  );
  return (n) => {
    el.querySelector("i").style.transform = "scaleX(" + n / 72 + ")";
    write(el.lastChild, n + " 箱");
  };
});
const usedRow = metric("inventory", "在库 / 总计"),
  heldRow = metric("inventory", "预留 / 空闲"),
  outRow = metric("inventory", "累计 VNA 出库");
function updateLedger() {
  const used = stock.cells.filter((c) => c.stored !== null).length,
    held = stock.cells.filter((c) => c.id !== null && c.stored === null).length,
    free = stock.cells.length - used - held;
  usedRow(used + " / " + stock.cells.length);
  heldRow(held + " / " + free);
  outRow(stock.shipped + " 托");
  const percent = (100 * used) / stock.cells.length;
  $("ring").style.setProperty("--fill", percent + "%");
  write(
    $("ring").firstChild,
    free
      ? Math.floor(percent) + "%"
      : used === stock.cells.length
        ? "满仓"
        : "已分配",
  );
}
