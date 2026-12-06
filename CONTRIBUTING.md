# Contributing

Thanks for helping Flink Internals Studio stay accurate.

## Add a web lab

1. Add a hash route in `web-lab/src/App.tsx` (`#/lab/<name>`).
2. Register it in `web-lab/src/data/chapters.ts` (`labMeta` and a chapter row).
3. Add the component under `web-lab/src/components/` and a pure engine under `web-lab/src/engine/`.
4. Add both languages in `web-lab/src/i18n/translations.ts`.
5. Before you open a PR:

```bash
cd web-lab
npm run build
```

`npm run build` runs `tsc --noEmit` and Vite.

## Add a MiniCluster demo

1. Add a class under `flink-interactive-lab/src/main/java/org/bethune/flink/lab/`.
2. Use `LabEnvironment.create()`. Do not point at an external cluster.
3. Register the command in `flink-interactive-lab/run-demo.sh`.
4. Add a JUnit 5 test under `src/test/java/...`.
5. Before you open a PR:

```bash
mvn -B -pl flink-interactive-lab test
cd flink-interactive-lab && ./run-demo.sh <demo>
```

## Grok integration

Live calls go through `GrokPlanExplainer`. Do not add an HTTP SDK.

- `XAI_API_KEY` required for a live call. Missing key must not throw.
- `XAI_BASE_URL` optional, default `https://api.x.ai/v1`.
- `XAI_MODEL` optional, default `grok-4`.

Cover JSON escaping, dry-run, and the missing-key path in unit tests. Do not call the network from tests.

## AI agents

Read [`AGENTS.md`](./AGENTS.md) before changing layout. Agents such as Grok Build should follow it: no invented paths, no extra dependencies, keep the original essay's analysis.

## License

Contributions are under the GNU AGPL-3.0 in [`LICENSE`](./LICENSE).
