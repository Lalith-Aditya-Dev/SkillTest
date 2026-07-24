import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { parseDocument } from "yaml";
import { ConfigurationError } from "../errors/index.js";
import { resolveInside } from "../security/paths.js";
import type { AssertionConfig, CompiledAgent, CompiledTest, ExecutionPlan } from "../types/index.js";

const ADAPTERS = new Set(["fake", "claude-code", "codex", "gemini-cli", "opencode"]);
const ASSERTIONS = new Set(["command-exits", "file-exists", "file-not-exists", "file-contains", "file-not-contains", "forbidden-pattern", "json-schema", "diff-size", "changed-files", "unchanged-file", "no-forbidden-command", "no-network-request", "no-permission-denial", "duration-under", "cost-under"]);
const SANDBOXES = new Set(["docker", "fake"]);
const DURATION = /^(\d+(?:\.\d+)?)(ms|s|m)$/;
export function parseDuration(value: unknown): number {
  if (typeof value === "number" && Number.isFinite(value) && value > 0) return value;
  if (typeof value !== "string") throw new ConfigurationError(`Invalid duration: ${String(value)}`);
  const match = DURATION.exec(value);
  if (!match) throw new ConfigurationError(`Invalid duration "${value}"; expected 500ms, 30s, or 5m`);
  const multiplier = match[2] === "ms" ? 1 : match[2] === "s" ? 1_000 : 60_000;
  return Number(match[1]) * multiplier;
}
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.entries(value).sort(([a], [b]) => a.localeCompare(b)).map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(",")}}`;
  return JSON.stringify(value);
}
export function fingerprint(value: unknown): string { return createHash("sha256").update(stable(value)).digest("hex"); }
function object(value: unknown, label: string): Record<string, any> {
  if (!value || typeof value !== "object" || Array.isArray(value)) throw new ConfigurationError(`${label} must be an object`);
  return value as Record<string, any>;
}
export async function compileConfig(configPath: string): Promise<ExecutionPlan> {
  let source: string;
  try { source = await readFile(configPath, "utf8"); } catch (error) { throw new ConfigurationError(`Cannot read ${configPath}`, error); }
  const document = parseDocument(source, { prettyErrors: true, strict: true });
  if (document.errors.length) throw new ConfigurationError(`${configPath}: ${document.errors[0]?.message}`);
  const raw = object(document.toJS(), "configuration");
  if (raw.version !== 1) throw new ConfigurationError(`${configPath}: version must be 1`);
  if (!Array.isArray(raw.tests) || raw.tests.length === 0) throw new ConfigurationError(`${configPath}: tests must be a non-empty array`);
  const root = dirname(resolve(configPath));
  const defaults = object(raw.defaults ?? {}, "defaults");
  const agentDefs = object(raw.agents ?? {}, "agents");
  const names = new Set<string>();
  const tests: CompiledTest[] = [];
  for (const [index, item] of raw.tests.entries()) {
    const test = object(item, `tests[${index}]`);
    if (typeof test.name !== "string" || !/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(test.name)) throw new ConfigurationError(`tests[${index}].name is invalid`);
    if (names.has(test.name)) throw new ConfigurationError(`Duplicate test name: ${test.name}`); names.add(test.name);
    if (typeof test.task !== "string" || !test.task.trim()) throw new ConfigurationError(`${test.name}: task is required`);
    const skillRaw = object(test.skill, `${test.name}.skill`);
    if (skillRaw.type !== "file" || typeof skillRaw.path !== "string") throw new ConfigurationError(`${test.name}: skill must be a file reference`);
    const skillPath = resolveInside(root, skillRaw.path);
    let content: string;
    try { content = await readFile(skillPath, "utf8"); } catch { throw new ConfigurationError(`${test.name}: skill file not found: ${skillRaw.path}`); }
    const requestedAgents = test.agents ?? Object.keys(agentDefs);
    if (!Array.isArray(requestedAgents) || !requestedAgents.length) throw new ConfigurationError(`${test.name}: at least one agent is required`);
    const agents: CompiledAgent[] = requestedAgents.map((name: unknown) => {
      if (typeof name !== "string") throw new ConfigurationError(`${test.name}: invalid agent name`);
      const def = object(agentDefs[name] ?? (name === "fake" ? { adapter: "fake", model: "deterministic" } : undefined), `agents.${name}`);
      if (!ADAPTERS.has(def.adapter)) throw new ConfigurationError(`${test.name}: unknown adapter ${String(def.adapter)}`);
      return Object.freeze({ name, adapter: def.adapter, model: String(def.model ?? "default") });
    });
    const assertions = (test.assertions ?? []) as AssertionConfig[];
    if (!Array.isArray(assertions)) throw new ConfigurationError(`${test.name}: assertions must be an array`);
    for (const [i, assertion] of assertions.entries()) {
      if (!assertion || !ASSERTIONS.has(assertion.type)) throw new ConfigurationError(`${test.name}: unknown assertion at index ${i}`);
      if ("pattern" in assertion && assertion.regex === true) {
        try { new RegExp(String(assertion.pattern), String(assertion.flags ?? "")); } catch { throw new ConfigurationError(`${test.name}: invalid regular expression in assertion ${i}`); }
      }
    }
    const sandbox = String(test.sandbox ?? defaults.sandbox ?? "docker");
    if (!SANDBOXES.has(sandbox)) throw new ConfigurationError(`${test.name}: unknown sandbox ${sandbox}`);
    const fixture = test.repository?.fixture ?? defaults.workspace?.source ?? ".";
    const repositoryRoot = resolveInside(root, fixture);
    const normalized = {
      name: test.name, description: test.description, task: test.task,
      skill: { type: "file" as const, path: skillPath, content }, repositoryRoot, agents,
      repeat: Number(test.repeat ?? defaults.repeat ?? 1), timeoutMs: parseDuration(test.timeout ?? defaults.timeout ?? "300s"),
      tags: Object.freeze([...(test.tags ?? [])].sort()), sandbox, assertions: Object.freeze(assertions.map((a) => Object.freeze({ ...a }))),
      permissions: Object.freeze({ ...(defaults.permissions ?? {}), ...(test.permissions ?? {}) }),
      nondeterministic: Boolean(test.nondeterministic), skipUnsupportedCapabilities: Boolean(test.skipUnsupportedCapabilities)
    };
    if (!Number.isInteger(normalized.repeat) || normalized.repeat < 1) throw new ConfigurationError(`${test.name}: repeat must be a positive integer`);
    tests.push(Object.freeze({ ...normalized, fingerprint: fingerprint(normalized) }));
  }
  return Object.freeze({ schemaVersion: 1, root, tests: Object.freeze(tests) });
}
