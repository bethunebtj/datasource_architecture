#!/usr/bin/env bash
# 一键运行教学 Demo。在 flink-interactive-lab/ 目录下执行。
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

DEMO="${1:-}"
shift || true
case "$DEMO" in
  wordcount) MAIN="org.bethune.flink.lab.WordCountPlanDemo" ;;
  watermark) MAIN="org.bethune.flink.lab.WatermarkDemo" ;;
  state) MAIN="org.bethune.flink.lab.StateDemo" ;;
  *)
    echo "用法: ./run-demo.sh wordcount|watermark|state [--explain] [args...]" >&2
    exit 1
    ;;
esac

exec mvn -q -DskipTests exec:java -Dexec.mainClass="$MAIN" -Dexec.args="$*"
