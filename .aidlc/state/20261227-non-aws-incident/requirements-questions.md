# Questions: requirements for the incident with no AWS data

## 1. When does a person read the answer key?

**What it is.** The answer key is a file that says what a good investigation of the practice incident finds: who the attacker is, who only looks suspicious, and what the logs cannot show. For example, it says "this user is innocent, because they passed the second sign-in check", and a report that calls the user an attacker loses points.

**Why it matters.** An AI writes the incident, and the same kind of AI later solves it. If the key is wrong or the case is too easy, the published scores look better than the agent is. Nobody would notice from the scores alone.

**What the repo already says.**

- `roadmap-item.md`, "Challenge": "A person should read the key before the published runs." It does not say when.
- `.aidlc/roadmap/backlog/20261227-published-evaluation-runs.md`: that item depends on this one and is run by autopilot, so it can start soon after the merge.

**Options**

- **A. Before this pull request is merged (recommended).** The pull request waits until a person has read the key. A mistake is corrected before anything uses it.
- **B. After the merge, before the published runs.** The pull request does not wait. Somebody has to hold the item for the published runs by hand, or it starts with a key that nobody read.
- **C. Nobody reads it.** Nothing waits. The published results then have to say that no person checked the key.

**Recommendation:** A. It is the only option where nothing can start too early.

**If you say nothing:** the work is built with A, and the pull request waits for you.

[Answer]: A. Before this pull request is merged (unattended default)
