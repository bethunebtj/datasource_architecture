<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="./docs/assets/hero-banner-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="./docs/assets/hero-banner-light.svg">
  <img alt="Flink Internals Studio Banner" src="./docs/assets/hero-banner-dark.svg" width="100%">
</picture>

# Flink Internals Studio

**Interactive Apache Flink execution engine lab and deep-dive source guide.**

[![Live Studio](https://img.shields.io/badge/Live%20Studio-Open-22C55E?style=for-the-badge)](https://bethunebtj.github.io/datasource_architecture/?lang=en)
[![CI](https://github.com/bethunebtj/datasource_architecture/actions/workflows/ci.yml/badge.svg)](https://github.com/bethunebtj/datasource_architecture/actions/workflows/ci.yml)
[![Deploy Pages](https://github.com/bethunebtj/datasource_architecture/actions/workflows/deploy-pages.yml/badge.svg)](https://github.com/bethunebtj/datasource_architecture/actions/workflows/deploy-pages.yml)
[![Apache Flink 1.20](https://img.shields.io/badge/Apache%20Flink-1.20.6-E6526F?style=flat-square)](https://nightlies.apache.org/flink/flink-docs-release-1.20/)
[![xAI Grok API](https://img.shields.io/badge/xAI-Grok%20API-38BDF8?style=flat-square)](https://docs.x.ai/)
[![Stars](https://img.shields.io/github/stars/bethunebtj/datasource_architecture?style=flat-square)](https://github.com/bethunebtj/datasource_architecture/stargazers)
[![License: AGPL-3.0](https://img.shields.io/badge/License-AGPL--3.0-blue?style=flat-square)](./LICENSE)

[🚀 Launch Interactive Studio](https://bethunebtj.github.io/datasource_architecture/?lang=en) · [📖 Deep-Dive Guide (中文原著)](./追源索骥：透过源码看懂Flink核心框架的执行流程.md) · [⚡ Quick Start](#quick-start) · [🤖 Grok API Integration](#grok-api-integration) · [🇨🇳 简体中文](./README_ZH.md)

</div>

## Why this project

This started in 2019 as a source-level walkthrough of Apache Flink and grew to **333+ stars / 126+ forks**. In 2026 it was rebuilt with **Grok Build** into a teaching system, not a static essay.

You get three things that close on each other: a zero-setup browser studio, a real Flink 1.20 MiniCluster you can run locally, and an xAI Grok diagnosis of the actual `getExecutionPlan()` JSON that MiniCluster prints.

## Interactive Studio preview

<a href="https://bethunebtj.github.io/datasource_architecture/?lang=en">
  <img alt="Flink Internals Studio preview" src="./docs/assets/studio-preview.svg" width="100%">
</a>

| Interactive Lab (Zero Setup) | Flink Internals Covered | Local MiniCluster Command |
| :--- | :--- | :--- |
| **[Lab 1: 4-Layer Graph Evolution](https://bethunebtj.github.io/datasource_architecture/?lang=en#/lab/graph-evolution)** | `StreamGraph` → `JobGraph` (chaining) → `ExecutionGraph` → Tasks | `./run-demo.sh wordcount` |
| **[Lab 2: Watermark & Window Lab](https://bethunebtj.github.io/datasource_architecture/?lang=en#/lab/watermark)** | EventTime, `BoundedOutOfOrderness`, late data SideOutput | `./run-demo.sh watermark` |
| **[Lab 3: State & Checkpoint Lab](https://bethunebtj.github.io/datasource_architecture/?lang=en#/lab/state-checkpoint)** | `KeyBy` hash partitioning, `KeyedState`, checkpoint barriers & recovery | `./run-demo.sh state` |

## Architecture

<img alt="Dual-engine architecture" src="./docs/assets/architecture-overview.svg" width="100%">

- `web-lab/` is the browser studio. Three hash-routed labs, a chapter sidebar, and a source inspector. Deployed to GitHub Pages.
- `flink-interactive-lab/` is the real runtime. Java 17, Flink 1.20.6 MiniCluster, JUnit 5. Same three labs, with operator traces.
- The Chinese source guide is the reading path. The studio and the MiniCluster are how you check what the guide claims.

<a id="quick-start"></a>

## Quick Start

**1. Open the studio. No install.**

[https://bethunebtj.github.io/datasource_architecture/?lang=en](https://bethunebtj.github.io/datasource_architecture/?lang=en)

**2. Run a real Flink 1.20 MiniCluster.**

```bash
cd flink-interactive-lab
./run-demo.sh wordcount
./run-demo.sh watermark
./run-demo.sh state
```

Requires JDK 17. Maven is invoked by the script.

**3. Run the web studio locally.**

```bash
cd web-lab
npm install
npm run dev
```

Vite serves `http://localhost:5173/datasource_architecture/`.

<a id="grok-api-integration"></a>

## AI-Powered Plan Analysis with Grok

`GrokPlanExplainer` calls the OpenAI-compatible `https://api.x.ai/v1/chat/completions` endpoint with JDK `HttpClient`. Default model is `grok-4`. Switch with `XAI_MODEL` (`grok-4.7`, `grok-3-mini`, or any compatible model).

```bash
export XAI_API_KEY="xai-your-key"
cd flink-interactive-lab && ./run-demo.sh wordcount --explain
```

No key? `--explain-dry-run` prints the request summary and a local chaining / shuffle reading. It does not crash.

<details>
<summary>🔍 Click to inspect sample Grok terminal analysis output</summary>

```text
╭─ Grok ExecutionPlan Analysis · grok-4 ─╮
1. Operator chaining
   collection-source and tokenizer-flatMap share a FORWARD edge at parallelism 1,
   so StreamingJobGraphGenerator can chain them into one JobVertex.
   wordcount-sum sits behind keyBy, which is a chain break.

2. Partitioning and shuffle
   Edges before keyBy are FORWARD: no network shuffle.
   The edge into wordcount-sum is HASH. That is the only full shuffle in this job.
   Raising parallelism turns that HASH edge into a key-group mesh.

3. Source entry points
   StreamExecutionEnvironment.getExecutionPlan()
     → StreamGraph.getStreamingPlanAsJSON()
     → StreamingJobGraphGenerator.createJobGraph()
     → DefaultScheduler on the ExecutionGraph
╰──────────────────────────────────────────╯
```

</details>

## Flink 1.7 vs modern Flink 1.20 / 2.0

| Topic | Around the 2019 essay | Flink 1.20 / 2.0 |
| :--- | :--- | :--- |
| API | DataSet and DataStream, two batch paths | DataSet removed in 2.0. Batch and stream share DataStream / Table |
| Sources & sinks | `SourceFunction` / `StreamSink` | FLIP-27 Source V2, FLIP-143 Sink V2 |
| Checkpoint | Aligned barriers, `BarrierBuffer` | Unaligned checkpoints (FLIP-76), `CheckpointBarrierHandler` |
| State | Memory / Fs / RocksDB | Changelog state backend, disaggregated ForSt |
| Scheduling | `ExecutionGraph.scheduleForExecution()` | `DefaultScheduler`, then Adaptive Scheduler (FLIP-160) |

## Repository layout

```text
.
├── README.md                         English home
├── README_ZH.md                      Chinese home
├── 追源索骥：透过源码看懂Flink核心框架的执行流程.md
├── docs/assets/                      Hero, architecture, studio preview
├── web-lab/                          React studio, hash routes, GitHub Pages
├── flink-interactive-lab/            Flink 1.20 MiniCluster demos + Grok CLI
├── AGENTS.md                         Conventions for AI coding agents
└── .github/workflows/                ci.yml, deploy-pages.yml
```

## AI-assisted maintenance

This repo follows [`AGENTS.md`](./AGENTS.md) so agents such as **Grok Build** can add a lab without guessing paths. New interactive experiments are welcome: a backpressure lab, a SQL planner lab, a credit-based flow-control lab. Put the browser piece in `web-lab/` and the MiniCluster piece in `flink-interactive-lab/`, and keep the three commands in `run-demo.sh` working.

## Contributing, changelog, license

- [CONTRIBUTING.md](./CONTRIBUTING.md) — how to add a web lab or a MiniCluster demo
- [CHANGELOG.md](./CHANGELOG.md) — 1.0.0 (2019) and 2.0.0 (2026)
- [LICENSE](./LICENSE) — GNU AGPL-3.0
