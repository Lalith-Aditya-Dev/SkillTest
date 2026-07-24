# Architecture

The CLI compiles inert YAML into immutable tests, prepares disposable workspaces, asks a sandbox provider to create an isolation boundary, streams adapter events through the event writer, evaluates assertions against sandbox evidence, calculates metrics, and hands a stable result to reporters.

Trust boundaries exist at configuration parsing, fixture copying, container launch, agent process output, artifact extraction, and report rendering. Core owns contracts and policy; adapters own CLI translation; sandboxes own isolation; reporters own presentation. Contributors extend `AgentAdapter`, `SandboxProvider`, `Assertion`, or `Reporter` without vendor SDK coupling.
