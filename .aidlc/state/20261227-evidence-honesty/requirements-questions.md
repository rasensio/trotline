# Requirements questions

## 1. How does the analyst open the original record behind an event?

**What it is.** Each event gets an ID, and giving that ID back returns the record exactly as the log wrote it. For example, the agent reports a `StopLogging` call, and the analyst asks to see the CloudTrail line behind it.

**Why it matters.** It decides whether the agent gets a ninth tool, and what the prompt and the documents say. If it is guessed wrong, the tool list changes again later.

**What the repo already says.** `roadmap-item.md`, acceptance criterion 1, asks for "a lookup by that ID" and names no tool. `docs/product/prd.md`, section 6, "Tools", plans one new tool, `list_sources`, and lists no lookup. `.aidlc/roadmap/backlog/20261227-compact-results.md`, acceptance criterion 1, accepts "one parameter or lookup". `adapters/claude-code/start.sh:65` already allows every tool of this server, so a new one changes no permission.

- **A. A new read-only tool, `get_original` (recommended).** One call with the ID returns the exact record, whichever log it came from. The agent sees nine tools instead of eight.
- **B. An `id` filter on each of the five search tools.** The list stays at eight tools. The analyst has to know which log an ID belongs to, and the answer is the whole event, not only the original.
- **C. No tool, only a function inside the server.** Nothing changes for the agent, but the analyst cannot use it, so the item's goal is not met.

**Why A:** it is the only option where an ID is enough. Removing it later deletes one tool and touches no other.

**If you say nothing:** A.

[Answer]: A. A new read-only tool, `get_original` (unattended default)

## 2. Do you approve the changes to the stored answers?

**What it is.** The repository stores what every tool answers for the two sample incidents, so that no answer changes unnoticed. This change alters most of those files on purpose. For example, an S3 record without an address shows `"remoteIp": "-"` today, and will show `"remoteIp": "not provided by source"`.

**Why it matters.** `evaluation/README.md`, "Reference results", says that every difference must be reviewed and approved before it is merged. Almost every file changes, so the approval is about the kinds of difference, and not each line.

**What the repo already says.** `roadmap-item.md`, acceptance criterion 4, allows differences that the mapping document lists. `docs/product/prd.md`, NOR-010, wants each one "listed and approved". No approval is recorded for this item.

The kinds of difference are:

1. Each event has an `id`.
2. A value that the log did not supply says `not provided by source`, instead of being empty or `-`.
3. An event with such a value also lists the names of those fields.
4. There are new files for `get_original`.

Counts, order, filter matches and group totals stay the same, and a comparison proves it (AC-16).

- **A. Approve these four kinds (recommended).** The change can merge once the comparison shows no other difference.
- **B. Approve the ID only.** The words and the list are left out of the answers. A missing address still looks like a real value, so acceptance criterion 2 of the item is not met.
- **C. Do not approve.** The change does not merge, and the stored answers stay as they are.

**Why A:** the item cannot be delivered without these differences, and nothing an analyst finds today is lost.

**If you say nothing:** the work is built as in A, and the pull request waits for your answer.

[Answer]: A. Approve these four kinds (unattended default)
