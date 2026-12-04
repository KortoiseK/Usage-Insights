# Usage Insights · DSH 用量洞察

DeepSeek Harness 插件：在左侧栏开一个整页，盯住 **OpenCode Go / Go Plus / Go Teams** 三档订阅的额度、每个模型的可用余量与本地花费。

> [!IMPORTANT]
> 非官方项目。与 OpenCode（ANOMALY INNOVATIONS, INC.）无隶属或背书关系，"OpenCode" 为其各自所有者的商标。本项目只读**你自己账号**的数据，不提供任何共享或代理服务。

<p>
  <img alt="license" src="https://img.shields.io/badge/license-MIT-3da639">
  <img alt="platform" src="https://img.shields.io/badge/DSH-0.2.x-4d6bfe">
  <img alt="surface" src="https://img.shields.io/badge/surface-sidebar%20page-6b7280">
  <img alt="telemetry" src="https://img.shields.io/badge/telemetry-none-22c55e">
</p>

<!-- 截图：把图片放到 docs/screenshot.png 后，取消下面这行注释 -->
<!-- ![用量洞察](docs/screenshot.png) -->

## 它解决什么问题

OpenCode 的额度是"按美元分配、三个窗口共享一个池"的模型：5 小时用掉月额度的 20%、本周用掉 50%、本月用掉 100% 就限流。官方控制台能看到总百分比，但看不到这些：

- 现在还剩多少钱，换算成人民币是多少；
- 套餐里**每一个模型**各自还能用多少（不同模型月额度差 6 倍以上）；
- 按当前速度，多久会撞上限；
- 换成 Go Plus 到底多给多少；
- 本地 DSH 的消耗与官方账单对不对得上。

这个插件把这些放在一个页面里。

## 功能

| | |
|---|---|
| **三档套餐切换** | Go $10 / Go Plus $40 / Go Teams $20·人，切换即换算，不需重新请求接口 |
| **三个额度窗口** | 5 小时 / 本周 / 本月：已用比例、剩余人民币、重置倒计时、限流标记 |
| **逐模型余量** | 套餐内全部模型（约 37 个：对话 / 判定 / 嵌入）的月额度、可用余量、可跑 token 估算、官方单价 |
| **燃尽预测** | 用历史快照算 `%/小时` 与预计触顶时间 |
| **三档对比** | 额度池、窗口份额、同模型额度并排，当前档高亮 |
| **本地花费** | 按模型汇总经过 DSH 的 token 与估算花费，环形图看占比 |
| **对账** | 官方本月已用 vs 本地 opencode-go 估算 |
| **留存标记** | 每个模型标注 `零留存 / 非零留存 / 会训练` |
| **搜索排序** | 按余量 / 月额度 / 输出单价 / 名称 |
| **阈值提示** | 任一窗口 ≥80% 黄条、≥100% 红条 |
| **CSV 导出** | 当前档位的模型余量表一键导出 |
| **按档历史** | 快照带套餐标记，不同档位互不混算 |

## 三档套餐（官方口径）

| | Go | Go Plus | Go Teams |
|---|---|---|---|
| 价格 | $10/月 | $40/月 | $20/人/月，2 人起 |
| 额度池 | $10 | $40 | 每人各自 $20 |
| 同模型月额度 | 基准 | 约 2 倍 | 基准 + $5 |
| 窗口规则 | 5h = 20%，周 = 50%，月 = 100% | 同 | 同 |
| 令牌单价 | 三档一致 | 同 | 同 |
| 判定 / 嵌入模型 | 按 list price，额度 = 套餐价 | 同 | 同 |

百分比由官方接口给出、与套餐无关；套餐只影响"百分比 → 金额"的换算，所以切换档位是本地计算。

## 安装

插件是普通的 DSH bundle，可以本地目录安装，也可以从 npm 装。

**方式一：插件市场（推荐）**

DSH → **插件** → **插件市场** → 搜 `dsh-usage-insight` → 安装。

**方式二：命令行（npm）**

```powershell
dsh plugin add dsh-usage-insight
```

**方式三：插件页选目录**

1. 把本仓库放到固定位置，例如 `%USERPROFILE%\.dsh\plugins\dsh-usage-insight`
2. DSH → **插件** → **添加插件** → 选择该目录
3. 重启 DSH，左侧栏出现「用量洞察」

**方式四：源码克隆**

