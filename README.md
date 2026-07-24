# SkillTest

> SkillTest is pytest for AI-agent skills. Run the same task across Claude Code, Codex, Gemini CLI, and OpenCode, then test correctness, safety, cost, and repeatability.

```console
$ skilltest run --agent fake
create-file  fake  PASSED  42ms  assertions 3/3
Result: PASSED
```

## Why SkillTest exists

Agent demonstrations are anecdotes. SkillTest turns a task, skill, disposable fixture, sandbox policy, and assertions into a repeatable engineering test.

## Supported agents

Thin, non-interactive process adapters are included for Claude Code, Codex CLI, Gemini CLI, OpenCode, and a deterministic no-cost fake adapter. Provider CLIs and authentication are never bundled. CLI behavior can change independently of SkillTest.

## Installation

Node.js 24 and pnpm are required. Clone the repository, run `pnpm install --frozen-lockfile`, then `pnpm build`. Docker is required for production agent execution.

## Five-minute quick start

Run `skilltest init`, put a skill under `.skilltest/skills`, define a fixture and assertions in `skilltest.yaml`, then run `skilltest validate` and `skilltest run`. A credential-free example is available at `examples/file-generation`.

## Configuration

Version 1 YAML defines defaults, named agents, tests, fixture roots, permissions, repeat count, timeout, and assertions. See [configuration](docs/configuration.md).

## Assertions

Fifteen built-ins cover commands, files, patterns, schemas, diffs, observed commands/network/permission denials, duration, and cost. Missing evidence never silently passes. See [assertions](docs/assertions.md).

## Sandboxing

Docker is fail-closed, network-denied, capability-free, non-root, read-only-root, resource-limited, and receives only a disposable workspace plus explicitly allowed variables. The Docker socket and host home are never mounted.

## Repeatability score

This practical engineering metric combines final-outcome agreement (40%), assertion agreement (25%), changed-file Jaccard similarity (20%), command-sequence similarity (10%), and normalized duration stability (5%). Missing dimensions have their weights redistributed proportionally. It is not a claim of scientific certainty.

## Reports

Terminal, JSON, JSONL, JUnit, Markdown, and self-contained CSP-protected HTML reports are included.

## GitHub Actions

`packages/github-action/action.yml` supplies a Node 24 action. Credentialed execution is refused for fork pull requests. Use `pull_request`, read-only permissions, and artifact upload; never use `pull_request_target` for untrusted changes.

## Security model

SkillTest minimizes host exposure, redacts named secrets, validates paths, denies network by default, and records structured evidence. See [security](docs/security.md). Containers are not hardened virtual machines.

## Known limitations

Provider event fidelity differs; cost and usage are unavailable unless the CLI exposes sufficient data. Pattern matching uses bounded input rather than a full RE2 engine. Windows Docker uses Docker Desktop’s VM boundary.

## Roadmap

Future work includes additional explicitly configured sandbox providers, richer native provider events, and external adapter plugins.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). By participating you agree to the code of conduct.

## Licence

MIT. See [LICENSE](LICENSE).
