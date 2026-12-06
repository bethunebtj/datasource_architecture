# AGENTS.md

给改这个仓库的 AI 编程代理。按这个文件做，不要另起一套结构。

## 仓库是什么

2019 年的 Flink 源码长文，2026 年补了两套可运行的对照：

- `web-lab/`：浏览器里的交互实验室，部署到 GitHub Pages。
- `flink-interactive-lab/`：Flink 1.20.6 本地 MiniCluster，Java 17。

中文长文 `追源索骥：透过源码看懂Flink核心框架的执行流程.md` 是阅读主线。不要删它的源码分析。

## 双语主页

- 默认英文主页是 `README.md`。
- 完整中文主页是 `README_ZH.md`。两者区块对齐，不要只写一份简写。
- 不要再加 `README_EN.md`。
- 视觉资产只放 `docs/assets/`，用仓库内 SVG，不用外链图床。

## 不要做的事

- 不要引入 Flink 之外的新运行时依赖。Grok 调用只用 JDK `HttpClient`。
- 不要改 `flink-interactive-lab` 的 Maven 坐标和 Java 17。
- 不要把 Demo 指到外部集群。入口是 `LabEnvironment.create()`。
- 不要编造不存在的路径、命令或徽章 URL。

## 本地 Lab

| 命令 | 类 | 对应正文 |
|---|---|---|
| `./run-demo.sh wordcount` | `WordCountPlanDemo` | 第 1–2 章，StreamGraph / JobGraph |
| `./run-demo.sh watermark` | `WatermarkDemo` | 第 7.1 节，EventTime |
| `./run-demo.sh state` | `StateDemo` | 第 5.3 节，Keyed State |

`wordcount` 额外支持 `--explain`、`--explain-dry-run`、`--explain-lang=en|zh`。

## Grok

类：`org.bethune.flink.lab.GrokPlanExplainer`。

- `XAI_API_KEY`：没有就打印提示并回退离线解析，禁止抛异常退出。
- `XAI_BASE_URL`：可选，默认 `https://api.x.ai/v1`。
- `XAI_MODEL`：可选，默认 `grok-4`。文档里注明可换 `grok-4.7` / `grok-3-mini`。

## Web Lab

Hash 路由（真实存在）：

- `#/lab/graph-evolution`
- `#/lab/watermark`
- `#/lab/state-checkpoint`

在线地址：`https://bethunebtj.github.io/datasource_architecture/`
英文：`?lang=en`

## 改完要做的事

1. `cd web-lab && npx tsc --noEmit && npm run build`
2. `mvn -B -pl flink-interactive-lab test`
3. 新实验同步 `web-lab/src/data/chapters.ts` 和 `run-demo.sh`
4. 主页改动同时改 `README.md` 和 `README_ZH.md`
