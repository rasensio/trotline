# Questions: requirements

## 1. Should the example in the advice for AWS change too?

**What it is.** When a case has AWS logs, the tool `list_sources` gives the agent a page of advice, `workflow/guidance/aws.md`. It explains, for example, that reads of stored files are logged only where somebody turned that on. It then shows how to report it: "S3 data events not enabled on 3 of 5 buckets". The practice incident `sample-incident` has just this gap: reads are logged for some buckets only. The same example is also in the agent's prompt, and this work removes it there.

**Why it matters.** The agent is tested again on `sample-incident` after this repair (`20270102-second-evaluation-runs`). If the sentence stays, the agent still gets a hint about the most important gap of that incident. In the first runs the hint did not help: all three reports missed the gap.

**What the repository says.**

- `roadmap-item.md`, "What success looks like", is about examples "in the prompt". The advice is not in the prompt.
- `workflow/guidance/aws.md:17-19` has the sentence. It is also in two stored answers of the tools, `evaluation/reference-results/demo-incident/list_sources/all.json` and `evaluation/reference-results/sample-incident/list_sources/all.json`. Changing it changes them, and Rodrigo approves changes to stored answers.
- `evaluation/runs/README.md`, "What the agent can see", does not mention the advice.

**Options**

- **A. Leave it, and say so (recommended).** The advice stays. The page about the runs says that the agent gets this hint. No stored answer changes. The second runs still have the hint, unless it is changed before them.
- **B. Change it in this work.** The advice says the same without "3 of 5 buckets". Two stored answers change and need approval. The second runs start without this hint.

**Recommendation:** A, because the roadmap item covers only the prompt, and B changes stored answers that a person has to approve. A is also easy to undo: B is one sentence and a new copy of two stored answers.

**If you say nothing:** A is built, and the pull request waits for an answer.

[Answer]: A. Leave it, and say so (unattended default)
