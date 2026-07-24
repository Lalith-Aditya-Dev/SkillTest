# Security model

Configuration, fixtures, skill text, agent output, and pull-request content are untrusted. The selected local CLI, Docker daemon, image, and SkillTest installation are trusted.

Docker execution uses a non-root identity, read-only root, a single disposable writable workspace, no network by default, dropped capabilities, no-new-privileges, and CPU, memory, process, and time limits. The Docker socket and host home are never mounted because either would undermine isolation. Only named environment variables cross the boundary. Sensitive names and bearer values are redacted before persistence.

Docker shares a kernel on Linux and is not a hardened virtual-machine boundary. A compromised Docker daemon or kernel defeats these controls. Fork pull requests are untrusted and the action refuses credentialed execution; `pull_request_target` is unsafe for running fork code. Artifact consumers should still treat output as untrusted.
