# PI 会话轨迹可视化（Pi Session Trace Viewer）

一个纯前端、可离线运行的 Agent 对话轨迹可视化工具：导入 Pi session 的 `.jsonl` 文件，以「概览波形条 + 时间轴事件列表」为主视图，展示一次完整对话的总运行时长、轮次，以及每次调用的开始时间、持续时长、内容摘要、状态与工具信息。

本项目为《AI Agent 全栈工程师训练营 · 作业五》交付物。

## 功能一览

| 模块 | 能力 |
|---|---|
| 数据导入 | 拖拽 `.jsonl`、选择文件、浏览目录（File System Access API）、一键加载内置示例 |
| 时序轨迹（主视图） | 概览波形条（按时间定位、颜色编码、宽度反映耗时、点击跳转）、事件列表（`R轮·S步`、开始时间、内容摘要、耗时）、三种分组维度（时长 / 轮次 / 调用） |
| 会话树（辅视图） | 根节点、分支、父子关系、当前 leaf 高亮 |
| 明细面板 | 消息内容块（文本 / 思考 / 工具调用入参与结果 / 图片占位）、模型、停止原因、用量与成本、错误标记、工具耗时 |
| 筛选 | 按条目类型 / 消息角色 / 预设快速过滤，列表与概览条口径一致 |
| 搜索与键盘 | 关键词搜索跳转；`↑` / `↓` 切换条目，`g` 回到最新 leaf |
| 导出 | 导出 JSONL、导出自包含 HTML（含转义，避免 XSS） |
| 主题 | 浅色 / 深色 |

## 技术栈

- React 18 + TypeScript 5 + Vite 5
- Zustand 4（会话 / 筛选 / UI 三个 store）
- 自研时间轴：绝对定位 + SVG/HTML，无第三方图表库
- Vitest 2 + @testing-library/react（单元 + 组件测试）

## 环境要求

- Node.js >= 18（推荐 20 LTS）
- npm >= 9
- 现代浏览器：Chrome / Edge 推荐（目录浏览依赖 File System Access API，其他浏览器自动回退为文件选择器）

## 快速开始

```bash
cd deliverables/frontend
npm install
npm run dev          # 启动开发服务器，默认 http://localhost:5173/
```

打开页面后，在左侧「数据导入」面板点击 **加载示例**，即可用内置脱敏示例会话（`samples/demo-session.jsonl`）体验全部功能。

其他脚本：

```bash
npm run build        # 类型检查 + 生产构建，产物在 dist/
npm run preview      # 预览生产构建
npm run test         # 运行全部测试
npm run test:coverage# 生成覆盖率报告（coverage/）
npm run lint         # ESLint 检查
```

> 注意：`npm run dev` / `npm run preview` 需要本地 HTTP 环境；直接双击 `dist/index.html` 打开时，目录浏览能力不可用，请使用文件选择或加载示例。

## 运行截图与录屏

录屏（约 15 秒，演示：加载示例 → 概览条跳转 → 三态切换 → 工具明细 → 会话树 → 深色主题）：
[demo-recording.webm](docs/demo-recording.webm)（Chrome / Edge 可直接播放）

| 截图 | 说明 |
|---|---|
| ![时长视图](docs/screenshots/01-timeline-duration.png) | 默认视图：概览波形条、图例、事件列表（`R轮·S步` / 开始时间 / 摘要 / 耗时） |
| ![轮次分组](docs/screenshots/02-timeline-round.png) | 轮次模式：每个 Round 头显示起止时间、耗时、步数 |
| ![调用分组](docs/screenshots/03-timeline-invocation.png) | 调用模式：按 assistant 调用聚合，含起始时刻 |
| ![工具明细](docs/screenshots/04-tool-detail.png) | 选中工具调用：入参、结果、工具耗时、用量与成本 |
| ![会话树](docs/screenshots/05-tree-view.png) | 会话树视图：父子关系、分支与选中态 |
| ![深色主题](docs/screenshots/06-dark-timeline.png) | 深色主题下的轨迹视图 |

## 使用说明

1. **导入数据**：拖拽 `.jsonl` 到虚线区域，或点击「选择文件」「浏览目录」，或点击「加载示例」。
2. **查看轨迹**：
   - 顶部「时长 / 轮次 / 调用」切换分组维度；
   - 概览条上的每一段对应一个条目，颜色代表类型（紫=思考/助手文本，橙=工具，蓝=用户，灰=元事件，红=错误/中止），宽度反映该条目耗时；点击可滚动定位到对应事件；
   - 事件行依次显示：类型色块、`R轮次 · S步骤`、开始时间、内容摘要、耗时（多块消息在首块显示消息耗时）；
   - 点击任意事件行，右侧明细面板展示完整内容、工具入参与结果、用量与成本。
