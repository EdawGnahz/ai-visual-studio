// The campus uses a separate architectural camera. Equipment views share the
// existing warehouse clock, stock, operators, conveyors and dispatch queues.
const verse = (() => {
  const ui = $("verseUI"),
    T = THREE,
    ray = new T.Raycaster(),
    point = new T.Vector3(),
    bounds = new T.Box3();
  let active = false,
    internal = false,
    model,
    house = -1,
    floor = -1,
    station = -1,
    hover = -1;
  let lastFrame = 0,
    nextCard = 0,
    shadowDirty = true,
    split = 0,
    pose = null,
    yaw = 0,
    pitch = 0,
    scale = 1;
  const inOmni = () => house === 0 && floor === 0;

  let tracking = null,
    rackFocus = 2,
    dockFocus = -1;
  const layer = () => (floor >= 0 ? model.interior(house, floor) : null);
  function track(key) {
    tracking = key;
    scale = 1;
    yaw = pitch = 0;
    $("deckStatus").hidden = $("deckNext").hidden = !tracking;
    $("deckToggle").hidden = true;
    $("vData").hidden = station < 0 || !!tracking;
    $("deckFollow").disabled = false;
    $("deckFollow").textContent = tracking ? "退出跟随" : "跟随作业 ↗";
  }
  function candidate() {
    const p = action()?.[2] || { x: 0, z: 0 },
      kind = action()?.[1];
    const options = [...layer().objects.values()].filter(
      (o) => o.key !== tracking,
    );
    function score(o) {
      const preferred =
        (house === 1 && station < 2) || (house === 0 && floor > 1)
          ? o.control
          : kind === "amr"
            ? o.key.startsWith("AMR")
            : kind === "bot"
              ? o.key.startsWith("BOT")
              : kind === "rc"
                ? o.key.startsWith("RC")
                : kind === "vna"
                  ? o.key.startsWith("VNA")
                  : kind === "pick"
                    ? o.key.includes("-W")
                    : kind === "stage"
                      ? o.key.startsWith("PLT")
                      : false;
      const receiving = plant.inbox.some((box) => box?.id === o.key);
      const shipping = plant.transfers.some((box) => box.id === o.key);
      const match = [
        "inbound",
        "receiving",
        "north",
        "receiveLoop",
        "split",
        "spiral",
      ].includes(kind)
        ? receiving
        : [
              "shipLoop",
              "shipping",
              "loading",
              "refill",
              "pack",
              "pickShoe",
            ].includes(kind)
          ? shipping
          : false;
      return (
        Math.hypot(o.p[0] - p.x, o.p[2] - p.z) - (preferred || match ? 200 : 0)
      );
    }
    const best = options.sort((a, b) => score(a) - score(b))[0];
    if (best) track(best.key);
  }
  $("deckFollow").onclick = () => (tracking ? track(null) : candidate());
  $("deckNext").onclick = candidate;
  $("deckToggle").onclick = () => {
    const o = layer()?.objects.get(tracking);
    if (o?.control) {
      o.control.frozen = !o.control.frozen;
      nextCard = 0;
    } else if (o) {
      const c = garmentStock.cells.find((c) => c.slot === tracking);
      if (c) {
        clearSku();
        chooseSku(c);
        openSku();
      }
    }
  };
  function followStatus(o) {
    const set = (key, value) => {
      if ($(key).textContent !== value) $(key).textContent = value;
    };
    set("deckKey", o.key);
    set("deckState", o.state);
    const sku = house === 2 && floor > 0 && o.key.includes("-W");
    $("deckToggle").hidden = !o.control && !sku;
    set(
      "deckToggle",
      sku ? "查看库存" : o.control?.frozen ? "恢复设备" : "暂停设备",
    );
  }
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const current = () => verseSite[house],
    level = () => current()?.levels[floor];
  const action = () => deckAction(level(), station);
  const btnAt = (parent, text, fn, selected) => {
    const button = document.createElement("button");
    button.innerHTML = text;
    button.onclick = fn;
    if (selected != null) button.setAttribute("aria-pressed", selected);
    $(parent).append(button);
    return button;
  };
  const tabs = [
    ["总览", "OVERVIEW"],
    ...verseSite.slice(0, 4).map((a) => [a.name, a.code]),
  ].map(([name, code], k) =>
    btnAt("vNav", name + "<small>" + code + "</small>", () => go(k - 1), false),
  );
  const tags = verseSite.map((a, id) => {
    const b = btnAt(
      "vLabels",
      "<strong>" + a.code + "</strong><span>" + a.name + "</span>",
      () => go(id),
    );
    b.className = "vGlass";
    b.onpointerenter = () => (hover = id);
    b.onpointerleave = () => (hover = -1);
    return b;
  });
  const withView = (fn) => {
    internal = true;
    try {
      fn();
    } finally {
      internal = false;
    }
  };
  function reset() {
    if (action()?.[1] === "rack") {
      $("omniBanks").children[2].click();
      return;
    }
    dockFocus = -1;
    for (const b of $("omniBanks").children)
      b.setAttribute("aria-pressed", false);
    track(null);
  }
  function leave() {
    if (!active) return;
    active = false;
    ui.hidden = true;
    document.body.classList.remove("verseMode", "verseCut");
    surface.style.cursor = "";
    renderer.shadowMap.needsUpdate = true;
  }
  function open(entry) {
    if (story) return;
    if (!model) model = createVerseModel();
    active = true;
    ui.hidden = false;
    document.body.classList.add("verseMode");
    $("roomReturn").onclick = () => view(0);
    tourState(false);
    if (entry === "omni" || entry === "omni-floor")
      go(0, 0, entry === "omni" ? 0 : -1);
    else go(...(deckRoute(entry) || [-1]));
    pose = null;
    split = 0;
    lastFrame = 0;
  }
  // Keep labels glued to the geometry when the orbit camera moves.
  let spots = [];
  function makeSpots() {
    $("vSpots").replaceChildren();
    spots = [];
    if (house < 0 || station >= 0) return;
    const labels =
      floor < 0
        ? current().levels.map(([name], i) => i + 1 + "F　" + name)
        : level()
            .slice(1)
            .map(([name]) => name);
    spots = labels.map((name, k) => {
      const button = btnAt("vSpots", name, () =>
        floor < 0 ? go(house, k) : go(house, floor, k),
      );
      button.className = floor < 0 ? "vLayer" : "vArea";
      return button;
    });
  }
  function placeSpots(camera, w, h) {
    const used = [];
    spots.forEach((b, k) => {
      const a = current();
      const [x, z] =
        floor < 0 ? [a.w / 2 + 3, a.d * 0.28] : verseAreas[house][floor][k];
      const y =
        floor < 0
          ? model.shells[house].levels[k].deck.position.y + a.h * 0.6
          : 3;
      point.set(a.x + x, y, a.z + z).project(camera);
      const u = ((1 + point.x) * w) / 2,
        v = ((1 - point.y) * h) / 2;
      const marker = floor < 0;
      b.hidden =
        point.z > 1 ||
        u < (marker ? 8 : 40) ||
        u > w - (marker ? 129 : 40) ||
        v < 100 ||
        v > h - 145 ||
        used.some(
          ([x, y]) =>
            Math.abs(x - u) < (marker ? 120 : 90) && Math.abs(y - v) < 38,
        );
      if (!b.hidden) {
        used.push([u, v]);
        b.style.transform =
          "translate3d(" + Math.round(u) + "px," + Math.round(v) + "px,0)";
      }
    });
  }
  function go(id, f = -1, s = -1) {
    if (id === 4) {
      leave();
      $("roomReturn").onclick = open;
      view(16);
      return;
    }
    const old = house;
    house = id;
    dockFocus = -1;
    floor = f;
    station = s;
    hover = -1;
    nextCard = 0;
    shadowDirty = true;
    yaw = pitch = 0;
    scale = 1;
    if (old !== house && house !== -1) split = 0;
    const outside = id === -1,
      cut = !outside,
      a = current();
    const cls = document.body.classList;
    cls.toggle("verseCut", cut);
    ui.classList.toggle("vOmni", f >= 0);
    ui.classList.toggle("vInside", f >= 0 && s >= 0);

    track(null);
    $("deckTrack").hidden =
      f < 0 || ["staging", "rack"].includes(action()?.[1]);
    $("omniBanks").hidden = !["rack", "inbound"].includes(action()?.[1]);
    $("omniBanks").replaceChildren();
    if (action()?.[1] === "rack") {
      rackFocus = 2;
      for (const [j, label] of [
        ...rackSpec.widths.map((v) => v * 1000),
        "通道",
      ].entries())
        btnAt(
          "omniBanks",
          label,
          () => {
            track(null);
            rackFocus = j;
            nextCard = 0;
            [...$("omniBanks").children].forEach((b, n) =>
              b.setAttribute("aria-pressed", j === n),
            );
          },
          j === 2,
        );
    }
    if (action()?.[1] === "inbound") {
      for (let j = 0; j < 4; j++)
        btnAt(
          "omniBanks",
          "R0" + (j + 1),
          () => {
            track(null);
            const buttons = [...$("omniBanks").children];
            dockFocus = dockFocus === j ? -1 : j;
            buttons.forEach((b, index) =>
              b.setAttribute("aria-pressed", dockFocus === index),
            );
          },
          false,
        );
    }
    surface.style.cursor = "";
    if (mode !== 0) withView(() => view(0));
    if (old !== id && old !== -1 && id !== -1) {
      pose = null;
      if (!reduced.matches)
        surface.animate([{ opacity: 0.21 }, { opacity: 1 }], {
          duration: 430,
          easing: "ease-out",
        });
    }
    tabs.forEach((b, k) => b.setAttribute("aria-pressed", id === k - 1));
    makeSpots();
    $("vLabels").hidden = !outside;
    $("vData").hidden = s < 0;
    $("vBack").hidden = outside;
    $("vBack").textContent =
      s >= 0 ? "‹　楼层平面" : f >= 0 ? "‹　展开楼层" : "‹　园区总览";
    $("vKicker").textContent = outside
      ? "CAMPUS   /   01"
      : a.code +
        "   /   " +
        (f < 0 ? a.levels.length + " FLOORS" : f + 1 + "F");
    $("vTitle").textContent = outside
      ? "物流园区"
      : s >= 0
        ? action()[0]
        : f >= 0
          ? level()[0]
          : a.name;
    $("vSubtitle").textContent = outside
      ? "四栋作业楼　·　独立机器人实验室"
      : s >= 0
        ? action()[2]?.sub || ""
        : f >= 0
          ? "选择下方作业区查看近景"
          : "点击楼层查看作业平面";
    $("vHint").textContent = outside
      ? "拖动旋转　滚轮缩放　选择楼栋进入"
      : "拖动旋转　滚轮缩放　Esc 返回";
    if (f >= 0) $("vHint").textContent = "点选货物跟随　·　Esc 返回";
    const panel = $("vStages");
    panel.replaceChildren();
    if (f >= 0) {
      btnAt("vStages", "全层", () => go(id, f), s < 0);
      level()
        .slice(1)
        .forEach(([name], k) =>
          btnAt("vStages", name, () => go(id, f, k), k === s),
        );
    } else if (!outside) {
      a.levels.forEach(([name], k) =>
        btnAt("vStages", k + 1 + "F<span>" + name + "</span>", () => go(id, k)),
      );
    }
    if (!outside) {
      const b = panel.querySelector('[aria-pressed="true"]');
      if (b)
        panel.scrollLeft =
          b.offsetLeft - (panel.clientWidth - b.clientWidth) / 2;
      animateIn(panel);
    }
    animateIn($("vInfo"));
    if (s >= 0) animateIn($("vData"));
  }
  function back() {
    if (tracking) {
      reset();
      return;
    }
    if (station >= 0) go(house, floor);
    else if (floor >= 0) go(house);
    else if (house >= 0) go(-1);
  }
  $("vBack").onclick = back;
  $("vHome").onclick = () => go(-1);
  $("enterVerse").onclick = open;
  $("vOps").onclick = () => {
    leave();
    view(0);
  };
  $("vLab").onclick = () => go(4);
  $("vSku").onclick = () => openSku();
  $("vCases").onclick = () => openSupply();
  $("vPlay").onclick = () => {
    $("pause").click();
    nextCard = 0;
  };
  $("vRate").onclick = () => {
    const sel = $("speed");
    sel.selectedIndex = (sel.selectedIndex + 1) % sel.options.length;
    sel.dispatchEvent(new Event("change"));
    nextCard = 0;
  };
  $("vReset").onclick = reset;
  $("vClean").onclick = () => {
    $("vClean").setAttribute("aria-pressed", ui.classList.toggle("compact"));
  };
  function resizeBy(f) {
    scale = clamp(scale * f, 0.23, 2.5);
  }
  $("vPlus").onclick = () => resizeBy(0.8);
  $("vMinus").onclick = () => resizeBy(1.25);
  addEventListener("keydown", (e) => {
    if (active && e.key === "Escape" && !document.querySelector("dialog[open]"))
      back();
  });
  function clockAndCards(ts) {
    if (ts < nextCard) return;
    nextCard = ts + 250;
    const clock = $("vClockBar");
    clock.classList.toggle("hold", paused);
    const m = night
      ? (1020 + Math.floor(night * 150)) % 1440
      : 480 + Math.floor(minutes);
    const pad = (x) => String(x).padStart(2, "0");
    $("vClock").textContent =
      "D" +
      pad(shiftDay + (night >= 2.8 ? 1 : 0)) +
      "　" +
      pad(Math.floor(m / 60)) +
      ":" +
      pad(m % 60);
    $("vRate").textContent = speed * 60 + "×";
    const play = $("vPlay"),
      name = paused ? "继续模拟" : "暂停模拟";
    if (play.title !== name) {
      play.title = name;
      play.setAttribute("aria-label", name);
      play.innerHTML =
        '<svg viewBox="0 0 16 16"><path d="' +
        (paused ? "M3 1L15 8L3 15Z" : "M3 2H7V14H3ZM9 2H13V14H9Z") +
        '"/></svg>';
    }
    if (station < 0) return;
    const card = (id, title, hero, ratio, rows) => {
      const el = $("vCard" + id);
      const html =
        "<b>" +
        title +
        "</b><strong>" +
        hero +
        "</strong>" +
        (ratio == null
          ? ""
          : '<i style="--amount:' + clamp(ratio * 100, 0, 100) + '%"></i>') +
        rows.map(([k, v]) => "<div>" + k + "<em>" + v + "</em></div>").join("");
      if (el.innerHTML !== html) el.innerHTML = html;
    };
    if (house === 3) {
      const q = verseFootwear(now);
      card("A", "示范线 · 累计发出", q.released + " 箱", null, [
        ["拣货至合流", q.released - q.merged + " 箱"],
        ["合流至装车", q.merged - q.shipped + " 箱"],
      ]);
      card("B", "集货装车", q.shipped + " 箱", q.shipped / q.released, [
        ["已合流", q.merged + " 箱"],
        ["放箱间隔", "90 秒"],
      ]);
      return;
    }
    const kind = action()[1];
    if (house === 1 && !["bridge", "spiral", "eastLift"].includes(kind)) {
      const set = cranes.filter((c) => c.floor === floor),
        total = (k) => set.reduce((sum, c) => sum + c[k], 0),
        on = set.filter((c) => !c.frozen).length;
      card("A", "堆垛机运行", on + " / 18", on / 18, [
        ["楼层净高", "20 m"],
        ["暂停", 18 - on + " 台"],
      ]);
      card(
        "B",
        "本层在库",
        total("stored").toLocaleString() + " 箱",
        total("stored") / 13824,
        [
          ["累计入库", total("inbound")],
          ["累计出库", total("sent")],
        ],
      );
      return;
    }
    if (house === 0 || house === 1)
      return omniStats(card, floor, kind, rackFocus);
    if (kind === "rfid" && outbound.scans.length) {
      const r = outbound.scans[0];
      card("A", "RFID · 读码", r.lane, null, [
        ["箱号", r.carton],
        ["SKU", r.sku],
        ["件数", r.units],
      ]);
      card("B", "最近读取", readTime(r.time), null, [
        ["货位", r.slot],
        ["EPC", r.epc],
      ]);
      return;
    }
    if (kind === "sort" || kind === "rfid") {
      for (const live of [true, false]) {
        const lanes = shipping.lanes.filter((l) => l.live === live);
        card(
          live ? "A" : "B",
          live ? "本班直装" : "本班码托",
          lanes.reduce((n, l) => n + l.today, 0) + " 箱",
          null,
          lanes.map((l) => [l.id, l.today + " 箱"]),
        );
      }
      return;
    }
    if (kind === "out") {
      card("A", "整箱贴标", outbound.labeled + " 箱", null, [
        ["VNA 出库", stock.shipped + " 托"],
        ["分拆到达", outbound.repack + " 箱"],
      ]);
      card("B", "进入分拣环线", outbound.sent + " 箱", null, [
        ["RFID 读取", outbound.read + " 箱"],
        [
          "供箱状态",
          outbound.blocked
            ? "等待空载盘"
            : stock.auto
              ? "自动供托"
              : "暂停供托",
        ],
      ]);
      return;
    }
    if (floor > 0) {
      card(
        "A",
        "服装拣选",
        apparel.picked.reduce((x, y) => x + y, 0) + " 件",
        null,
        apparel.picked.map((v, i) => [i + 2 + "F", v + " 件"]),
      );
      card("B", "完成合流", apparel.released + " 件", null, [
        ["等候", apparel.waiting.length + " 件"],
        ["VNA 补给", desk.receipts.VNA + " 箱"],
        ["AS/RS 补给", desk.receipts["AS/RS"] + " 箱"],
      ]);
      return;
    }
    const stored = stock.cells.filter((c) => c.stored != null).length;
    const count = cartons.filter(
      (c) => c.a + 0.5 >= shiftBase && c.a + 0.5 <= now,
    );
    const docks = [0, 0, 0];
    for (const carton of count) docks[carton.lot.d]++;
    card(
      "A",
      "本班收货扫描",
      count.length + " 箱",
      null,
      docks.map((n, i) => ["D0" + (i + 1), n + " 箱"]),
    );
    card("B", "VNA 在库", stored + " 托", stored / stock.cells.length, [
      ["占用率", Math.round((100 * stored) / stock.cells.length) + "%"],
      ["总库位", stock.cells.length],
    ]);
  }
  function paint(w, h) {
    const ts = performance.now(),
      dt = clamp((ts - lastFrame) / 1000, 0, 0.19);
    lastFrame = ts;
    // Follow a shoe carton across the two vertical transfers. It keeps the
    // same identifier until the dispatch counter records it.
    if (house === 3 && tracking) {
      const o = shoeWave(now).find((o) => o.id === tracking);
      if (o && o.f !== floor) {
        const key = tracking;
        go(3, o.f, o.f === 1 ? 1 : 0);
        track(key);
      }
    }
    if (house === 2 && tracking) {
      const c = outbound.loads
        .flatMap((p) => p.boxes)
        .find((o) => "CTN " + o.number === tracking);
      const item = apparel.active.find((o) => o.id === tracking);
      if (c && !c.loose && floor === 1 && outbound.clock >= c.join - 8) {
        const key = tracking;
        go(2, 0, 4);
        track(key);
      } else if (item && floor === 2 && now / pitchTime >= item.induct) {
        const key = tracking;
        go(2, 1, 5);
        track(key);
      }
    }
    if (tracking && (house === 0 || house === 1)) {
      const next = omniFollow(tracking);
      if (next && (next[0] !== house || next[1] !== floor)) {
        const key = tracking;
        go(...next);
        track(key);
      }
    }
    clockAndCards(ts);

    const {
      world,
      camera,
      site,
      haze,
      grid,
      sun,
      shells,
      rotors,
      traffic,
      interior,
    } = model;
    const outside = house < 0,
      aspect = w / h,
      narrow = aspect < 0.81,
      a = current(),
      n = a?.levels.length;
    // Frame the loaded geometry, keeping the two control bars clear.
    const gap = a ? (a.h === 20 ? 18 : Math.min(19, 51 / n)) : 0;
    let tx = a?.x ?? 0,
      ty = outside ? 6 : floor >= 0 ? 1 : (a.h + gap) * n * 0.48,
      tz = a?.z ?? 6;
    let angle = outside ? 0 : floor < 0 ? 0.21 : 0.25;
    let tilt = outside ? (narrow ? 0.97 : 0.337) : floor < 0 ? 0.25 : 0.91;
    let dist = outside
      ? Math.max(321, 405 / (0.65 * aspect) + 32)
      : floor < 0
        ? Math.max(
            (n * (a.h + gap) + a.d * 0.28) / 0.361,
            (a.w * 1.38 + a.d * 0.5) / (0.64 * aspect) + a.d / 2,
          )
        : Math.max(
            a.d / 0.51,
            (a.w * 1.24 + a.d * 0.2) / (0.64 * aspect) + a.d * 0.2,
          );
    if (floor >= 0) {
      const inside = layer();
      inside.update(now, true, action()?.[1]);
      if (tracking && !inside.objects.has(tracking)) track(null);
      const waiting = inside.objects.size === 0;
      if (waiting !== $("deckFollow").disabled) {
        $("deckFollow").disabled = waiting;
        $("deckFollow").textContent = waiting ? "等待首箱" : "跟随作业 ↗";
      }

      const o = inside.objects.get(tracking);
      const p =
        dockFocus >= 0
          ? {
              x: omniDoor(dockFocus) * groundScale,
              y: 1.2,
              z: 32,
              dist: 11,
              angle: 2.58,
              tilt: 0.46,
            }
          : action()?.[1] === "rack"
            ? rackPose(rackFocus)
            : action()?.[2];
      if (o || p) {
        if (o) followStatus(o);
        const [x, y, z] = o ? o.p : [p.x, p.y, p.z];
        tx += x;
        ty = y + 0.67;
        tz += z;
        angle = (o || p).angle;
        tilt = (o || p).tilt;
        dist =
          (o || p).dist *
          Math.max(1, (action()?.[1] === "staging" ? 0.88 : 1.03) / aspect);
      }
    }
    angle += yaw;
    tilt = clamp(tilt + pitch, 0.04, 1.48);
    dist *= scale;
    const target = { tx, ty, tz, angle, tilt, dist };
    const k = reduced.matches ? 1 : 1 - Math.exp(-dt * (tracking ? 13 : 6.5));
    if (!pose) pose = { ...target };
    for (let key in target) pose[key] += (target[key] - pose[key]) * k;
    split += ((outside || floor >= 0 ? 0 : 1) - split) * k;
    const r = pose.dist * Math.cos(pose.tilt);
    camera.aspect = aspect;
    camera.fov = action()?.[1] === "rack" && !tracking ? 50 : 36;
    camera.near = Math.max(0.35, pose.dist * 0.012);
    camera.far = Math.max(2200, pose.dist + 1200);
    camera.setViewOffset(
      w,
      h,
      0,
      Math.round(
        h *
          (inOmni()
            ? station < 0
              ? 0.02
              : 0.016
            : outside
              ? -0.028
              : station >= 0 && w < 920
                ? 0.09
                : 0.035),
      ),
      w,
      h,
    );
    camera.position.set(
      pose.tx + r * Math.sin(pose.angle),
      pose.ty + pose.dist * Math.sin(pose.tilt),
      pose.tz + r * Math.cos(pose.angle),
    );
    camera.lookAt(pose.tx, pose.ty, pose.tz);
    camera.updateMatrixWorld();
    site.visible = outside;
    grid.visible = !outside && station < 0 && !tracking;
    world.fog = outside ? haze : null;
    haze.near = pose.dist + 49;
    haze.far = pose.dist + 316;
    sun.castShadow = outside || floor >= 0;
    renderer.shadowMap.autoUpdate = false;
    if (shadowDirty) {
      const focus = floor >= 0,
        span = focus ? Math.max(a.w, a.d) * 0.78 : 228;
      sun.target.position.set(focus ? a.x : 0, 0, focus ? a.z : 0);
      if (!sun.target.parent) world.add(sun.target);
      sun.position.set(
        focus ? a.x - 26 : -138,
        focus ? 91 : 198,
        focus ? a.z + 36 : 101,
      );
      Object.assign(sun.shadow.camera, {
        left: -span,
        right: span,
        top: span,
        bottom: -span,
      });
      sun.shadow.camera.updateProjectionMatrix();
    }
    if (shadowDirty && sun.castShadow) {
      renderer.shadowMap.needsUpdate = true;
      shadowDirty = false;
    }
    grid.position.x = tx;
    grid.position.z = tz;
    shells.forEach(({ root, roof, levels, target }, id) => {
      root.visible = outside || house === id;
      if (!root.visible) return;
      const def = verseSite[id];
      target.visible = outside && id === hover;
      const step = def.h + (outside ? 0 : split * gap);
      roof.visible = outside || floor < 0;
      roof.position.y = levels.length * step;
      levels.forEach((layer, i) => {
        const selected = !outside && floor === i;
        layer.deck.position.y = selected ? 0 : i * step;
        layer.deck.visible = outside || floor < 0 || selected;
        layer.wall.visible = !selected && (outside || id !== 1);
        if (!outside && layer.deck.visible) {
          const inside = interior(id, i);
          inside.plan.visible = layer.deck.visible;
          if (!selected) inside.update(now, false);
          else inside.updateWalls(camera);
        } else if (layer.inside) layer.inside.plan.visible = false;
      });
      if (outside) {
        const b = tags[id];
        point
          .set(
            def.x,
            def.h * levels.length + 3,
            def.z + (id === 1 ? -15 : id === 0 ? 16 : 0),
          )
          .project(camera);
        const x = ((point.x + 1) * w) / 2,
          y = ((1 - point.y) * h) / 2 - 24;
        b.hidden =
          x < 36 ||
          x > w - 32 ||
          y < (w < 670 ? 145 : 94) ||
          y > h - 88 ||
          point.z > 1 ||
          (id === 4 && !narrow && Math.abs(yaw) < 0.28 && tilt < 0.55);
        b.style.transform =
          "translate3d(" + Math.round(x) + "px," + Math.round(y) + "px,0)";
        b.dataset.bright = id === hover;
      }
    });
    if (outside) {
      rotors.forEach((o, i) => (o.rotation.z = now * 0.48 + 2 * i));
      traffic.forEach((o, i) =>
        o.position.set(
          (i % 2 ? 1 : -1) * (((now * 6 + i * 143) % 620) - 310),
          0,
          i % 2 ? 109 : 127,
        ),
      );
    }
    $("vSpots").hidden = !!tracking;
    if (!outside) placeSpots(camera, w, h);
    renderer.render(world, camera);
    return true;
  }
  function hit(e) {
    const rect = surface.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: 1 - ((e.clientY - rect.top) / rect.height) * 2,
      },
      model.camera,
    );

    if (floor >= 0) return layer().pick(ray) ?? -1;
    let found = -1,
      dist = Infinity;
    function test(x, y, z, w, h, d, i) {
      bounds.min.set(x - w / 2, y, z - d / 2);
      bounds.max.set(x + w / 2, y + h, z + d / 2);
      if (ray.ray.intersectBox(bounds, point)) {
        const t = point.distanceToSquared(ray.ray.origin);
        if (t < dist) {
          dist = t;
          found = i;
        }
      }
    }
    if (house < 0)
      verseSite.forEach((a, i) =>
        test(a.x, 0, a.z, a.w, a.h * a.levels.length + 1, a.d, i),
      );
    else {
      const a = current();
      model.shells[house].levels.forEach(({ deck }, i) =>
        test(a.x, deck.position.y, a.z, a.w, a.h, a.d, i),
      );
    }
    return found;
  }
  const fingers = new Map();
  let tap = null,
    span = 0;
  function separation() {
    const [a, b] = fingers.values();
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }
  function control(e) {
    if (!active) return;
    e.stopImmediatePropagation();
    const p = { x: e.clientX, y: e.clientY },
      id = e.pointerId,
      prev = fingers.get(id);
    if (e.type === "wheel") {
      e.preventDefault();
      resizeBy(Math.exp(Math.sign(e.deltaY) * 0.09));
      return;
    }
    if (e.type === "pointerdown") {
      surface.setPointerCapture(id);
      fingers.set(id, p);
      tap = fingers.size === 1 ? p : null;
      if (fingers.size === 2) span = separation();
    } else if (e.type === "pointermove") {
      if (!prev) {
        const picked = hit(e);
        hover = house < 0 ? picked : -1;
        surface.style.cursor = picked === -1 ? "" : "pointer";
        return;
      }
      fingers.set(id, p);
      if (fingers.size === 2) {
        const next = separation();
        resizeBy(span / next);
        span = next;
        return;
      }
      if (tap && Math.hypot(p.x - tap.x, p.y - tap.y) > 5) tap = null;
      if (!tap) {
        yaw -= (p.x - prev.x) * 0.005;
        pitch = clamp(pitch + (p.y - prev.y) * 0.004, -1.1, 1.3);
        hover = -1;
      }
    } else {
      fingers.delete(id);
      if (e.type === "pointerup" && tap && prev) {
        const i = hit(e);
        if (i !== -1) {
          if (floor >= 0) track(i);
          else house < 0 ? go(i) : go(house, i);
        }
      }
      tap = null;
    }
  }
  for (const type of [
    "wheel",
    "pointerdown",
    "pointermove",
    "pointerup",
    "pointercancel",
    "lostpointercapture",
  ])
    surface.addEventListener(type, control, { capture: true, passive: false });
  surface.addEventListener("pointerleave", () => (hover = -1));
  return {
    open,
    leave,
    paint,
    get active() {
      return active;
    },
    get internal() {
      return internal;
    },
  };
})();
