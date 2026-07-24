export type Capability =
  | "structured-events" | "filesystem-observation" | "command-observation"
  | "network-observation" | "usage" | "cost" | "cancellation";

export interface AdapterDetectionResult {
  readonly available: boolean;
  readonly version?: string;
  readonly reason?: string;
}
export interface AdapterExecutionInput {
  readonly runId: string;
  readonly attemptId: string;
  readonly task: string;
  readonly skill: string;
  readonly workspacePath: string;
  readonly timeoutMs: number;
  readonly model?: string;
  readonly environment: Readonly<Record<string, string>>;
}
export interface AdapterEvent { readonly type: string; readonly payload: unknown }
export interface AgentAdapter {
  readonly id: string;
  readonly displayName: string;
  detect(): Promise<AdapterDetectionResult>;
  capabilities(): Promise<ReadonlySet<Capability>>;
  execute(input: AdapterExecutionInput): AsyncIterable<AdapterEvent>;
  cancel(runId: string): Promise<void>;
}
export interface SandboxCommand {
  readonly executable: string;
  readonly args: readonly string[];
  readonly cwd?: string;
  readonly timeoutMs: number;
  readonly maxOutputBytes: number;
  readonly environment?: Readonly<Record<string, string>>;
}
export interface CommandResult {
  readonly exitCode: number | null;
  readonly stdout: string;
  readonly stderr: string;
  readonly durationMs: number;
  readonly timedOut: boolean;
}
export interface SandboxSession {
  readonly id: string;
  readonly workspacePath: string;
  readonly imageDigest?: string;
  execute(command: SandboxCommand): Promise<CommandResult>;
  destroy(): Promise<void>;
}
export interface SandboxProvider {
  readonly id: string;
  detect(): Promise<{ available: boolean; reason?: string }>;
  create(context: RunContext): Promise<SandboxSession>;
}
export interface SkillReference { readonly type: "file"; readonly path: string; readonly content: string }
export interface CompiledAgent { readonly name: string; readonly adapter: string; readonly model: string }
export interface CompiledTest {
  readonly name: string; readonly description?: string; readonly task: string;
  readonly skill: SkillReference; readonly repositoryRoot: string;
  readonly agents: readonly CompiledAgent[]; readonly repeat: number; readonly timeoutMs: number;
  readonly tags: readonly string[]; readonly sandbox: string; readonly assertions: readonly AssertionConfig[];
  readonly permissions: Readonly<Record<string, unknown>>; readonly fingerprint: string;
  readonly nondeterministic: boolean; readonly skipUnsupportedCapabilities: boolean;
}
export interface ExecutionPlan { readonly schemaVersion: 1; readonly root: string; readonly tests: readonly CompiledTest[] }
export interface RunContext { readonly runId: string; readonly attemptId: string; readonly test: CompiledTest; readonly root: string }
export type AssertionStatus = "pass" | "fail" | "skip" | "error";
export interface AssertionResult {
  readonly type: string; readonly status: AssertionStatus; readonly explanation: string;
  readonly expected?: unknown; readonly actual?: unknown; readonly durationMs: number;
}
export interface Assertion {
  readonly type: string; readonly requiredCapabilities: ReadonlySet<Capability>;
  evaluate(context: AssertionContext, config: AssertionConfig): Promise<AssertionResult>;
}
export interface AssertionContext {
  readonly workspacePath: string; readonly events: readonly ExecutionEvent[];
  readonly durationMs: number; readonly costUsd?: number; readonly changedFiles: readonly string[];
  readonly initialHashes: Readonly<Record<string, string>>; readonly sandbox: SandboxSession;
}
export interface AssertionConfig { readonly type: string; readonly [key: string]: unknown }
export interface ExecutionEvent {
  readonly schemaVersion: 1; readonly eventId: string; readonly runId: string; readonly attemptId: string;
  readonly timestamp: string; readonly type: string; readonly sequence: number; readonly payload: unknown;
}
export interface AttemptResult {
  readonly runId: string; readonly attemptId: string; readonly testName: string; readonly agent: string;
  readonly status: "passed" | "failed" | "error" | "cancelled"; readonly durationMs: number;
  readonly costUsd?: number; readonly assertionResults: readonly AssertionResult[];
  readonly changedFiles: readonly string[]; readonly commands: readonly string[];
  readonly eventsPath: string; readonly cacheHit: boolean; readonly error?: string;
}
export interface RepeatabilityMetrics {
  readonly passRate: number; readonly assertionPassRate: number; readonly medianDurationMs: number;
  readonly durationVariance: number; readonly cost?: { min: number; max: number; mean: number };
  readonly changedFileSimilarity?: number; readonly commandSimilarity?: number;
  readonly outcomeEntropy: number; readonly score: number; readonly unavailable: readonly string[];
}
export interface RunResult {
  readonly schemaVersion: 1; readonly runId: string; readonly status: "passed" | "failed" | "error";
  readonly startedAt: string; readonly finishedAt: string; readonly attempts: readonly AttemptResult[];
  readonly metrics: Readonly<Record<string, RepeatabilityMetrics>>;
}
export interface Reporter { readonly id: string; report(result: RunResult, outputPath?: string): Promise<void> }
