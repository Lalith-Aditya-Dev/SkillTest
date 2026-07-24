# Assertions

Built-ins are `command-exits`, `file-exists`, `file-not-exists`, `file-contains`, `file-not-contains`, `forbidden-pattern`, `json-schema`, `diff-size`, `changed-files`, `unchanged-file`, `no-forbidden-command`, `no-network-request`, `no-permission-denial`, `duration-under`, and `cost-under`.

File assertions use the final disposable workspace; observation assertions use structured adapter or sandbox events; duration and cost use attempt metadata. Command assertions execute argument arrays inside the sandbox with timeout and output limits. Every result is pass, fail, skip, or error with expected and actual evidence. Unavailable required evidence fails validation unless explicit skipping is configured.
