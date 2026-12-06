[![996.icu](https://img.shields.io/badge/link-996.icu-red.svg)](https://996.icu)
# flink 


Flink是大数据处理领域最近很火的一个开源的分布式、高性能的流式处理框架，其对数据的处理可以达到毫秒级别。本文以一个来自官网的WordCount例子为引，全面剖析flink source code , 阐述flink的核心架构及执行流程，希望读者可以借此更加深入的理解Flink逻辑。

如果有任何问题，欢迎随时交流！

正文已做现代化整理：带锚点的目录、官方源码链接、执行链路图，以及文末《补充：执行计划解析与现代 Flink 架构演进》。2019.03 留下的执行计划和代码生成 TODO 已补上。历史源码分析保留，没有改写代码片段。


//todo 2019.08
正在准备flink+机器学习的部分东西，没有timeline。

---

# 可运行的交互式 Lab

正文仍然是上面的源码解读。对应的可执行例子在 [`flink-interactive-lab`](flink-interactive-lab)：Flink 1.20 本地 MiniCluster，不依赖外部集群。

```bash
mvn -B test
cd flink-interactive-lab
./run-demo.sh wordcount
./run-demo.sh watermark
./run-demo.sh state
```

约定见 [AGENTS.md](AGENTS.md)。
