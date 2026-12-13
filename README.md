# 映作 · AI 视觉工作室

用一份分镜制作交互 HTML、MP4、GIF、图片和培训 PPTX。FastAPI 提供工作台和 SQLite 项目版本库，浏览器负责 2D/3D 预览与渲染导出。

## 在 Windows 本机运行

安装 Python 3.11 或更高版本，在仓库根目录运行：

~~~powershell
python -m venv .venv
.\.venv\Scripts\python -m pip install -r requirements.txt
.\.venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
~~~

打开 http://127.0.0.1:8000 。macOS/Linux 将 Python 路径改为 .venv/bin/python。首次使用可从仓储培训样片开始，调整镜头，再点「保存为新版本」。每次保存都保留一份独立快照，关闭浏览器后也可重新载入。

## 功能和文件

- 2D 流程动画、Three.js 货架场景、图片导入和缩放、标题与讲解词。
- AI 规划通过提示词和分镜 JSON 与 Codex 配合。独立的自然语言 Three.js 示例在 examples/aisdk-threejs-starter，启动与 API Key 设置见该示例 README。
- GIF 和视频在浏览器中编码。MP4 需要支持 MP4 MediaRecorder 的浏览器，导出期间保持标签页在前台。培训 PPTX 每个镜头一张静态幻灯片并附讲解备注。
- frontend/studio.html 是界面源文件，frontend/vendor 包含打包所用的 Three.js 0.160.0、gifenc 1.0.3、PptxGenJS 3.12.0 及其许可证。编辑后运行 python tools/build.py 重建 app/static/index.html。
- 工作室中还收录了 ComfyUI、rembg、Blender、Remotion 等仓库入口，可独立运行。
- Three.js 入门示例来自 [Dilum Sanjaya](https://github.com/dilums/aisdk-threejs-starter)，随附版本对应[个人 fork 中的提交](https://github.com/EdawGnahz/aisdk-threejs-starter/commit/8b182dc5314fc622e61f262fc6bc0301bc31e2c3)。

## API 与数据

在 /docs 查看接口。POST /api/projects 保存版本，GET /api/projects 列出版本，GET /api/projects/{id} 读取分镜及嵌入图片。默认数据库在 data/studio.sqlite3，可用 STUDIO_DB 指定位置。本机单用户使用，服务未配置登录权限。私有素材、数据库和 API Key 应保存在本地。

## 仓库运行模拟

从工作室顶部进入「仓库运行」，或打开 http://127.0.0.1:8000/warehouse 。模型包含三门并行收货、18 个码托位、暂存区、G1 隔墙门、RC 转运和三条 VNA 巷道。选择「查看货位与流水」可逐层检查 720 个货位（6 排 × 12 列 × 5 层）和最近 12 条记录。

模拟在浏览器内运行，刷新会重新开始。初始库存为 432 托，开班前会预跑一段时间补充在途任务。每托 12 箱。默认由 VNA 按先进先出规则取托，送到二楼流利架。关闭该选项可观察满仓后的等待。模拟时长与吞吐量尚未使用现场记录校准。

前端源文件在 frontend/warehouse。FastAPI 在首次访问时将页面、脚本和本地 Three.js 组装为独立 HTML，修改后重启服务。运行 node --test tests/inventory.test.cjs 可验证库存守恒和满仓保护。

### 互动看板
点击地图标记、D01–D03 或物流行可切换镜头。点击 RC-02 跟拍转运，拖动可旋转，滚轮和加减按钮可缩放，↺ 恢复当前视角。自动巡览循环播放十一段镜头，手动选择镜头可退出。模拟暂停时仍可检查视角。系统开启减少动态效果时缩短过渡。

Three.js 负责场景，镜头插值使用 [Ola 1.2.2](https://github.com/EdawGnahz/ola)，脚本与 MIT 许可保存在 frontend/vendor/ola。巡览使用本地脚本，不依赖 HyperFrames 运行时。

### 托盘追踪和分镜导出

1. 在全仓或收货近景点击托盘，或从顶部「托盘追踪」搜索 PLT 编号、D01–D03 和当前环节。未上架的托盘会随镜头移动，已上架的托盘打开单托回放。双指可缩放，拖动可以旋转。
2. 点击本班扫码或上架数字，选择小时柱形可查看这一小时的托盘。也可在「查看货位与流水」中选择有业务记录的货位，点击跟踪或回放。期初库存没有伪造的收货记录。全仓列表保留在途与在库任务，小时明细覆盖本班，包括本班已模拟出库的托盘。
3. 回放期间暂停调度。选择七个章节或拖动时间轴，按该托盘的事件时间重建 18 秒单托分镜。镜头会剖开遮挡货架，其他任务暂时隐藏。章节压缩比例不同，时长不能用来估算作业效率。返回全仓后恢复之前的运行状态。
4. 回放底部可导出离线 HTML、480×270 GIF 或 1280×720 无声 MP4。视频使用 24 fps 共 432 帧，需要本机文件、localhost 或 HTTPS 环境中支持 WebCodecs H.264 的浏览器。导出时请保持标签页在前台，软件渲染可能耗时数分钟。

交互动效来自 [Anime.js 4.5.0](https://github.com/EdawGnahz/anime)。导出时使用 [HyperFrames](https://github.com/EdawGnahz/hyperframes) 的帧适配器，按秒定位同一条时间轴。导出的 HTML 暴露 window.__timelines.inbound 和 window.inboundFrames，可在本机调用 window.inboundFrames.seekFrame(336) 定位第 14 秒并隐藏控件，刷新后恢复正常播放。GIF 使用 gifenc。无需安装 HyperFrames CLI。第三方许可随 frontend/vendor 分发。

### 环形出货分拣机

打开 /warehouse#shipping 或在全仓点击「出货分拣」。48 个载盘沿闭环运行，入环扫码后按目标滑道分流。点击滑道或看板行可切换近景。蓝色 L01–L03 为 Live Loading，使用伸缩输送段直接装车。橙色 P01–P03 为 Palletize，每条滑道配两个码托位。演示默认每车 60 箱、每托 12 箱，满车自动换车，满托后由 AMR 送往东区，滑道补入空托。换车和补空托耗时忽略。

可单独暂停滑道，已进入滑道的箱子会继续完成作业，后续目标箱留在载盘上回流，满环停止补箱。分拣环线由二楼整箱供货，与入库共用库存、班次时钟。开班预跑会保留部分装载进度，本班计数只统计本班完成的箱子。运行 node --test tests/sorter.test.cjs 检查闭环、回流、恢复和跨班箱数守恒。


### VNA 出库与二楼钢平台

进入 /warehouse#outbound，选择流利架、自动贴标、零件分拆或下行线近景。VNA 取货后，托盘进入对应巷道的流利架，工人将箱子搬上输送线。样板按每托 12 箱中的 9 箱走整箱、3 箱走零件分拆建模。分拆支线连接东区复核和打包工位。整箱经自动贴标机，沿斜坡下到 1F，再经过 RFID 通道并进入分拣机。

点击 RFID 查看最近 12 条模拟读数，包括 EPC、来源货位、托盘、箱号、目标滑道和状态。点击记录查看该滑道。上游和环线之间按空载盘放行，满环时暂停上游推进，恢复后不重复读码。全仓可关闭自动供托，在途货物仍会完成输送。二楼面板为含预跑的累计值，分拣面板按班次统计。设备动作和 EPC 为本地模拟，未接入现场 PLC、读写器或 WMS。平台尺寸、分流比例、人员和设备数为展示假设。

### 东区发运

打开 /warehouse#east 查看两条发运路径。

- 二楼每个分拆箱按 6 件模拟，拆为两个 3 件订单。包裹经复核、封箱和下行线送到小件装车口。
- 一楼 P01–P03 每满 12 箱生成一张 OUT 单，由 AMR 转运到对应的 T01–T03 月台。各月台独立排队，保留跨班在途任务。车辆按固定节拍运行，未模拟避障和电量消耗。

发运记录保留最近 300 单，涵盖直装、小件和整托。可按单号、箱号或来源托盘查找，也可用整箱 EPC 反查直装或整托记录。点击记录切换到对应作业区。东区数据包含开班预跑，刷新页面重置。

运行 node --test tests/*.cjs 检查库存、分流、读码、回流、跨班和回放。

进入 /warehouse#rfid 可查看最新 EPC 标签、模拟通道 RF-01 的读取时间以及系统关联的箱号、托盘、货位、滑道和状态。「锁定此箱」保留当前记录并持续更新物流状态，不会暂停分拣。「恢复实时」切回最新读数。切换镜头会解除锁定。
