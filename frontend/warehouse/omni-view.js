// Location lookup is independent of the visible floor and of the camera.
function omniFollow(key) {
  const input = plant.inbox.find((o) => o?.id === key);
  const output = plant.transfers.find((o) => o.id === key);
  if (!input && !output) return null;
  const m = input
    ? omniFlow.incoming(input, plant.time)
    : omniFlow.outgoing(output, plant.time);
  const age = plant.time - (input ? input.born : output.sent);
  if (m.deck === "G")
    return [0, 0, input ? (age < 4 ? 0 : age < 9 ? 1 : 2) : age < 42 ? 4 : 5];
  const n = Number(m.deck[1]);
  if (m.deck[0] === "P")
    return [
      0,
      n,
      input ? 5 : output.outSide < 0 ? 3 : age < 21 ? 0 : age < 26 ? 1 : 2,
    ];
  return [
    1,
    n,
    input ? (age < 26 ? 3 : input.upper && age < 40 ? 6 : 4) : age < 12 ? 5 : 3,
  ];
}
function omniStats(card, floor, kind, rackFocus) {
  if (kind === "rack") {
    const n = rackSpec.widths[rackFocus];
    card(
      "A",
      n ? "单跨分格 · mm" : "背靠背货架",
      n ? Math.round(3 / n) + " 格 × " + n * 1000 : "净距 1.8 m",
      null,
      [
        ["单跨长 × 高", "3000 × 2300 mm"],
        ["单排深度", "800 mm"],
        ["双排深度", "1800 mm"],
        ["通道净宽", "1800 mm"],
      ],
    );
    card("B", "三层网架", "层间净高", null, [
      ["顶层 · 鞋盒", "820 mm"],
      ["中层 · 鞋盒", "820 mm"],
      ["底层 · 物料筐", "420 mm"],
    ]);
    return;
  }
  const tally = plant.bridge;
  if (kind === "staging") {
    card("A", "西南 · 收货", "R01 – R04", null, [
      ["相邻作业区", "QA 质检"],
      ["门区方向", "南侧"],
      ["入库输送", "六线北送"],
    ]);
    card("B", "南侧 · 发货", "88 – 97 门", null, [
      ["西 → 东", "8310 → 8301"],
      ["码头后方", "发货暂存"],
      ["北区", "FC / NFC / RFID"],
    ]);
    return;
  }
  if (floor > 2) {
    const list = omniPalletState(floor),
      n = list.filter(Boolean).length;
    card("A", "本层托盘位", list.length + " 位", n / list.length, [
      ["存货示例", n + " 托"],
      ["空位", list.length - n],
    ]);
    card("B", "库内搬运", "7 条巷道", null, [
      ["货位层数", "3 层"],
      ["存储单位", "托盘"],
    ]);
    return;
  }
  if (
    kind === "split" ||
    kind === "bridge" ||
    kind === "spiral" ||
    kind === "eastLift"
  ) {
    card(
      "A",
      "入库分配 · 西廊 / 东廊",
      "3 ∶ 1",
      tally.west / Math.max(1, plant.countIn),
      [
        ["西廊", tally.west + " 箱"],
        ["东廊", tally.east + " 箱"],
        ["西廊再分流", "2 ∶ 1"],
        ["上行 / 直入", tally.spiral + " / " + tally.direct],
      ],
    );
    card(
      "B",
      "目标楼层 · 已分配",
      "1 ∶ 1",
      tally.spiral / Math.max(1, plant.countIn),
      [
        ["AS/RS 1F", tally.east + tally.direct + " 箱"],
        ["AS/RS 2F", tally.spiral + " 箱"],
        ["西廊出整箱", tally.whole + " 箱"],
        ["东廊出零拣", tally.each + " 箱"],
      ],
    );
    return;
  }
  if (floor > 0) {
    const fresh = plant.transfers.filter(
      (o) =>
        o.index >= 18 * (floor - 1) &&
        o.index < 18 * floor &&
        plant.time - o.sent >= 15 &&
        plant.time - o.sent < 30,
    );
    card("A", "零拣 · 完成包装", tally.picked[floor - 1] + " 箱", null, [
      ["补货入口", "东连廊"],
      ["作业中", fresh.filter((o) => o.outSide > 0).length + " 箱"],
    ]);
    card("B", "整箱 · 下送发运", tally.cases[floor - 1] + " 箱", null, [
      ["整箱入口", "西连廊"],
      ["接入层", "AS/RS " + floor + "F"],
    ]);
    return;
  }
  if (kind === "shipping" || kind === "loading") {
    for (let j = 0; j < 2; j++) {
      const docks = tally.docks.slice(j * 5, j * 5 + 5);
      card(
        j ? "B" : "A",
        j ? "东侧码头 · 累计" : "西侧码头 · 累计",
        docks.reduce((s, n) => s + n, 0) + " 箱",
        null,
        docks.map((n, k) => [
          88 + 5 * j + k + " 门  /  " + (8310 - 5 * j - k),
          n + " 箱",
        ]),
      );
    }
    return;
  }
  card("A", "收货 · 累计分配", plant.countIn + " 箱", null, [
    ["QA 旁收货门", "R01 – R04"],
    ["北送线", "6 条"],
    ["连廊入口", "OMNI 2F"],
  ]);
  card(
    "B",
    "六线 · 累计分配",
    "L01 – L06",
    null,
    tally.lines.map((v, k) => ["L0" + (k + 1), v + " 箱"]),
  );
}
