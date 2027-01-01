# Changelog

All notable changes to `dsh-superagent` are documented here.
Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/); versions follow [SemVer](https://semver.org/).

## [0.3.8] — 2027-01-01

### Added

- Package-level plugin icon: an original, self-contained `icon.svg` (a 36×36 blue-gradient mallet matching the sidebar glyph), exposed as `./icon` and included in the package files; `locale/en.json` and `locale/zh.json` already carry the `meta` title and description.
- `src/app/models.ts`: `modelCatalog(ctx)`, reading DSH's shared model catalog through the Host's `modelController.catalog()` for the panel and the `models` context resources.

### Changed

- Align with DeepSeek Harness 0.4.0-rc.2: `engines.dsh` and all 20 `@deepseek-ai/dsh-*` peer dependencies move to `^0.4.0-rc.2`; `@deepseek-ai/cordis` moves to `~4.3.0` and `@deepseek-ai/schemastery` to `3.21.0`.
- devDependencies move from `0.2.1-alpha.2` to `0.4.0-rc.2`; `@deepseek-ai/cordis` becomes `4.3.0`, `@deepseek-ai/schemastery` `3.21.0`, `react` and `react-dom` `19.3.1`, `@types/react` `19.3.4` and `@types/react-dom` `19.3.0`. `@deepseek-ai/cordis-plugin-include`, `cordis-plugin-loader` and `cordis-plugin-group` at `~1.3.0`, plus `@deepseek-ai/dsh-api-settings-controller` `0.4.0-rc.2`, are declared for tests and types; `pnpm-lock.yaml` is refreshed.
- **Model catalog.** DSH 0.4 removed `SessionController.modelCatalog()`. The panel and `models` resources read `ModelCatalog` from `@deepseek-ai/dsh-api-settings-controller/types` through `ctx.get('modelController').catalog()`; a profile without that Host service reports a clear model-catalog error instead of crashing.
- **Role models.** `initializeRoleModel` records the configured Eval or Executor model with `agent.model.select()` before the first step, leaving the global DSH default untouched. DSH 0.4 fixes a step's route during pre-step preparation and rejects an `agent/request` listener that proposes another provider, model or reasoning effort; the former `agent/request` and `system-prompt/assemble` overrides are removed.
- **LLM message-source declarations** move from `@deepseek-ai/dsh-llm` to `@deepseek-ai/dsh-llm/types`.
- **Subagents.** A worker's live descendants are stopped with `listDescendants` + `interrupt` and awaited with `waitForTreeWork`; `untilQuiet` joins tree work with `waitForTreeWork`. DSH 0.4 removed `waitForChildren`, `listChildren` and `drainChildren`, and its `drainDescendants` closes the tree's admission until the root Agent is disposed, so a worker that handed off to a person could no longer delegate; interrupting keeps its Session usable.
- **Deployment form.** `ConfigFormSnapshot.mode` was removed; the read-only hint now follows `writable`, and the loading/unavailable states keep their own hints.
- **Management HTTP.** The same-origin check takes the Web server's listening port, which is `undefined` before `listen` binds, and refuses the request while it is unknown.
- **Worker and router presets.** Removed the `workflowEngine` isolation from the delegation group, as DSH 0.4 removed the workflow engine and Ralph tools.

### Verified

- `pnpm typecheck` clean; `vitest` 1215 passed / 33 skipped (63 test files passed, 1 skipped); `pnpm build` succeeded; `pnpm check` succeeded.

## [0.3.7] — 2026-12-15

### Changed

- Align with DeepSeek Harness 0.3.0-rc.2: every `@deepseek-ai/dsh-*` peer dependency and `engines.dsh` move from `^0.3.0-rc.1` to `^0.3.0-rc.2`; the Windows port behaviour is unchanged.

### Verified

- `pnpm typecheck` clean; `vitest` 1214 passed / 33 skipped; devDependencies stay pinned at `0.2.1-alpha.2`.

## [0.3.6] — 2026-12-13

### Changed

- Align with DeepSeek Harness 0.3.0-rc.1: every `@deepseek-ai/dsh-*` peer dependency moves from `^0.2.2-rc.5` to `^0.3.0-rc.1` and `engines.dsh` to `^0.3.0-rc.1`; the Windows port behaviour is unchanged.

## [0.3.5] — 2026-11-19

### Changed

- Align with DeepSeek Harness 0.2.2-rc.5: every `@deepseek-ai/dsh-*` peer dependency moves from `^0.2.2-rc.3` to `^0.2.2-rc.5` and `engines.dsh` to `>=0.2.2-rc.5`; Windows port behaviour is unchanged.
- `package.json` version is 0.3.5; the panel and the tools read the same manifest version.

### Verified

- `pnpm typecheck` clean; `vitest` 1214 passed / 33 skipped; `pnpm build` succeeded.

## [0.3.4] — 2026-11-15

### Changed

- Align with DeepSeek Harness 0.2.2-rc.3: every `@deepseek-ai/dsh-*` peer dependency moves from `^0.2.2-rc.1` to `^0.2.2-rc.3` and `engines.dsh` to `>=0.2.2-rc.3`; Windows port behaviour is unchanged.
- `package.json` version is 0.3.4; the panel and the tools read the same manifest version.

### Verified

- `pnpm typecheck` clean; `vitest`: 1214 passed, 33 skipped; GitHub Actions `ubuntu-latest` and `windows-latest` green.

## [0.3.3] — 2026-11-12

### Added

- **Cluster model route.** `tools/cluster.mjs` renders each instance profile's DSH default model from the cluster config: an instance, or the cluster's `defaults`, may carry a `model` object with `provider`, `model`, optional `reasoningEffort`, and — to declare a custom `llm-pi-ai` provider — `baseURL`, `api`, `headers`, `apiKeyEnv`, `contextWindow`, `reasoningEfforts` and `compat`. A self-deployed OpenAI-compatible endpoint can therefore serve a whole cluster, while a cluster file without a `model` object keeps rendering the previous DeepSeek Desktop account route (`deepseek-account` / `deepseek-flash` / `reasoningEffort: max`). `setup`, `doctor` and `list` print each instance's route; the field rules and an example are in `tools/README.md`.
- `tools/profile-template.yml` gained the model placeholders and the rendered `llm-pi-ai` providers block; a custom route keeps the OpenCode Go fallback declaration.

### Changed

- A configured Eval or Executor role model that no longer resolves no longer fails plugin startup. The affected Sessions fall back to the profile's default model, and the `models` health entry (plus a warning log) names the setting to repair; an unset role model still inherits the default, and settings saves still validate a model before storing it.
- `docs/006-deployment.md` documents the cluster model route and the `models` health entry's fallback; `docs/007-architecture.md`, `SETUP.md`, `WINDOWS.md`/`WINDOWS.zh.md` and `tools/README.md` are updated to match.

### Fixed

- **Cross-platform CI.** `tests/worker-shells.spec.ts` picked the `PATH` separator with a `;`-first heuristic, so the Linux runner compared the whole `PATH` string against `workerBin` and failed; the assertion now selects the separator by platform. `ubuntu-latest` and `windows-latest` both pass.

### Verified

- `vitest`: 1214 passed, 33 skipped (63 test files pass, `tests/service-script.spec.ts` is skipped on this platform), including 9 new tests: the cluster model route's rendering and validation, the shipped profile template's rendered route, and the role-model startup fallback.
- Cross-platform CI (`ubuntu-latest` + `windows-latest`): green; the Linux runner reports 1239 passed / 7 skipped (Windows-only tests skipped).

## [0.3.2] — 2026-11-06

### Fixed

- **DSH 0.2.2 compatibility.** `SessionController.inspect()` was removed upstream; the transcript resource route now reads a passive event page through `sessionController.events({address, maxMessages})` and maps `records[].event`.

### Changed

- `peerDependencies`: dropped the removed `@deepseek-ai/dsh-client-ui-slots` package, moved `@deepseek-ai/cordis` to `~4.1.0`, `@deepseek-ai/schemastery` to `3.19.0` and every `@deepseek-ai/dsh-*` peer to `^0.2.2-rc.1`.
- `engines.dsh` is now `>=0.2.2-rc.1`.

### Verified

- `vitest`: 1188 passed, 2 known Windows-only environment-restore failures (they fail on the untouched baseline too).
