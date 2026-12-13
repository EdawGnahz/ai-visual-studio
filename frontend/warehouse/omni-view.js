// Camera poses are relative to the OMNI deck, never to a legacy equipment view.
function createOmniView() {
  const shots = [
    [-22, 2.7, -45, 0.46, 0.49, 57, 64, "RECEIVING"],
    [15, 3, -39, 0.42, 0.69, 52, 52, "RECEIVING SORTER"],
    [16, 2.4, -40, 0.49, 0.39, 33, 37, "QUALITY ASSURANCE"],
    [-2, 3, 14, -0.53, 0.4, 36, 37, "AUTO LABELING"],
    [-17, 3.9, 19, 0.43, 0.55, 59, 46, "SHIPPING SORTER"],
    [-33, 2.1, 21, 0.79, 0.44, 43, 39, "SHIPPING DOCKS"],
    [32, 1.55, 19, 0.38, 0.61, 40, 28, "PACKING"],
  ];
  const panel = $("omniPanel");
  let selected = null,
    following = null,
    lastUpdate = -1,
    station = -1,
    scene = null,
    door = -1;
  const candidate = (exclude) => {
    if (!scene) return null;
    const out = station >= 3;
    const visible = scene.items.filter(
      (o) =>
        o.out === out &&
        o.id !== exclude &&
        (station !== 0 || door < 0 || o.origin === door),
    );
    const pick = visible.filter((o) =>
      station === 0
        ? o.seg === "伸缩卸货" && (door < 0 || o.origin === door)
        : station === 1
          ? o.seg === "收货分拣"
          : station === 2
            ? o.seg === "QA 质检"
            : station === 3
              ? o.seg === "自动贴标"
              : station === 4
                ? o.seg === "出货分拣"
                : station === 5
                  ? o.seg === "滑道分流"
                  : o.seg === "跨区供箱",
    );
    return (pick.length ? pick : visible).sort(
      (a, b) => a.progress - b.progress,
    )[0];
  };
  function track(box) {
    if (!box) return;
    selected = box;
    following = null;
    lastUpdate = -1;
  }
  function clear() {
    selected = following = null;
    $("omniFollow").textContent = "跟随纸箱　↗";
    $("omniNext").hidden = true;
    panel.classList.remove("following");
    lastUpdate = -1;
  }
  function setStation(i, inside) {
    scene = inside;
    station = i;
    door = -1;
    clear();
    panel.hidden = !inside;
    $("omniSide").hidden = i < 0;
    if (!inside) return;
    $("omniTitle").textContent = i < 0 ? "1F   /   OMNI" : shots[i][7];
    $("omniBanks").hidden = i !== 0;
    $("omniBanks")
      .querySelectorAll("button")
      .forEach((b) => b.setAttribute("aria-pressed", "false"));
  }
  $("omniFollow").onclick = () => {
    if (selected) clear();
    else
      track(
        scene?.items.find((o) => o.id === $("omniBox").textContent) ??
          candidate(),
      );
  };
  $("omniNext").onclick = () => track(candidate(selected?.id));
  for (let i = 0; i < 4; i++) {
    const b = document.createElement("button");
    b.textContent = "R0" + (i + 1);
    b.onclick = () => {
      clear();
      door = door === i ? -1 : i;
      Array.from($("omniBanks").children).forEach((item, k) =>
        item.setAttribute("aria-pressed", door === k),
      );
    };
    $("omniBanks").append(b);
  }
  function pose(time, aspect) {
    let [x, y, z, angle, tilt, range, width] = shots[station] || [
      0, 2, 1, 0.02, 0.61, 197, 127,
    ];
    if (door >= 0) {
      x = -33;
      y = 1.74;
      z = -55 + 6 * door;
      range = 22;
      width = 20;
      angle = 0.74;
      tilt = 0.34;
    }
    if (selected) {
      const done = time >= selected.end;
      following = scene.flow.locate(selected, Math.min(selected.end, time));
      if (done)
        following.seg = selected.out
          ? "装车完成"
          : selected.dest
            ? "复核完成"
            : "已交接";
      if (following.seg === "通道读码" && following.p[0] < -7)
        following.seg = "接近读码门";
      if (following.seg === "通道读码" && following.p[0] > -5)
        following.seg = "已读码";
      if (following.seg === "自动贴标" && following.p[0] < -4.9)
        following.seg = "已贴标";
      [x, y, z] = following.p;
      y += 0.54;
      range = 12.5;
      width = 10.8;
      tilt = 0.53;
      angle = 0.54;
      if (following.p[0] > -12 && following.p[0] < -1 && z < -33) {
        angle = 0.06;
        tilt = 0.53;
      }
      if (x < -40) angle = 0.85;
      if (z < -57) angle = 0.15;
      if (!selected.out && selected.dest && time > selected.end - 6) {
        angle = 0.83;
        tilt = 0.78;
        range = 9.8;
        width = 10;
      }
    }
    const size = Math.max(range, width / (0.65 * aspect));
    return {
      x: x * 0.608,
      y: y * 0.608 + 0.67,
      z: z * 0.608,
      angle,
      tilt,
      dist: size * 0.608,
    };
  }
  function draw(t, base) {
    if (!scene || (lastUpdate >= 0 && t - lastUpdate < 0.25 && t >= lastUpdate))
      return;
    lastUpdate = t;
    const out = station >= 3;
    const rows = scene.items.filter((x) => x.out === out),
      stats = scene.flow.counts(base, t, out);
    const box = following || candidate();
    const text = (id, v) => {
      const el = $(id);
      if (el.textContent !== String(v)) el.textContent = v;
    };
    const inbound = !out;
    text("omniMetric", out ? "本班供箱" : "本班收货");
    text("omniStart", stats.started.toLocaleString());
    text("omniEnd", stats.finished.toLocaleString());
    text("omniEndLabel", inbound ? "完成分流" : "完成装车");
    text("omniWip", rows.length);
    text("omniCarry", stats.carry);
    const totals = stats.carry + stats.started;
    const ratio = Math.round((100 * stats.finished) / Math.max(1, totals));
    text("omniRatio", ratio + "%");
    $("omniRatio").title = "完成箱数占本班供箱与班初在途总和的比例";
    $("omniRatio").style.setProperty("--omniDone", ratio + "%");
    text("omniChute", inbound ? "QA 质检" : "装车月台");
    text(
      "omniChuteTotal",
      inbound
        ? stats.targets.slice(1).reduce((a, b) => a + b, 0) + " 箱"
        : "10 个",
    );
    text("omniStore", inbound ? "AS/RS 交接" : "自动贴标线");
    text("omniStoreTotal", inbound ? stats.targets[0] + " 箱" : "6 条");
    const histogram = $("omniBars");
    if (!histogram.childElementCount) {
      for (let i = 0; i < 9; i++)
        histogram.append(document.createElement("span"));
    }
    const high = Math.max(...stats.hours, 1);
    stats.hours.forEach((v, k) => {
      const el = histogram.children[k];
      el.style.setProperty("--level", Math.max(3, (v * 100) / high) + "%");
      el.title = String(k + 8).padStart(2, "0") + ":00　" + v + " 箱";
    });
    if (!box) return;
    text("omniBox", box.id);
    text(
      "omniJourney",
      box.out
        ? "供箱　→　贴标　→　分拣　→　装车"
        : "卸货　→　读码　→　分拣　→　" + (box.dest ? "质检" : "交接"),
    );
    text("omniRoute", box.source + "　→　" + box.target);
    text("omniStep", box.seg);
    text("omniPercent", Math.floor(box.progress * 100) + "%");
    $("omniProgress").style.width = box.progress * 100 + "%";
    text("omniFollow", selected ? "退出跟随" : "跟随纸箱　↗");
    $("omniNext").hidden = !selected;
    panel.classList.toggle("following", !!selected);
  }
  return {
    setStation,
    pose,
    draw,
    track,
    clear,
    get following() {
      return following;
    },
    get selected() {
      return selected;
    },
  };
}
