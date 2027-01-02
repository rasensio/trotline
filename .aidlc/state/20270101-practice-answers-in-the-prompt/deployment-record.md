# Deployment record: no answers of a practice incident in the agent's prompt

## Release plan

### What is released

- **The agent's prompt has new examples.** The three report formats in `workflow/schemas/` used accounts, addresses and a gap of the practice incident `sample-incident`. They now tell a made-up story that is in no practice incident.
- **Two new instructions.** The report writes accounts and operations as the source writes them. For each kind of log, it says which resources the log does not cover.
- **A test** that compares the prompt with every answer key, the evidence and the mapping packs: `tools/src/__tests__/prompt-examples.test.ts`.
- **The prompt of the published runs,** stored as `evaluation/runs/prompt-f6a7ce7.md`. The pages about the runs say which prompt the runs had.
- **Knowledge entries:** three decisions and one module, in `.aidlc/knowledge/`.

The evidence, the answer keys, the scorer, the published reports and scores, the code of the tools and the stored answers in `evaluation/reference-results/` do not change, so no stored answer needs approval. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main` and run `npm run build`. The agent uses the new prompt from its next start.

### Before the merge, a person answers one question

**Should the example in the advice for AWS change too?** (`requirements-questions.md`, question 1, and `unattended-stops.md`, entry 6.) The tool `list_sources` gives the agent a page of advice, `workflow/guidance/aws.md`. It has the example "S3 data events not enabled on 3 of 5 buckets", and `sample-incident` has just this kind of gap.

- **A. Leave it, and say so (recommended, and built).** The page about the runs names the hint. The second runs still get it, unless it is changed before them.
- **B. Change it in this work.** One sentence changes, and with it two stored answers of `list_sources`, which Rodrigo approves. The second runs start without the hint.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main` by a merge. When this plan was written, `origin/main` was at `3a3c0f6b`, and the branch started at `896b7cd7`. **The merge has one conflict,** in `evaluation/README.md`, "Adding a scenario", because the review added step 7 there. Keep both sides: step 6 as it is on `main`, with its sentence about link words, and then step 7 of this branch. Before the review, the two merged in a trial without a conflict and with all tests passing. After the real merge, run `npm ci`, `npm run build`, `npm test` and `npm audit` again.
2. Open the pull request from `feat/20270101-practice-answers-in-the-prompt` to `main`, with the text below.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux.
4. Wait for the answer to the question. With B, make the change and review it before the merge.
5. Merge with a merge commit, as for the other instances.
6. At the close-out, run `aidlc spec fold 20270101-practice-answers-in-the-prompt` and commit the result on `main`. It adds three requirements to `agent-instructions`.

**The merge can start later work.** `20270102-two-names-in-the-prompt` depends on this item, and `20270102-second-evaluation-runs` depends on both. The second runs cost about 20 USD at list price, so the question is best answered before them.

### Text for the pull request

> The examples in the agent's prompt came from a practice incident that the agent is tested with. So it saw some of the answers before the test. The examples now tell a made-up story, and a test fails when the prompt shares an account, an address or another indicator with an answer key.
>
> The prompt also has two new instructions: write accounts and operations as the source writes them, and say for each kind of log which resources it does not cover.
>
> **Results from before and after this change cannot be compared as if only chance differed.** The published runs used the old prompt, which is stored as `evaluation/runs/prompt-f6a7ce7.md`. No new run was made, so nobody knows yet whether the agent does better.
>
> **Before the merge, a person answers one question:** should the example in the advice for AWS change too? It names the same kind of gap as the practice incident. Leaving it is recommended and built. See `requirements-questions.md`, question 1.
>
> The evidence, the answer keys, the scorer, the published scores and the stored answers do not change.

### Known after the release

- **Nobody has measured the effect.** Only new runs can show whether the agent finds more.
- **A later pass on `sample-incident` is weaker proof.** The instruction about what each log covers was written after the runs had missed this kind of gap.
- **The advice for AWS still has the hint,** unless the answer is B.
- **The examples name operations of AWS.** The agent could look for them in a case of another vendor. They stand only in examples, in a list with at most 10 entries.
- **Two addresses of the examples resemble harmless ones of the incidents** (code-review F14). The unknown address is in the IPv6 range for documentation, `2001:db8::/32`, like the home of a harmless person in Larkfield. The address of `site-release` is a private one that ends in `.15`, like that of a harmless service user in Northgate. No answer is given away.
- **The check of networks is a simple one** (code-review F15). It compares the first three parts of an address, and not the whole office network `10.24.0.0/16`.
- **A test cannot tell whether two stories are alike.** A new practice incident has to be read beside the examples, and `evaluation/README.md`, "Adding a scenario", says so.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. Prompt, formats, tests and documents go back together, and the agent gets the old examples again. If the spec was already folded, revert that commit too. Runs made with the new prompt would then need a stored copy of it. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- On `main`, `grep -cE 'ci-deploy-svc|backup-monitor-svc|198\.51\.100\.4[24]' adapters/claude-code/prompt.md` prints 0.
- On `main`, `git hash-object evaluation/runs/prompt-f6a7ce7.md` prints `c7ee11406f9c094cd8a9463afe1ad24988e94d18`.

There is nothing else to monitor: the agent runs only on the computer of the person who starts it.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS | pass, 5,640 tests in 135 files, `test-results.md`; see `code-review.md` for the final code |
| Build and tests, Linux | not run; "Build and test" on the pull request runs them |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Questions to a person | one open, see above |
| Deferred tasks | none in `tasks.md` |

## Docs

- **Updated during implementation:** `docs/workflow-safeguards.md`, `evaluation/README.md` and `evaluation/runs/README.md`.
- **Updated in review:** `evaluation/README.md`, `workflow/README.md`, `docs/ARCHITECTURE.md` and `README.md`.
- **Release blog post:** none. This project does not write them.
- **System diagram:** none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
