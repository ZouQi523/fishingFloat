# 历史验证证据归档

这里保留 2026-11-25 阶段验收仍引用的最小完整证据链，不是当前源码每次修改后的自动验收结果。数值、截图和日志只适用于各报告记录的网页 SHA256、设备和运行条件。

- [功能验收摘要](<qa-fish-final-summary.json>)：188 项 Node 测试、桌面/移动模拟十组共 1203 项浏览器检查的历史入口。
- [性能验收摘要](<qa-performance-final-summary.json>)：历史双视口、高像素比报告、同探针基线与验证日志入口。
- [数值实验记录](<qa-fish-experiments.json>)：操作指南和物理文档引用的固定种子数值结果。
- [扫描阶段测试日志](<qa-scan-unit-final.log>)：更早的 135 项测试，不能与后来的完整测试数量混淆。
- [观漂放大历史画面](<preview-scope-expanded-desktop.png>)：放大功能的补充截图；其来源阶段不同，不作为最新构建的独立哈希证明。

两份机器摘要中的证据路径以**仓库根目录**为基准，已同步到本目录；新增 `archive` 元数据说明历史属性。原测量数值和网页哈希未改写；`matchesCurrentBuild: true` 仅是记录当时的判断，不是对现在工作区的实时检查。其余 28 个归档文件按原字节迁移。

## 目录清理记录

本轮先审阅根 README、构建脚本、浏览器检查和文档引用，再按引用闭包筛选证据。构建输入为源码与本地 vendor，不依赖根目录预览或 QA 日志。

| 操作 | 文件数 | 原始字节数 |
| --- | ---: | ---: |
| 删除已被替代的生成截图/报告/日志/差异 | 265 | 30,593,194 |
| 从根目录迁入本目录 | 30 | 3,303,280 |

删除项：88 个 PNG（24,774,014 字节）、83 个 JSON（4,987,094 字节）、93 个日志（795,245 字节）及 1 个生成差异文件（36,841 字节），合计约 **29.18 MiB**。迁移不计作空间节省；新增本说明和摘要归档元数据也不计入上表的原始字节。

所有删除和迁移都只针对原先受 Git 管理、位于仓库根目录的 `preview-*`、`preview.png`、`qa-*` 普通文件。操作前逐一确认解析后绝对路径位于预期仓库根目录、不是符号链接，校验 PNG 签名/JSON 可解析/文本编码；迁移后逐一核对原始 SHA256。未使用递归目录删除。正式 [baselines](<../../../baselines/pre-fish-manifest.json>)、源资产、版权声明、本地 vendor、README 截图、离线网页与原 2D 页面均保留。

## 迁移映射

以下原根目录文件统一迁入 `docs/validation/legacy/`，文件名不变：

- `preview-performance-{regression,drag,scope,water,fish}-{desktop,mobile}.{json,png}`：20 个文件。
- `preview-scope-expanded-desktop.png`
- `qa-fish-experiments.json`
- `qa-fish-final-summary.json`
- `qa-performance-after.json`
- `qa-performance-baseline-final.json`
- `qa-performance-final-summary.json`
- `qa-performance-retina.json`
- `qa-performance-unit.log`
- `qa-performance-verification.log`
- `qa-scan-unit-final.log`

## 重跑而不是覆盖归档

在仓库根目录执行：

```sh
node --test tests/*.test.cjs
UPDATE_FISH_QA=1 node --test tests/fish-behavior.test.cjs
# 数值报告输出 artifacts/fish/qa-fish-experiments.json

# 需要独立 Chrome 调试 profile，端口 9334；不是纯只读检查
node browser-check.cjs --regression
MOBILE=1 node browser-check.cjs --regression
# 输出 artifacts/browser/regression-{desktop,mobile}.png 及同名 JSON
```

[构建说明](<../../../README.md>)、[历史功能验收](<../../../FISH_LAB_ACCEPTANCE.md>)和[性能说明](<../../../PERFORMANCE.md>)提供完整条件。新生成产物写入被忽略的 `artifacts/`；明确需要发布的新证据应经过复核，再择要归档，不恢复根目录批量堆放。

## 上游 2026-11-29 更新证据

合并上游 `9b807e8`、`f059599`、`403a5a8`、`a3cd69c` 时，这四个提交在根目录新增了 24 个验收截图/JSON（约 2.7 MB）：观漂 1.2 s 延滞、垂钓者视角、0–100% 清澈度消光线组、非 1 倍像素比观漂修复。它们没有被任何 Markdown 正文链接，为保持根目录整洁统一归档到 `docs/validation/legacy/upstream-2026-11-29/`，文件名不变，字节未修改。数值与画面只对应各自提交时的构建；当前性能/功能结论以重新构建后的测试为准。
