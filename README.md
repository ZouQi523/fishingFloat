# 浮研 FLOAT LAB · 调漂观察室

> 浏览器里离线运行的 3D 台钓（台湾钓法）浮漂物理实验室：真实轮廓浮漂、完整线组、玻璃缸光学场景，以及基于摄影扫描鲫鱼的鱼口行为与漂相实验。

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Tests](https://img.shields.io/badge/tests-205%20passing-brightgreen)](#测试)
[![Offline](https://img.shields.io/badge/runtime-100%25%20offline-informational)](#快速开始)

![总览](docs/screenshots/overview.png)

## 这是什么

`FLOAT LAB` 是一个**教学与实验用的**浮漂物理沙盒，不是「按按钮播放预制漂相」的动画，也不是室外钓场模拟器。页面把一根 120 cm 主线、两根 12/15 cm 子线、浮漂、铅皮座、八字环和双钩饵放进玻璃缸，用固定步长的物理求解器推进，再让一只真实的鲫鱼扫描模型通过线组施力，观察浮漂露目、张力与姿态如何变化。

- 所有计算在浏览器本地完成，**无后端、无 CDN、无运行时下载**；打包后是单个 `index.html`，`file://` 双击即可打开。
- 鱼只对鱼钩节点输出牛顿力（或对张紧子线输出接触等效力），模型、行为与 UI **不能直接设置浮漂坐标**，也不会播放预设的顿口/送漂/黑漂动画。
- 物理是明确的工程近似（PBD + 只拉约束 + 经验阻尼），不是 CFD，也不是实钓标定。

## 功能

- **完整台钓线组**：固定竿尖 → 风线 → 漂座 → 主线 → 铅皮座/铅卷 → 独立八字环 → 长短双子线 → 钩与饵；移漂座、移定位豆只重新分配材料长度，不重新裁线。
- **六节点 PBD 求解**：漂脚、漂尖、铅座、八字环、双钩；子步不超过 `1/240 s`，每步 24 次约束迭代；线只拉不推，含床面非穿透、风线水面承托、锁铅/限定行程跑铅。
- **真实浮漂轮廓**：几何与物理共用同一条回转曲线，按浸水体积积分排水与浮力，浮漂可倾斜、侧躺，露目由实际平衡决定；支持调漂、重铅找底、剪铅、改饵重/钩重。
- **玻璃缸与光学**：同一场景的双相机「观漂小窗」（与主视图共享物理快照，取景跟随（平移/缩放）带 1.2 s 延滞，漂移动时先见位移再被镜头跟上）、水面折射/反射、深度散射与清澈度调节，桌面与手机视口适配。
- **四种观察视角**：全缸（加宽主视角）/ 水线特写 / 线组 / 垂钓者（岸边看漂，随浮漂位置保持构图）。
- **鲫鱼行为实验**：基于 ffish.asia 银鲫摄影扫描（约 18 cm、19,900 三角面）；巡游/发现/接近/观察/吸饵/吐饵/抬头/含饵游动/蹭线/逃离十态状态机；八种手动实验（轻啄、快吸、吸入吐出、含饵抬头、横向游走、含饵下潜、蹭线、试探）；固定种子可复现、暂停/单步/慢放、最近 10 s 露目与事件曲线。
- **整鱼接触近似**：以扫描高模与渲染网格构建保守碰撞包络，包含连续摆尾扫掠；鱼嘴取真实口缘顶点质心，与物理嘴位置对齐。
- **60 FPS 性能目标**：固定物理步长与精度不降级；Retina 按原生 DPR（上限 2）绘制，超预算时先降反射、再降水下透射，最后才小幅降画布，不靠整体模糊换帧率；启动按像素预算快速校准，5K 全屏也能约 1 秒进入可玩档；检测到软件 WebGL 时 HUD 明确标注“软件渲染”并提示开启硬件加速；单文件网页按阶段解压/执行并显示真实阶段，预稳定分片让出主线程，砂石高度场离线烘焙为同源缓存，重复阴影/反射错峰复用。
- **可验证**：纯 Node 单元测试 + Chrome CDP 桌面/手机视口回归，实验记录与验收报告随仓库提供。

<table>
<tr>
<td width="50%"><img src="docs/screenshots/scope.png" alt="观漂小窗与线组"></td>
<td width="50%"><img src="docs/screenshots/fish-experiment.png" alt="鱼行为实验面板"></td>
</tr>
</table>

## 快速开始

### 方式一：直接打开（无需构建、无需联网）

下载/克隆仓库后，用现代浏览器打开根目录的 `index.html`：

```sh
git clone https://github.com/ZouQi523/fishingFloat.git
cd fishingFloat
open index.html        # macOS；Windows 可直接双击，Linux 用 xdg-open index.html
```

要求浏览器支持 **WebGL2** 与 gzip `DecompressionStream`（Chrome/Edge 80+、Firefox 113+、Safari 16.4+）。性能验收在 **Chrome / ANGLE Metal** 上完成；其他浏览器未做同等验证，若遇到异常低帧率请优先使用 Chrome/Edge 并确认已开启硬件加速。

### 方式二：从源码重新构建单文件

```sh
python3 build.py
# 输出：index.html（约 5 MB；模块以确定性 gzip/base64 内嵌，含 three.js 与扫描模型）
```

只修改 `src/` 不会自动更新已构建的 `index.html`，需要重新执行 `python3 build.py`。

### 测试

```sh
node --test tests/*.test.cjs
```

纯 Node 单元测试不依赖 DOM、Three.js 或 Chrome，覆盖浮力、线组约束、锁铅/跑铅、风线水面承托、鱼行为状态机与固定种子确定性、整鱼接触等。

浏览器级检查（可选，需要本机 Chrome 以 `--remote-debugging-port=9334` 启动，Node 24）：

```sh
node browser-check.cjs --regression
MOBILE=1 node browser-check.cjs --regression
# 默认分别输出 artifacts/browser/regression-{desktop,mobile}.png 和同名 JSON
# 显式路径仍可使用，父目录会自动创建：
node browser-check.cjs --scope artifacts/browser/scope-desktop.png
```

## 项目结构

```text
├── index.html            # 构建产物：可离线双击的单文件观察室（已提交，含内嵌资源）
├── index-2d.html         # 早期 2D 原型页面，独立保留
├── build.py              # 单文件构建脚本（内嵌 three.js + 模块 + 扫描模型）
├── src/                  # 物理 / 线组 / 鱼行为 / 光学 / UI 源码
├── vendor/               # 本地 three.js 与 OrbitControls（不依赖 CDN）
├── tests/                # Node 单元测试 + Chrome CDP 浏览器检查
├── tools/                # Blender 建模与扫描导入脚本
├── assets/               # 银鲫扫描资产、纹理与模型 QA 记录
├── baselines/            # 阶段基线快照与 SHA256 清单
├── docs/screenshots/     # README 截图（保留）
├── docs/validation/legacy/  # 历史验收的精简证据链（非当前构建保证）
├── artifacts/            # 本地重跑产生的截图/报告/日志（忽略，不提交）
├── research/             # 立项调研资料（GitHub 同类项目实况核查）
├── PERFORMANCE.md        # 60 FPS 原则、离线加载与性能验证
├── PHYSICS.md            # 物理模型、参数与 API 说明
├── FISH_LAB_PLAN.md      # 鱼行为实验室实施与验收方案
├── FISH_LAB_GUIDE.md     # 操作指南与物理边界
└── FISH_LAB_ACCEPTANCE.md# 最终验收报告（模型、QA 与浏览器证据）
```

## 物理模型（摘要）

- 单位：m / m³ / s / kg / N；坐标 `y` 向上，默认水面 `y=0.83 m`、床面 `y=0.055 m`。
- 六节点 PBD，子步 `≤1/240 s`，每步 24 次约束迭代；线段只拉不推，床面接触带非弹性切向衰减。
- 浮漂按真实回转轮廓分片积分浸水体积，浮力与质量按轴向分布；可倾斜、侧躺，露目是求解结果而非目数反推。
- 风线以准静态弧线近似水面承托，水下松线用弧长搜索绘制；这些是受力近似，不是完整柔性线动力学。
- 鱼的唯一受力通道：钩节点外力 / 张紧子线接触等效力 → 子线 → 八字环 → 主线 → 浮漂；非法或非有限输入原子拒绝。
- 详细公式、默认参数、`TaiwanRig` API 与已知边界见 [PHYSICS.md](PHYSICS.md)。

## 文档

| 文档 | 内容 |
| --- | --- |
| [PERFORMANCE.md](PERFORMANCE.md) | 60 FPS 验收原则、分阶段离线加载、地形缓存与画质档位 |
| [PHYSICS.md](PHYSICS.md) | 物理权威、连续拓扑、默认参数、动力学、外力通道、API 与已知边界 |
| [FISH_LAB_PLAN.md](FISH_LAB_PLAN.md) | 鱼行为实验室的分阶段实施与验收方案 |
| [FISH_LAB_GUIDE.md](FISH_LAB_GUIDE.md) | 一次可复现的手动实验、参数对照、时间控制与读数 |
| [FISH_LAB_ACCEPTANCE.md](FISH_LAB_ACCEPTANCE.md) | 扫描模型、整鱼接触、Node/Chrome 验证证据与验收边界 |
| [assets/crucian-scan/README.md](assets/crucian-scan/README.md) | 银鲫扫描资产的来源、修改、QA 与复现步骤 |

## 测试与验证

- **纯 Node 单元测试**：`node --test tests/*.test.cjs`；合并上游最新修复后重跑 **205 项全部通过**（Apple Silicon macOS，Node 24）。[历史 188 项日志](<docs/validation/legacy/qa-performance-unit.log>)仅对应当时版本。
- **浏览器回归**：[浏览器检查脚本](<browser-check.cjs>)连接本机 Chrome 调试端口，覆盖桌面/手机视口、工作台拖动、观漂相机、水体清澈度与鱼实验；新截图和同名 JSON 默认写入 `artifacts/browser/`，按模式与视口区分。请使用独立 Chrome 调试 profile，不要让脚本导航日常浏览器标签页。
- **数值报告重跑**：`UPDATE_FISH_QA=1 node --test tests/fish-behavior.test.cjs` 写入 `artifacts/fish/qa-fish-experiments.json`，不覆盖归档证据。
- **模型与资产 QA**：[扫描资产说明](<assets/crucian-scan/README.md>)及其独立几何、纹理、GLB 校验记录保持不变。

根目录的历史迭代截图、重复日志和中间探针报告已清理；合并上游修复时新增的验收截图/记录归档到[历史验证归档](<docs/validation/legacy/README.md>)，不再占用根目录。归档包含当时的网页 SHA256，**只证明对应历史构建，不自动证明后来重新构建的页面**。阶段基线、版权说明、源资产及 README 截图全部保留。本地 `artifacts/` 与旧式根目录生成物由[忽略规则](<.gitignore>)排除，不应批量提交新的运行产物。

### 帧率偏低怎么办

右下角性能文字会显示 `FPS · 档位 · 画布像素`，先按它判断：

1. 出现 **`· 软件渲染`**：浏览器未开启硬件加速。请在浏览器设置中启用“使用图形加速/硬件加速”并重启；软件 WebGL 无法达到 60 FPS。
2. 显示 **`保底 · … · 设备性能不足`**：已到最低档仍不达标。关闭占用 GPU/CPU 的程序、缩小窗口（5K 全屏最重），优先使用 Chrome/Edge，并在 `chrome://gpu` 确认硬件加速已启用。
3. 显示 **`清晰/均衡`** 但持续低帧：确认打开的是重新构建的 `index.html` 并刷新；旧构建没有慢帧保护与启动校准。
4. 只有开启鱼实验才明显下降：鱼实验的整鱼蒙皮、接触查询和面板遥测属于 **CPU 成本**，降分辨率只能减轻 GPU 部分。弱 CPU 或系统高负载时保底档也可能不达标，HUD 会如实显示。
5. **切到别的窗口/被遮挡/系统息屏锁屏后掉到 30 或个位数**：这是浏览器/WKWebView 的 rAF 节流，不是程序变慢。页面可见时会自动申请屏幕唤醒锁；HUD 会显示“自适应暂停”，切回窗口即恢复，不会因此永久降低画质。

当前性能验收每个视口覆盖五种状态：默认、API 启鱼抬头、**真实勾选“开启鱼物理作用”**、**开启自主行为**、放大观漂，全部从全新页面开始并等待档位稳定。

## 许可

- **代码与文档**：[MIT](LICENSE)。
- **银鲫摄影扫描模型**：原作者 **ffish.asia / floraZia.com**，原作页面声明 CC0，历史下载元数据为 CC BY 4.0，本项目按 **CC BY 4.0** 保守署名并附修改说明，详见 [assets/crucian-scan/LICENSE.md](assets/crucian-scan/LICENSE.md)。
- **three.js / OrbitControls**：MIT。
- 完整第三方说明见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)。

## 边界与声明

本项目是**教学与实验用的物理近似**：不保证每种按钮都出现命名漂相，不替代实钓标定，也不构成钓具选型建议。扫描视觉网格不宣称水密；碰撞使用独立闭合保守包络。未覆盖的真实范围见 [FISH_LAB_ACCEPTANCE.md](FISH_LAB_ACCEPTANCE.md)。

---

## English summary

**FLOAT LAB** is an offline, single-file browser lab for the physics of a Taiwan-style fishing float rig: a six-node PBD solver (≤1/240 s substeps, tension-only constraints), a float shape integrated against real displaced volume, a glass-tank scene with in-scene optics, and a photo-scanned crucian carp whose ten-state behaviour applies real forces to the hooks to produce float responses. Everything runs locally with no network access. Code is MIT; the scanned fish model is used under CC BY 4.0 with attribution to ffish.asia / floraZia.com.
