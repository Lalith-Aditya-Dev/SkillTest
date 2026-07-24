# Result schema

Version 1 results contain `schemaVersion`, run identity and timestamps, overall status, attempts, assertion results, artifact paths, cache state, and per-test/agent repeatability metrics. The authoritative machine-readable definition is `schemas/result.schema.json`. Additive compatible fields may be introduced within version 1; breaking changes require a new schema version.
