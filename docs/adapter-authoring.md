# Adapter authoring

Implement the public `AgentAdapter` interface in a separate MIT-compatible package. Detect executable and version, declare only observable capabilities, spawn with argument arrays, stream normalized events, redact persistence, implement cancellation, and return unavailable usage/cost rather than estimates. Contract-test with temporary stub executables; never require paid access in CI.
