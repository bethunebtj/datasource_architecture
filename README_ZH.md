<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/hero-banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/hero-banner-light.svg">
  <img alt="Flink Internals Studio Banner" src="./docs/assets/hero-banner-dark.svg" width="100%">
</picture>

# Flink Internals Studio

**交互式 Apache Flink 执行引擎实验室，以及源码级深读。**

[![在线实验室](https://img.shields.io/badge/Live%20Studio-Open-22C55E?style=for-the-badge)](https://bethunebtj.github.io/datasource_architecture/)
[![CI](https://github.com/bethunebtj/datasource_architecture/actions/workflows/ci.yml/badge.svg)](https://github.com/bethunebtj/datasource_architecture/actions/workflows/ci.yml)
[![Deploy Pages](https://github.com/bethunebtj/datasource_architecture/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/bethunebtj/datasource_architecture/actions/workflows/deploy-pages.yml)
[![Apache Flink 1.20](https://img.shields.io/badge/Apache%20Flink-1.20.6-E6526F?style=flat-square)](https://nightlies.apache.org/flink/flink-docs-release-1.20/)
[![xAI Grok API](https://img.shields.io/badge/xAI-Grok%20API-38BDF8?style=flat-square)](https://docs.x.ai/)
[![Stars](https://img.shields.io/github/stars/bethunebtj/datasource_architecture?style=flat-square)](https://github.com/bethunebtj/datasource_architecture/stargazers)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue?style=flat-square)](./LICENSE)

[🇺🇸 English README](./README.md) · [🚀 打开在线实验室](https://bethunebtj.github.io/datasource_architecture/) · [📖 追源索骥原文](./追源索骥：透过源码看懂Flink核心框架的执行流程.md) · [⚡ 快速开始](#quick-start) · [🤖 Grok API](#grok-api-integration)

</div>

## 为什么是这个项目

2019 年这是一篇 Flink 源码长文，后来到了 **333+ Star / 126+ Fork**。2026 年用 **Grok Build** 把它从静态笔记升级成一套教学工程。

三件事互相印证：浏览器里零配置的交互实验室、本地能跑的 Flink 1.20 MiniCluster、以及 xAI Grok 对真实 `getExecutionPlan()` JSON 的诊断。

## 在线实验室预览

<a href="https://bethunebtj.github.io/datasource_architecture/">
  <img alt="Flink Internals Studio 预览" src="./docs/assets/studio-preview.svg" width="100%">
</a>

| 在线实验室（零配置） | 覆盖的 Flink 内核 | 本地 MiniCluster 命令 |
| :--- | :--- | :--- |
| **[实验 1：四层执行图](https://bethunebtj.github.io/datasource_architecture/#/lab/graph-evolution)** | `StreamGraph` → `JobGraph`（算子链）→ `ExecutionGraph` → Task | `./run-demo.sh wordcount` |
| **[实验 2：Watermark 与窗口](https://bethunebtj.github.io/datasource_architecture/#/lab/watermark)** | EventTime、乱序水位线、迟到侧输出 | `./run-demo.sh watermark` |
| **[实验 3：状态与 Checkpoint](https://bethunebtj.github.io/datasource_architecture/#/lab/state-checkpoint)** | `KeyBy` 哈希分区、`KeyedState`、Barrier 与恢复 | `./run-demo.sh state` |

原文《追源索骥》仍然是阅读主线。点上面的深链可以对照正文里的图，再回到本地命令看 MiniCluster 打出来的计划 JSON 和算子轨迹。

## 架构

<img alt="双引擎架构" src="./docs/assets/architecture-overview.svg" width="100%">

- `web-lab/` 是浏览器工作室。三个 Hash 路由实验、章节侧栏、源码面板。部署在 GitHub Pages。
- `flink-interactive-lab/` 是真机运行时。Java 17、Flink 1.20.6 MiniCluster、JUnit 5。同样三个实验，带算子轨迹。
- 中文长文是阅读路径。工作室和 MiniCluster 用来核对长文里的判断。

<a id="quick-start"></a>

## 快速开始

**1. 直接打开工作室，不用安装。**

[https://bethunebtj.github.io/datasource_architecture/](https://bethunebtj.github.io/datasource_architecture/)

**2. 本地跑 Flink 1.20 MiniCluster。**

```bash
cd flink-interactive-lab
./run-demo.sh wordcount
./run-demo.sh watermark
./run-demo.sh state
```

需要 JDK 17。脚本会自己调 Maven。

**3. 本地启动 Web Studio。**

```bash
cd web-lab
npm install
npm run dev
```

Vite 地址是 `http://localhost:5173/datasource_architecture/`。

<a id="grok-api-integration"></a>

## 用 Grok 解读执行计划

`GrokPlanExplainer` 用 JDK `HttpClient` 调 OpenAI 兼容的 `https://api.x.ai/v1/chat/completions`。默认模型 `grok-4`。用 `XAI_MODEL` 可换成 `grok-4.7`、`grok-3-mini` 或其他兼容模型。

```bash
export XAI_API_KEY="xai-your-key"
cd flink-interactive-lab && ./run-demo.sh wordcount --explain
```

没有 Key 时用 `--explain-dry-run`。它打印请求摘要和本地的链式 / Shuffle 解读，不会崩。

<details>
<summary>🔍 点开看一段真实风格的终端输出</summary>

```text
╭─ Grok ExecutionPlan Analysis · grok-4 ─╮
① 算子链合并
   collection-source 与 tokenizer-flatMap 之间是并行度 1 的 FORWARD，
   StreamingJobGraphGenerator 可以把它们收进同一个 JobVertex。
   wordcount-sum 在 keyBy 之后，这是链的边界。

② 数据分区与 Shuffle
   keyBy 之前是 FORWARD，没有网络 shuffle。
   进入 wordcount-sum 的边是 HASH，这是这个作业唯一的全量 shuffle。
   并行度升高后，这条 HASH 边变成 key group 网格。

③ 源码切入点
   StreamExecutionEnvironment.getExecutionPlan()
     → StreamGraph.getStreamingPlanAsJSON()
     → StreamingJobGraphGenerator.createJobGraph()
     → 1.20 上由 DefaultScheduler 调度 ExecutionGraph
╰──────────────────────────────────────────╯
```

</details>

## Flink 1.7 与现代 Flink 1.20 / 2.0

| 主题 | 2019 年文章对照的时期 | Flink 1.20 / 2.0 |
| :--- | :--- | :--- |
| API | DataSet 与 DataStream 两条批路径 | 2.0 移除 DataSet。批和流都走 DataStream / Table |
| Source / Sink | `SourceFunction` / `StreamSink` | FLIP-27 Source V2，FLIP-143 Sink V2 |
| Checkpoint | 对齐 barrier，`BarrierBuffer` | 不对齐 checkpoint（FLIP-76），`CheckpointBarrierHandler` |
| 状态 | Memory / Fs / RocksDB | Changelog state backend，存算分离的 ForSt |
| 调度 | `ExecutionGraph.scheduleForExecution()` | `DefaultScheduler`，再往后是 Adaptive Scheduler（FLIP-160） |

## 仓库结构

```text
.
├── README.md                         英文主页
├── README_ZH.md                      中文主页
├── 追源索骥：透过源码看懂Flink核心框架的执行流程.md
├── docs/assets/                      Hero、架构图、工作室预览
├── web-lab/                          React 工作室，Hash 路由，GitHub Pages
├── flink-interactive-lab/            Flink 1.20 MiniCluster 与 Grok CLI
├── AGENTS.md                         AI 编程代理约定
└── .github/workflows/                ci.yml、deploy-pages.yml
```

## AI 协作维护

仓库遵循 [`AGENTS.md`](./AGENTS.md)，方便 **Grok Build** 这类代理加实验时不猜路径。欢迎新的交互实验：背压、SQL Planner、基于 credit 的流控。浏览器部分放 `web-lab/`，MiniCluster 部分放 `flink-interactive-lab/`，并保持 `run-demo.sh` 的三条命令可用。

## 贡献、变更与协议

- [CONTRIBUTING.md](./CONTRIBUTING.md) — 如何加 Web 实验或 MiniCluster Demo
- [CHANGELOG.md](./CHANGELOG.md) — 1.0.0（2019）与 2.0.0（2026）
- [LICENSE](./LICENSE) — GNU AGPL-3.0
