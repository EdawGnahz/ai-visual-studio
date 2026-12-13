// Site coordinates are visual estimates from the campus fly-through, in metres.
// Actions take the existing simulator to the matching equipment without resetting it.
const verseSite = [
  {
    code: "OMNI",
    name: "全渠道楼",
    x: -111,
    z: 19,
    w: 55,
    d: 80,
    h: 5.6,
    levels: [
      [
        "收货与发运",
        ["收货区", "omni"],
        ["收货分拣", "omni"],
        ["QA 质检", "omni"],
        ["自动贴标", "omni"],
        ["出货分拣", "omni"],
        ["装车月台", "omni"],
        ["集货作业", "omni"],
      ],
      ["机器人分拣", ["移动机器人", 15, 4]],
      ["穿梭库", ["四向车", 15, 3]],
      ["多层穿梭", ["多穿系统", 15, 2]],
      ["攀爬机器人", ["闪攀系统", 15, 1]],
    ],
  },
  {
    code: "AS/RS",
    name: "自动立库",
    x: -111,
    z: -63,
    w: 55,
    d: 62,
    h: 20,
    levels: [
      ["一层箱库", ["堆垛机", 12, 1], ["双向连廊", 14]],
      ["二层箱库", ["堆垛机", 12, 2], ["双向连廊", 14]],
    ],
  },
  {
    code: "APPAREL",
    name: "服装楼",
    x: -20,
    z: -9,
    w: 106,
    d: 132,
    h: 7,
    levels: [
      [
        "收货与出库",
        ["三门收货", 1],
        ["暂存区", 2],
        ["RC 穿门", 3, -1],
        ["VNA 高位", 4],
        ["RFID 通道", 8],
        ["出货分拣", 6],
      ],
      [
        "钢平台与分拣",
        ["流利架", 7, 1],
        ["自动贴标", 7, 2],
        ["零件分拆", 7, 3],
        ["下行线", 7, 4],
        ["二楼拣货", 11, 1],
        ["衣物分拣", 11, 3],
      ],
      ["服装拣选", ["三楼拣货", 11, 2], ["拣货工位", 11, 5]],
    ],
  },
  {
    code: "FOOTWEAR",
    name: "鞋类楼",
    x: 100,
    z: -9,
    w: 98,
    d: 132,
    h: 7,
    levels: [
      ["集货出库", ["集货滑道", "shoes"], ["装车口", "shoes", 1]],
      ["分流与合流", ["鞋盒合流", "shoes"], ["转运线", "shoes", 1]],
      ["鞋盒拣选", ["货架拣选", "shoes"], ["亮灯工作台", "shoes", 1]],
    ],
  },
  {
    code: "LAB",
    name: "机器人实验室",
    x: 22,
    z: -106,
    w: 43,
    d: 22,
    h: 6,
    levels: [["独立实验室", ["进入实验室", 16]]],
  },
];
// X and Z positions of the clickable work areas on each deck.
const verseAreas = [
  [
    [
      [-18, -28],
      [13, -15],
      [8, -31],
      [-2, 19],
      [-11, 8],
      [-22, 18],
      [19, 7],
    ],
    [[0, 3]],
    [[0, 3]],
    [[0, 3]],
    [[0, 3]],
  ],
  [
    [
      [0, -8],
      [8, 22],
    ],
    [
      [0, -8],
      [8, 22],
    ],
  ],
  [
    [
      [-23, 53],
      [-38, 26],
      [-6, 13],
      [-23, -29],
      [28, -35],
      [34, 14],
    ],
    [
      [-34, 39],
      [-12, 47],
      [20, 45],
      [42, 36],
      [-29, -28],
      [23, -20],
    ],
    [
      [-16, -17],
      [15, 54],
    ],
  ],
  [
    [
      [23, -19],
      [22, 53],
    ],
    [
      [0, -21],
      [34, 13],
    ],
    [
      [8, -21],
      [12, 34],
    ],
  ],
];
// Each demonstration box advances in working minutes, so shift changes and
// pauses keep the belt positions and the three floor counters in sync.
function verseFootwear(time) {
  const released = Math.floor(time / 1.5) + 1;
  return {
    released,
    merged: Math.max(0, released - 12),
    shipped: Math.max(0, released - 24),
  };
}
if (typeof module !== "undefined" && module.exports)
  module.exports = { verseSite, verseFootwear, verseAreas };
