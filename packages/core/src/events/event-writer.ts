import { randomUUID } from "node:crypto";
import { mkdir, appendFile } from "node:fs/promises";
import { dirname } from "node:path";
import type { ExecutionEvent } from "../types/index.js";
import { redactValue } from "../security/redaction.js";

export class EventWriter {
  #sequence = 0;
  constructor(readonly path: string, readonly runId: string, readonly attemptId: string) {}
  async write(type: string, payload: unknown): Promise<ExecutionEvent> {
    const event: ExecutionEvent = Object.freeze({
      schemaVersion: 1, eventId: randomUUID(), runId: this.runId, attemptId: this.attemptId,
      timestamp: new Date().toISOString(), type, sequence: ++this.#sequence, payload: redactValue(payload)
    });
    await mkdir(dirname(this.path), { recursive: true });
    await appendFile(this.path, `${JSON.stringify(event)}\n`, { encoding: "utf8", mode: 0o600 });
    return event;
  }
  get sequence(): number { return this.#sequence; }
}