3. **会话树**：切换到「会话树」查看完整父子结构与分支。
4. **筛选 / 搜索**：左侧按类型、角色或预设过滤；搜索框输入关键词后回车跳转到命中条目。
5. **导出**：在「搜索与导出」面板导出 JSONL 或独立 HTML。
6. **键盘**：`↑` / `↓` 上一条 / 下一条，`g` 回到最新 leaf。

## 数据格式（Pi session JSONL）

首行为 SessionHeader，其余每行一条 entry（JSON 对象）：

```json
{"type":"session","version":"v2","id":"...","timestamp":"2026-11-20T09:12:03.000Z","cwd":"/Users/demo/webapp"}
{"id":"u1","parentId":null,"type":"message","timestamp":"2026-11-20T09:12:05.000Z","message":{"role":"user","content":[{"type":"text","text":"..."}],"timestamp":1795165925000}}
{"id":"a1","parentId":"u1","type":"message","timestamp":"2026-11-20T09:12:12.000Z","message":{"role":"assistant","content":[{"type":"thinking","thinking":"..."},{"type":"toolCall","id":"call_00_xxx","name":"bash","arguments":{"cmd":"ls"}}],"model":"deepseek-v4-pro","usage":{"totalTokens":908,"cost":{"total":0.001196}},"stopReason":"toolUse"}}
```

解析器对以下真实数据特性做了兼容：

- `message.content` 可能为字符串（system 消息）或内容块数组；
- 工具入参字段为 `arguments`（同时兼容旧字段 `input`）；
- `usage.cost` 为分项对象（`input/output/cacheRead/cacheWrite/total`），总成本取 `cost.total`；
- `timestamp` 为 ISO 8601，`message.timestamp` 为 Unix 毫秒；
- 损坏行 / 未知 type 容错跳过并计数；
- 兼容 v1 / v2 / v3（`hookMessage` 映射为 `custom`）。

## 指标口径

| 指标 | 计算方式 |
|---|---|
| 总运行时长 | 所有带时间戳条目的 `max(timestamp) − min(timestamp)`，即首末条目时间差 |
| 轮次 | 以 `user` 消息为边界推导的轮数（元事件归入时间上最近的轮次） |
| 调用 | 一次 assistant 消息视为一次模型调用；`Invocation` 分组把其后的 `toolResult` 归入同一调用 |
| 消息耗时 | 条目时间戳 − 父条目时间戳（根为 0） |
| 工具耗时 | `toolResult.timestamp − assistant.timestamp` |
| 步骤耗时 | 仅单块消息可归因到该步骤；多块消息无法拆分，在首块展示「消息耗时」（悬停有说明） |
| 状态 | `toolResult.isError` → 错误；`assistant.stopReason` 含 `abort`/`cancel` → 中止；其余未知/成功 |

## 目录结构

```
deliverables/frontend/
├── src/
│   ├── components/     # import / timeline / tree / detail / filter / meta / search
│   ├── lib/            # parser、tree、derive、trace、filter、search、usage、export、display
│   ├── store/          # useSessionStore / useFilterStore / useUIStore
│   ├── types/          # session / tree / ui 类型定义
│   └── app.css         # 全局样式与主题
├── tests/              # Vitest 单元与组件测试
├── samples/
│   └── demo-session.jsonl  # 脱敏示例会话（3 轮、6 次工具调用）
└── README.md
```

## 测试与质量

```bash
npm run test            # 全部用例
npm run test:coverage   # 覆盖率
npm run lint            # 无 warning 要求
npm run build           # tsc + vite build
```

覆盖范围包括：解析容错、会话树构建、轮次/耗时/状态推导、轨迹拆步、过滤、搜索、用量汇总、导出转义，以及导入面板、轨迹视图、会话树、明细、筛选、元信息、搜索、App 布局等组件测试。

## 示例数据

`samples/demo-session.jsonl` 为脱敏构造的演示会话（「修复登录页 loading 不消失」），包含 3 轮对话、6 次工具调用、1 次上下文压缩、1 次模型切换、用量与成本数据，可直接用于演示与验收对照。

## 相关文档

- [交付说明](../交付说明.md)：轨迹图包含的信息、设计思路、实现方式与验证方法
- [需求文档](../../requirements/PI对话轨迹可视化需求文档.md)
