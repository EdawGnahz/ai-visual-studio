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
  const omni = createOmniView();
  const custom = () => station < 0 || house === 3 || inOmni();
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const current = () => verseSite[house],
    level = () => current()?.levels[floor];
  const action = () => level()?.[station + 1];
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
  function enter() {
    const [, target, detail] = action();
    if (target === "shoes") return;
    withView(() => {
      view(target, target === 3 ? detail : null);
      if (target === 11) {
        if (detail === 5) {
          fashionFloor = 1;
          campusMove(11, {
            x: 38,
            y: 10.5,
            z: 56,
            size: 5.25,
            width: 5.3,
            angle: 33,
            tilt: 38,
          });
        } else pickButtons[detail].click();
      } else if (target === 12) floorButtons[detail].click();
      else if (target === 7) select2(detail);
      else if (target === 15) areaKeys[detail].click();
      // The old lens may be looking at a distant building. Start the reveal
      // at the target so it never flies through other floors.
      const snap = {};
      for (const k of ["x", "y", "z", "angle", "size", "tilt", "width"])
        snap[k] = lens["$" + k];
      moveTo(snap, 1);
    });
  }
  function reset() {
    if (inOmni()) omni.clear();
    yaw = pitch = 0;
    scale = 1;
    if (!custom()) enter();
  }
  function leave() {
    if (!active) return;
    active = false;
    ui.hidden = true;
    document.body.classList.remove("verseMode", "verseLive", "verseCut");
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
    else go(-1);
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
    const old = house,
      wasCustom = custom();
    house = id;
    floor = f;
    station = s;
    hover = -1;
    nextCard = 0;
    shadowDirty = true;
    yaw = pitch = 0;
    scale = 1;
    if (old !== house && house !== -1) split = 0;
    const outside = id === -1,
      cut = !outside && custom(),
      a = current();
    const cls = document.body.classList;
    cls.toggle("verseCut", cut);
    cls.toggle("verseLive", !custom());
    ui.classList.toggle("vShoes", id === 3 && s >= 0);
    ui.classList.toggle("vOmni", inOmni());
    ui.classList.toggle("vInside", inOmni() && s >= 0);
    omni.setStation(s, inOmni() ? model.interior(0, 0) : null);
    surface.style.cursor = "";
    if (!custom()) enter();
    else if (mode !== 0) withView(() => view(0));
    if (!wasCustom || !custom() || (old !== id && old !== -1 && id !== -1)) {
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
    $("vData").hidden = s < 0 || inOmni();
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
        ? id === 3
          ? "鞋盒流转模拟"
          : $("legend").textContent
        : f >= 0
          ? "选择下方作业区查看近景"
          : "点击楼层查看作业平面";
    $("vHint").textContent = outside
      ? "拖动旋转　滚轮缩放　选择楼栋进入"
      : "拖动旋转　滚轮缩放　Esc 返回";
    if (inOmni()) {
      $("vSubtitle").textContent =
        s < 0
          ? "选择作业区，或点击移动中的纸箱"
          : [
              "四门卸货 · 双线合流",
              "读码 · 目的地分流",
              "三线下滑 · 质检交接",
              "六路供箱 · 在线贴标",
              "环线分拨 · 十路下滑",
              "伸缩输送 · 靠台装车",
              "备货 · 理货与装箱",
            ][s];
      $("vHint").textContent = "点选纸箱跟随　·　Esc 返回";
    }
    const panel = $("vStages");
    panel.replaceChildren();
    if (f >= 0) {
      btnAt(
        "vStages",
        inOmni() ? "全层" : f + 1 + "F　楼层",
        () => (inOmni() ? go(0, 0) : go(id)),
        inOmni() && s < 0,
      );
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
    if (inOmni() && omni.selected) {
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
    const target = custom() ? 0 : mode;
    leave();
    if (!target) view(0);
    else if (paused) render();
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
    if (custom()) scale = clamp(scale * f, 0.28, 1.9);
    else zoom(f);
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
    if (station < 0 || inOmni()) return;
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
    if (mode === 12) {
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
    if (mode === 14 || mode === 15) {
      card("A", "连廊 · 累计供箱", plant.countIn + " 箱", null, [
        ["回传", plant.countOut + " 箱"],
        ["途中", plant.road.length + " 箱"],
      ]);
      card("B", "机器人作业单元", plant.cells.length + " 组", null, [
        ["主楼供箱", plant.enabled ? "运行" : "暂停"],
        ["自动库调箱", desk.receipts["AS/RS"] + " 箱"],
      ]);
      return;
    }
    if (mode === 8 && displayRead) {
      const r = displayRead;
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
    if ([6, 8, 9].includes(mode)) {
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
    if (mode === 7) {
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
    if (mode === 11) {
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
    clockAndCards(ts);
    if (!custom()) return false;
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
        : Math.max(a.d / 0.39, (a.w * 1.48) / (0.64 * aspect) + a.d * 0.22);
    if (inOmni()) {
      const p = omni.pose(now, aspect);
      tx = a.x + p.x;
      ty = p.y;
      tz = a.z + p.z;
      angle = p.angle;
      tilt = p.tilt;
      dist = p.dist;
    } else if (station >= 0) {
      const right = action()[2];
      tx += floor === 2 ? (right ? 10 : 7) : right ? 32 : 4;
      tz +=
        floor === 2
          ? right
            ? 35
            : 17
          : floor === 1
            ? right
              ? 19
              : -11
            : right
              ? 57
              : 8;
      ty = 2;
      tilt = right ? 0.35 : 0.58;
      angle = right ? -0.5 : 0.44;
      dist = Math.max(right ? 21 : 38, (right ? 17 : 30) / aspect);
    }
    angle += yaw;
    tilt = clamp(tilt + pitch, 0.09, 1.48);
    dist *= scale;
    const target = { tx, ty, tz, angle, tilt, dist };
    const k = reduced.matches
      ? 1
      : 1 - Math.exp(-dt * (inOmni() && omni.selected ? 10 : 6.5));
    if (!pose) pose = { ...target };
    for (let key in target) pose[key] += (target[key] - pose[key]) * k;
    split += ((outside || floor >= 0 ? 0 : 1) - split) * k;
    const r = pose.dist * Math.cos(pose.tilt);
    camera.aspect = aspect;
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
    grid.visible = !outside && (!inOmni() || (station < 0 && !omni.selected));
    world.fog = outside ? haze : null;
    haze.near = pose.dist + 49;
    haze.far = pose.dist + 316;
    sun.castShadow = outside || floor >= 0;
    renderer.shadowMap.autoUpdate = false;
    if (shadowDirty) {
      const span = inOmni() ? 56 : 228;
      sun.target.position.set(inOmni() ? a.x : 0, 0, inOmni() ? a.z : 0);
      if (!sun.target.parent) world.add(sun.target);
      sun.position.set(
        inOmni() ? a.x - 26 : -138,
        inOmni() ? 81 : 198,
        inOmni() ? a.z + 36 : 101,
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
          if (id === 0 && i === 0) {
            inside.update(
              now,
              selected,
              camera,
              selected ? omni.following : null,
            );
            if (selected) omni.draw(now, shiftBase);
          } else if (inside.plan.visible) inside.update(now);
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
    $("vSpots").hidden = inOmni() && !!omni.selected;
    if (!outside) placeSpots(camera, w, h);
    renderer.render(world, camera);
    return true;
  }
  function hit(e) {
    if (floor >= 0 && !inOmni()) return -1;
    const rect = surface.getBoundingClientRect();
    ray.setFromCamera(
      {
        x: ((e.clientX - rect.left) / rect.width) * 2 - 1,
        y: 1 - ((e.clientY - rect.top) / rect.height) * 2,
      },
      model.camera,
    );
    if (inOmni()) return model.interior(0, 0).pick(ray) ?? -1;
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
    if (!active || !custom()) return;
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
          if (inOmni()) {
            scale = 1;
            yaw = pitch = 0;
            omni.track(i);
          } else house < 0 ? go(i) : go(house, i);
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
