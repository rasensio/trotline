# Spec fold — 20270101-secrets-after-markdown-names

Folded on 2027-01-01 from `.aidlc/state/20270101-secrets-after-markdown-names/requirements.md`.

## Operations

- MODIFIED evidence-access: Hide known secrets in every tool result — 4884f3af → bc2470d2

## Delta as written

## Spec delta

### MODIFIED evidence-access: Hide known secrets in every tool result
Base: 4884f3af

Every tool result, including original records and errors, has known kinds of secret replaced by a marker that names the kind: AWS secret keys and session tokens, signatures of presigned URLs, private keys, bearer tokens and basic sign-ins, passwords in URLs, named passwords and secrets, and GitHub and Slack tokens. A secret that is found by the name before `=` or `:` is also found when that name is in bold or in backticks, as in Markdown. A separate field counts what was hidden, and is left out when nothing was. Access key IDs, user names and addresses are kept, because they are evidence. Secrets of other formats are not found. The evidence files are not changed, and filters read the original values.
