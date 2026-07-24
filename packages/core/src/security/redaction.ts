const SECRET_NAME = /(?:API_KEY|TOKEN|SECRET|PASSWORD|PRIVATE_KEY|AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY|ANTHROPIC_API_KEY|OPENAI_API_KEY|GEMINI_API_KEY)/i;
const ASSIGNMENT = new RegExp(`\\b([A-Z0-9_]*(?:API_KEY|TOKEN|SECRET|PASSWORD|PRIVATE_KEY|AWS_ACCESS_KEY_ID|AWS_SECRET_ACCESS_KEY)[A-Z0-9_]*)\\s*[=:]\\s*([^\\s,;"']+)`, "gi");
const BEARER = /\bBearer\s+[A-Za-z0-9._~+/-]+=*/gi;
export function isSecretName(name: string): boolean { return SECRET_NAME.test(name); }
export function redact(input: string): string {
  return input.replace(ASSIGNMENT, "$1=[REDACTED]").replace(BEARER, "Bearer [REDACTED]");
}
export function redactValue<T>(value: T): T {
  if (typeof value === "string") return redact(value) as T;
  if (Array.isArray(value)) return value.map(redactValue) as T;
  if (value && typeof value === "object") {
    const result: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) result[key] = isSecretName(key) ? "[REDACTED]" : redactValue(item);
    return result as T;
  }
  return value;
}
