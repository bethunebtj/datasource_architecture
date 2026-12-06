# Changelog

All notable changes to this project are documented here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [2.0.0] - 2026-12

Revived the 333-star source guide into a flagship teaching repo.

### Added

- Bilingual home: English `README.md` (default) and `README_ZH.md`.
- GitHub Pages studio at `web-lab/`, three hash-routed labs: graph evolution, watermark, state checkpoint.
- `flink-interactive-lab/`: Flink 1.20.6 MiniCluster demos on Java 17, with JUnit 5.
- Native xAI Grok integration: `GrokPlanExplainer` (`--explain`, `--explain-lang`, `--explain-dry-run`) and the studio explain drawer.
- CI (`.github/workflows/ci.yml`) and Pages deploy (`.github/workflows/deploy-pages.yml`).
- `docs/assets/` hero, architecture, and studio preview.
- `CONTRIBUTING.md`, issue forms, pull request template, `AGENTS.md`.

### Changed

- Default reading language of the repository home is English. The 2019 Chinese essay stays intact.

## [1.0.0] - 2019

### Added

- First publication of 《追源索骥：透过源码看懂Flink核心框架的执行流程》, a source-level walkthrough of Flink around the 1.5 / FLIP-6 era.
