# Requirements questions

## 1. Which names change inside the answers of `evidence_search`?

**What it is.** A tool has filters, which the agent fills in, and an answer, which it reads. The filter for a person is renamed from `principal` to `actor`. Today the answer shows the same value as `"principal": "arn:aws:iam::444455556666:user/vendor.support"`, and the region as `awsRegion`. This question is about whether the answer changes its names too.

**Why it matters.** The answer now also holds records from other logs, which need common names. If filter and answer differ, the agent can use a name from the answer as a filter and be refused. If every name changes, the prompt, the documents and the tests change far more than this item asks.

**What the repo already says.** `roadmap-item.md`, criterion 2, covers "a tool name, description or filter", and does not mention answers. Its success says "No tool mentions a vendor". `list_findings` and `dns_search` already return `region` (`tools/src/types.ts`). The backlog item `20261227-compact-results` changes the form of the answers later.

- **A. Only the names that match a filter (recommended).** `principal`, `eventName`, `eventSource`, `sourceIPAddress` and `awsRegion` become `actor`, `operation`, `service`, `sourceIP` and `region`. Names such as `eventTime`, `userAgent` and `errorCode` stay.
- **B. None.** The agent filters by `actor` and reads `principal`. An event from another vendor would have a field `awsRegion`.
- **C. All of them, to the names of OCSF.** The answers are fully neutral, but every rule in the prompt that names a field is rewritten here, and again when the answers become shorter.

**Why A:** what the agent reads is what it can filter by, no returned field name holds a vendor's name, and rules such as the one about `errorCode` stay as they are.

**If you say nothing:** A.

[Answer]: A. Only the names that match a filter (unattended default)
