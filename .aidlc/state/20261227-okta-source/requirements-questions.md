# Questions: requirements for Okta System Log exports

## 1. May the stored answers of `list_sources` change?

**What it is.** The repository stores what each tool answers for the sample bundles, in `evaluation/reference-results/`. A test fails when an answer changes. `list_sources` names every source that the server knows, also those that a bundle does not have. So with Okta added, its stored answers get one more entry: `{ "source": "okta", "state": "absent" }`.

**Why it matters.** Changed stored answers are approved by a person before they are merged. An unnoticed change could hide a fault in the answers about AWS.

**What the repo already says.**

- `.aidlc/specs/evidence-access.md`, "List the sources and their gaps": the tool returns an entry for each source, and its state can be absent.
- `tools/src/__tests__/list-sources.test.ts:139`: the last source that was added, `ocsf`, is listed as `absent` in the same way.

**Options**

- **A. Accept the new entry (recommended).** Every stored `list_sources` answer gets the entry for `okta`, and no other stored answer changes. The agent sees that there is no Okta evidence, which is a gap that it should know.
- **B. Leave out a source that is absent and that only a manifest can name.** The stored answers would lose the entry for `ocsf` instead, and the agent would no longer see that such a source is missing. This changes a tool, which this item must not do.

**Recommendation:** A. It follows the current spec and changes no tool.

**If you say nothing:** the work is built with A, and the pull request waits for your answer.

[Answer]: A. Accept the new entry (unattended default)

Rodrigo Asensio kept this on 2027-01-01 in the autopilot watcher (`unattended-stops.md`, entry 6).
