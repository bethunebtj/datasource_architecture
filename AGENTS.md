# AGENTS.md — 给 AI 编程代理的项目规范

本仓库是《追源索骥：透过源码看懂 Flink 核心框架的执行流程》的文档 + 可交互实验室。

## 双模块结构

| 路径 | 内容 | 构建/运行 |
|---|---|---|
| `web-lab/` | Vite + React + TS + Tailwind 的 GitHub Pages 在线实验室。Hash 路由，三栏工作台，三个真实状态机引擎 | `cd web-lab && npm ci && npm run dev` / `npm run build` |
| `flink-interactive-lab/` | Flink 1.20.6 + Java 17 MiniCluster 真机验证。三个 Demo 与 Web 实验一一对应 | `cd flink-interactive-lab && ./run-demo.sh wordcount [--explain]` |
| `追源索骥：透过源码看懂Flink核心框架的执行流程.md` | 原文。只在对应章节插入交互卡片，不删减技术内容 | — |
| `.github/workflows/` | `ci.yml`（web build + java test）、`deploy-pages.yml` | — |

## 本地命令

```bash
# 在线实验室
cd web-lab
npm install
npm run dev          # http://localhost:5173/datasource_architecture/
npm run build        # 产出 dist/，资源以 /datasource_architecture/ 开头

# Java MiniCluster
cd flink-interactive-lab
./run-demo.sh wordcount
./run-demo.sh watermark
./run-demo.sh state
./run-demo.sh wordcount --explain   # 需要环境变量 XAI_API_KEY

# 测试
mvn -B -ntp -pl flink-interactive-lab test
```

要求 JDK 17。Web 要求 Node 20。

## 新增实验规范

1. 在 `web-lab/src/engine/` 增加纯 TS 状态机，禁止静态假图。
2. 在 `web-lab/src/components/` 增加对应 Lab 组件，接入三栏布局与 SVG 画布。
3. 在 `data/chapters.ts` 增加真实原文标题与 GitHub 锚点（必须从 Markdown 标题计算，禁止臆造）。
4. 在 `i18n/translations.ts` 同步中英文字典。
5. 在 Java 模块增加对应 Demo + JUnit 5 测试，并在 `run-demo.sh` 注册子命令。
6. 在原文对应章节下方插入 Markdown 交互卡片，链接到 `#/lab/<id>`。
7. 更新 README.md / README_EN.md 的对照表。

## 锚点规则

GitHub 锚点由标题生成：小写 ASCII、去标点、空格转 `-`，中文保留。链接格式：

`https://github.com/bethunebtj/datasource_architecture/blob/master/%E8%BF%BD%E6%BA%90%E7%B4%A2%E9%AA%A5%EF%BC%9A%E9%80%8F%E8%BF%87%E6%BA%90%E7%A0%81%E7%9C%8B%E6%87%82Flink%E6%A0%B8%E5%BF%83%E6%A1%86%E6%9E%B6%E7%9A%84%E6%89%A7%E8%A1%8C%E6%B5%81%E7%A8%8B.md#<锚点>`

## Grok 解释

- Web：`GrokExplainModal` 提供零 Key 预览 + 用户自备 `XAI_API_KEY` 的 live 调用（sessionStorage，不上传）。
- Java：`WordCountPlanDemo --explain` 在设置了 `XAI_API_KEY` 时调用 `https://api.x.ai/v1/chat/completions`。
