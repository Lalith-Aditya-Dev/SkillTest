export type ExitCode = 1 | 2 | 3 | 4 | 5;
export class SkillTestError extends Error {
  constructor(message: string, readonly code: string, readonly exitCode: ExitCode, readonly details?: unknown) {
    super(message); this.name = new.target.name;
  }
  toJSON(): object { return { error: { code: this.code, message: this.message, details: this.details } }; }
}
export class ConfigurationError extends SkillTestError { constructor(m: string, d?: unknown) { super(m, "CONFIGURATION_ERROR", 2, d); } }
export class ValidationError extends SkillTestError { constructor(m: string, d?: unknown) { super(m, "VALIDATION_ERROR", 2, d); } }
export class AdapterUnavailableError extends SkillTestError { constructor(m: string, d?: unknown) { super(m, "ADAPTER_UNAVAILABLE", 4, d); } }
export class CapabilityError extends SkillTestError { constructor(m: string, d?: unknown) { super(m, "CAPABILITY_ERROR", 2, d); } }
export class SandboxError extends SkillTestError { constructor(m: string, d?: unknown) { super(m, "SANDBOX_ERROR", 3, d); } }
export class TimeoutError extends SkillTestError { constructor(m: string, d?: unknown) { super(m, "TIMEOUT", 3, d); } }
export class AssertionExecutionError extends SkillTestError { constructor(m: string, d?: unknown) { super(m, "ASSERTION_ERROR", 1, d); } }
export class SecurityViolationError extends SkillTestError { constructor(m: string, d?: unknown) { super(m, "SECURITY_VIOLATION", 3, d); } }
export class InternalError extends SkillTestError { constructor(m: string, d?: unknown) { super(m, "INTERNAL_ERROR", 5, d); } }
