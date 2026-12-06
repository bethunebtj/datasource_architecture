# 仓库约定（给后续改代码的人或 agent）

本仓库原本是《追源索骥：透过源码看懂 Flink 核心框架的执行流程》的文档。可执行代码只放在 `flink-interactive-lab/`，不要把 Demo 源码散落到仓库根目录，也不要改写那篇长文里的历史代码片段。

## 目录

| 路径 | 内容 |
|---|---|
| `README.md` | 原文导读 |
| `追源索骥：透过源码看懂Flink核心框架的执行流程.md` | 源码解析正文。WordCount、StreamGraph、本地 MiniCluster 都以这篇为准 |
| `flink-interactive-lab/` | 唯一的 Java/Maven 模块。Flink **1.20.6**，本地 MiniCluster，不连外部集群 |
| `.github/workflows/ci.yml` | `mvn -B -ntp test` |

模块内部：

```text
flink-interactive-lab/
  pom.xml
  run-demo.sh
  src/main/java/org/bethune/flink/lab/   # 一个 Demo 一个公开入口类
  src/test/java/org/bethune/flink/lab/   # 同名 *Test，JUnit 5
```

## 构建与测试

在仓库根目录：

```bash
mvn -B -ntp test
```

只测 Lab：

```bash
mvn -B -ntp -pl flink-interactive-lab test
```

要求 JDK 17。不要引入需要外部 Kafka、HDFS 或已启动集群的依赖。

## 运行 Demo

```bash
cd flink-interactive-lab
./run-demo.sh wordcount
./run-demo.sh watermark
./run-demo.sh state
```

三个子命令分别对应 `WordCountPlanDemo`、`WatermarkDemo`、`StateDemo`。

## 新增 Demo 的规范

1. 在 `org.bethune.flink.lab` 增加一个带 `main` 的类，逻辑放在可被测试直接调用的方法里，不要只写在 `main` 的标准输入循环中。
2. 执行环境走 `LabEnvironment.create()`：并行度 1、随机 REST 端口、`classloader.resolve-order=parent-first`。
3. 需要跨算子观察的日志用可序列化的 `FileTrace`（路径写进算子），不要依赖可能被 child-first 类加载器拆开的静态集合。
4. 交互式输入用 `Ingress`：算子里只序列化通道 id，运行时再查队列。
5. 补一个 JUnit 5 测试，断言具体输出，不测日志级别或耗时。
6. 在 `run-demo.sh` 增加同名子命令。
7. 教学行为要能对应正文里的概念（StreamGraph / JobGraph、Watermark 与窗口、KeyedState），不要做成与原文无关的示例。
