# Configuration

`version` must be `1`. `defaults` may define `sandbox`, `timeout`, `repeat`, `concurrency`, workspace, and permissions. `agents.<name>` requires a known `adapter` and may set `model`. Each `tests[]` item requires a unique `name`, file `skill`, non-empty `task`, one or more agents, and assertions. Optional properties are `description`, fixture repository, repeat, timeout (`500ms`, `30s`, `5m`), tags, permissions, nondeterministic, and explicit unsupported-capability skipping.

All paths resolve beneath the configuration directory. Traversal and escaping symlinks are rejected. Loading YAML never executes code.