```powershell
git clone https://github.com/KortoiseK/Usage-Insights.git "$env:USERPROFILE\.dsh\plugins\dsh-usage-insight"
dsh plugin add "$env:USERPROFILE\.dsh\plugins\dsh-usage-insight"
```

插件需要一份 OpenCode 的 API Key，取自环境变量 `OPENCODE_GO_API_KEY` 或 `%USERPROFILE%\.dsh\.credentials.yaml` 里的同名项：

```yaml
OPENCODE_GO_API_KEY: oc_sk_xxxxxxxx
```

## 配置

在 profile 的 `cordis.patch.yml` 里给这一行写 config：

```yaml
- id: opencode-usage
  name: 'dsh-usage-insight'
  config:
    plan: go                 # 默认档位：go | go-plus | go-teams
    fallbackRate: 6.66       # 实时汇率取不到时使用
    liveRate: true           # 是否拉实时汇率
    refreshMinutes: 10       # 自动刷新间隔（分钟）
```

页面顶部切换档位会写入 `%USERPROFILE%\.dsh\storages\opencode-usage\prefs.json`，重启后保留；`config.plan` 优先于它。

## 数据与隐私

| 项目 | 说明 |
|---|---|
| 密钥 | 只从环境变量或 `~/.dsh/.credentials.yaml` 读取；不写日志、不进快照、不下发浏览器 |
| 出网 | `opencode.ai/inference/go/v1/usage`、`.../v1/models`、汇率源（er-api / frankfurter） |
| 本地文件 | `~/.dsh/storages/opencode-usage/`：`models-v2.json`、`fx.json`、`prefs.json`、`snapshots.jsonl` |
| 遥测 | 无 |
| 缓存 | 模型目录 1 小时、汇率 12 小时；额度默认 10 分钟一次，手动刷新 30 秒节流 |

## 计算口径

```
窗口金额   = 套餐月费 × 窗口占比（5h 20% / 周 50% / 月 100%）
模型余量   = 该档下该模型月额度 × 窗口占比 × (1 − 该窗口已用比例)，三窗口取最小
≈ tokens   = 余量 ÷ 混合单价（input × 0.75 + output × 0.25）
本地花费   = 未缓存输入 × 输入价 + 缓存读 × 缓存读价 + 输出 × 输出价
```

`beam-contributor`、`iceman-contributor-free` 这类免费模型单价为 0 且无月额度，显示「免费 / 不限」，不参与额度池计算。

## 已知限制

- 本地用量只覆盖**经过 DSH** 的请求；在 OpenCode CLI 里消耗的额度不会出现在「本地」，但三个窗口的百分比是账号级的，始终准确。
- 同一会话中途换过模型时，本地统计把该会话记在最后一次使用的模型上。
- 燃尽预测需要同一档位至少两条相隔 10 分钟以上的快照。
- 套餐档位无法从接口推断，需要你选一次；选错只影响金额换算。
- Go Teams 每人独立额度，插件只显示你这把 key 本人的数字。

## 开发

```powershell
node --check index.js
node --check client.js
```

- **Host 半**（`index.js`）只用 `node:` 内置模块与全局 `fetch` —— profile 里的链接目录无法解析裸包名。它注册两条路由：
  | 方法 | 路径 | 用途 |
  |---|---|---|
  | GET / HEAD | `/plugins/opencode-usage/summary` | 快照：套餐表、窗口百分比、模型目录、本地用量、趋势、预测 |
  | POST | `/plugins/opencode-usage/plan` | `{"plan":"go-plus"}` 切换并持久化档位 |
- **Client 半**（`client.js`）是 `window.__ModuleLoader__` 的经典脚本，只从模块表取 `react`；注册 `sidebar.panellist`（侧栏图标）与 `main`（整页），只使用 `--dsw-alias-*` 主题变量。

## 免责声明

本项目按 MIT 许可「按现状」提供，不附带任何担保。额度金额与单价由 OpenCode 官方接口决定，官方调整规则后本插件的换算可能滞后，请以官方控制台为准。使用时请遵守 [OpenCode 服务条款](https://opencode.ai/legal/terms-of-service)：仅用于自己的账号、不共享密钥、不做代理或托管服务、不批量注册账号。详见 [NOTICE.md](NOTICE.md)。

## License

[MIT](LICENSE) © 2026 KortoiseK
