# Adapters

Adapters detect the executable with a version command before execution and fail closed when absent or incompatible. Claude Code uses `claude --print`; Codex uses `codex exec`; Gemini uses `gemini --prompt`; OpenCode uses `opencode run` and requires explicit provider/model selection. Executable paths are configurable through constructors.

Provider authentication remains provider-managed; SkillTest does not read credential files. Only explicitly allow-listed environment variables may enter the sandbox. Native observation differs, so adapters expose only capabilities they actually observe; sandbox-derived evidence is identified as such. Provider CLI behavior can change independently of SkillTest.
