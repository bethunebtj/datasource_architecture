#!/usr/bin/env bash
# One-command teaching demos. Run from flink-interactive-lab/.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT"

usage() {
  cat <<'HELP'
Flink Internals Studio · local MiniCluster

Usage:
  ./run-demo.sh wordcount [--explain] [--explain-dry-run] [--explain-lang=en|zh] [lines...]
  ./run-demo.sh watermark
  ./run-demo.sh state
  ./run-demo.sh --help

Environment (live --explain only):
  XAI_API_KEY    required for a live Grok call
  XAI_BASE_URL   optional, default https://api.x.ai/v1
  XAI_MODEL      optional, default grok-4 (grok-4.7 / grok-3-mini also work)

Examples:
  ./run-demo.sh wordcount
  ./run-demo.sh wordcount --explain-dry-run
  export XAI_API_KEY="xai-..."
  ./run-demo.sh wordcount --explain --explain-lang=zh
HELP
}

DEMO="${1:-}"
if [[ -z "$DEMO" || "$DEMO" == "--help" || "$DEMO" == "-h" ]]; then
  usage
  exit 0
fi
shift || true

case "$DEMO" in
  wordcount) MAIN="org.bethune.flink.lab.WordCountPlanDemo" ;;
  watermark) MAIN="org.bethune.flink.lab.WatermarkDemo" ;;
  state) MAIN="org.bethune.flink.lab.StateDemo" ;;
  *)
    echo "Unknown demo: $DEMO" >&2
    usage >&2
    exit 1
    ;;
esac

mvn -q -DskipTests compile
mvn -q -DincludeScope=runtime dependency:build-classpath -Dmdep.outputFile=target/classpath.txt
CP="target/classes:$(cat target/classpath.txt)"
exec java -cp "$CP" "$MAIN" "$@"
