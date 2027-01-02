# Questions: requirements for the incident that crosses two sources

## 1. When does a person read the answer key?

**What it is.** The answer key is a file that says what a good investigation of the practice incident finds: who the attacker is, which two names belong to the same person, who only looks suspicious, and what the logs cannot show. For example, it can say "this Okta user and this AWS session are one person, because both used the same address within a minute", and a report that does not say so fails.

**Why it matters.** An AI writes the incident, and the same kind of AI later solves it. If the key is wrong, or the link is too easy to see, a pass says less than it seems to.

**What the repo already says.** The same question was asked for the incident with no AWS data, and option A was taken: Rodrigo read a summary of that key before its merge (`.aidlc/state/20261227-non-aws-incident/unattended-stops.md`, entry 4). That answer was for that incident only. The roadmap item names "making the link between accounts too obvious" as the main risk (`roadmap-item.md`, "Cost and risk").

**Options**

- **A. Before this pull request is merged (recommended).** The pull request waits until a person has read the key. A mistake is corrected before anything uses it.
- **B. After the merge, before an agent is tested on it.** The pull request does not wait. Somebody has to remember the check.
- **C. Nobody reads it.** Nothing waits. Results on this incident then have to say that no person checked the key.

**Recommendation:** A. It is the only option where nothing can start too early, and it is what was done for the incident before.

**If you say nothing:** the work is built with A, and the pull request waits for you.

[Answer]: A. Before this pull request is merged (unattended default)
