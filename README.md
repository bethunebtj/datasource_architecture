[![CI](https://github.com/bethunebtj/datasource_architecture/actions/workflows/ci.yml/badge.svg)](https://github.com/bethunebtj/datasource_architecture/actions/workflows/ci.yml)
[![Pages](https://img.shields.io/badge/GitHub%20Pages-Launch%20Interactive%20Flink%20Lab-F43F5E)](https://bethunebtj.github.io/datasource_architecture/)
[![EN](https://img.shields.io/badge/README-English-38BDF8)](README_EN.md)

# 追源索骥 · Flink Internals Studio

> 一个沉睡 7 年的 333-Star Flink 源码教程，被 Grok Build 复活为「可在线拖动的四层执行图 + Watermark 窗口 + KeyedState Checkpoint」交互实验室。

**[立即打开在线交互实验室（GitHub Pages）](https://bethunebtj.github.io/datasource_architecture/)**

无需安装任何环境，浏览器里直接：

- 拖动并行度，看 ExecutionGraph 的 SubTask 与 HASH/FORWARD 连线实时变化
- 开关 Operator Chaining，观察 JobVertex 合并与网络 Shuffle 开销
- 注入乱序事件，看 Watermark 推进、窗口 FIRED、迟到数据进入 SideOutput
- 按 Key 哈希路由到 SubTask，发射 Checkpoint Barrier，再模拟故障从快照恢复

## 原文与实验对照

| 原文章节 | 在线实验 | 本地 MiniCluster 命令 |
|---|---|---|
| [1. WordCount 与客户端构建](https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md#1从-helloworld-wordcount开始) | [#/lab/graph-evolution](https://bethunebtj.github.io/datasource_architecture/#/lab/graph-evolution) | `./run-demo.sh wordcount` |
| [2. 四层执行图与算子链](https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md#2理解flink的图结构) | [#/lab/graph-evolution](https://bethunebtj.github.io/datasource_architecture/#/lab/graph-evolution) | `./run-demo.sh wordcount --explain` |
| [4.1 / 7.1 时间语义与 Watermark](https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md#41-数据源的逻辑streamsource与时间模型) | [#/lab/watermark](https://bethunebtj.github.io/datasource_architecture/#/lab/watermark) | `./run-demo.sh watermark` |
| [5.2 / 5.3 Checkpoint 与 State](https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md#52-checkpoint的生命周期) | [#/lab/state-checkpoint](https://bethunebtj.github.io/datasource_architecture/#/lab/state-checkpoint) | `./run-demo.sh state` |

## 本地运行

```bash
# 在线实验室（开发）
cd web-lab
npm install
npm run dev

# 真实 MiniCluster（JDK 17）
cd flink-interactive-lab
./run-demo.sh wordcount
./run-demo.sh watermark
./run-demo.sh state
# 需要 XAI_API_KEY 时：
export XAI_API_KEY=your-key
./run-demo.sh wordcount --explain
```

## 本项目如何被复活

2019 年这篇教程以 WordCount 为引，从 `StreamExecutionEnvironment` 一路跟到 StreamGraph / JobGraph / ExecutionGraph / StreamTask / Checkpoint。仓库长期只有 Markdown。

2026 年通过 Grok Build 完成工程化：

- 增加 `web-lab/`：三个由纯 TypeScript 状态机驱动的交互实验，Hash 路由深链，中英双语，右侧源码与原文锚点联动。
- 增加 `flink-interactive-lab/`：Flink 1.20 MiniCluster 真机验证，JUnit 5 全绿。
- GitHub Actions 自动构建 Pages 与运行测试。
- Grok API 解释：Web 端零 Key 预览 + 用户自备 Key 的 live 调用；Java 端 `--explain` 同样支持。

完整约定见 [AGENTS.md](AGENTS.md)。

原文仍是核心，只在对应章节插入了「交互体验本章节」卡片，技术内容一字未删。
