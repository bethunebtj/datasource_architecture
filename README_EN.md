[![CI](https://github.com/bethunebtj/datasource_architecture/actions/workflows/ci.yml/badge.svg)](https://github.com/bethunebtj/datasource_architecture/actions/workflows/ci.yml)
[![Pages](https://img.shields.io/badge/Launch%20Interactive%20Flink%20Lab-F43F5E)](https://bethunebtj.github.io/datasource_architecture/?lang=en)
[![ZH](https://img.shields.io/badge/README-中文-10B981)](README.md)

# Flink Internals Studio

> A 333-star Flink source-code tutorial that slept for 7 years, revived by Grok Build into an interactive lab: four-layer execution graphs, Watermark windows, and KeyedState checkpoints.

**[Launch the Interactive Lab (GitHub Pages)](https://bethunebtj.github.io/datasource_architecture/?lang=en)**

No local setup required. In the browser you can:

- Drag parallelism and watch ExecutionGraph subtasks and HASH/FORWARD edges update live
- Toggle operator chaining and see JobVertex merge plus network shuffle cost
- Inject out-of-order events and watch Watermark advance, windows FIRE, and late data hit SideOutput
- Route keys by hash to subtasks, emit a Checkpoint Barrier, then fail a task and restore from the snapshot

## Tutorial ↔ Lab mapping

| Tutorial section | Online lab | Local MiniCluster |
|---|---|---|
| [1. WordCount & client](https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md#1从-helloworld-wordcount开始) | [#/lab/graph-evolution](https://bethunebtj.github.io/datasource_architecture/#/lab/graph-evolution) | `./run-demo.sh wordcount` |
| [2. Four-layer graphs & chaining](https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md#2理解flink的图结构) | [#/lab/graph-evolution](https://bethunebtj.github.io/datasource_architecture/#/lab/graph-evolution) | `./run-demo.sh wordcount --explain` |
| [4.1 / 7.1 Time & Watermark](https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md#41-数据源的逻辑streamsource与时间模型) | [#/lab/watermark](https://bethunebtj.github.io/datasource_architecture/#/lab/watermark) | `./run-demo.sh watermark` |
| [5.2 / 5.3 Checkpoint & State](https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md#52-checkpoint的生命周期) | [#/lab/state-checkpoint](https://bethunebtj.github.io/datasource_architecture/#/lab/state-checkpoint) | `./run-demo.sh state` |

## Local run

```bash
cd web-lab && npm install && npm run dev
cd flink-interactive-lab && ./run-demo.sh wordcount
export XAI_API_KEY=... && ./run-demo.sh wordcount --explain
```

The original Chinese tutorial is untouched except for interactive cards. See [AGENTS.md](AGENTS.md) for conventions.
