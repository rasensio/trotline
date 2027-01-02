# Requirements: no answers of a practice incident in the agent's prompt

Source: `roadmap-item.md`.

The agent's prompt is built from files in `workflow/`. Four of them show how a report has to look, and three of these have an example. The examples were taken from `evidence/sample-incident`, one of the incidents that the agent is tested with. An "answer key" in `evaluation/answer-keys/` lists what a good report on an incident has to find.

## What happens today

Read in this branch at `896b7cd7`, which is `main`. Each statement of the roadmap item was checked.

- **The examples have four indicators of `sample-incident`:** `ci-deploy-svc`, `backup-monitor-svc`, `198.51.100.42` and `198.51.100.44` (`workflow/schemas/indicator-matrix.md:35`, `technique-coverage.md:44-46`, `timeline.md:43-47`). The prompt was compared with the indicators of all five keys: it has no other one.
- **The prompt is built from these files** (`adapters/claude-code/compose-prompt.sh:17-30`). It is unchanged since commit `f6a7ce7`, which the published runs used.
- **One example rules lateral movement out** because only denied attempts to use a role were found, and another names the critical gap of the incident (`technique-coverage.md`, the last two rows of "Example"). The key expects lateral movement as confirmed.
- **Two formats excuse their own example:** "The operations are in plain words here. A real report gives each one as the source names it." This is in `technique-coverage.md` and in `timeline.md`. The roadmap item mentions only the first.
- **The instructions name no kind of log whose coverage has to be checked in parts.** Phase 4 in `workflow/system-prompt.md` asks for visibility gaps, with "logging of data access not turned on" as one kind.
- **A test forbids the names of operations that only one vendor has** in all these files (`tools/src/__tests__/neutral-workflow.test.ts:56-58`). It has a list of approved examples, with room for 10, which is empty (`:31`).
- **The advice for AWS has the same gap as an example, outside the prompt.** `workflow/guidance/aws.md:19` says: "S3 data events not enabled on 3 of 5 buckets". The agent gets this text in the answer of `list_sources`. The roadmap item and the page about the runs do not mention it. See "Open decision".

## User stories

- As a security lead who reads the published results, I want the agent's prompt to hold no answer of a practice incident, so that a pass means that the agent found the answers itself.
- As an incident analyst, I want the report to name accounts and operations as the log writes them, so that I can search for them.
- As an incident analyst, I want the report to say which resources a log does not cover, so that I do not take silence for proof.

## Acceptance criteria

### The examples

- AC-1: A test compares `adapters/claude-code/prompt.md` with every file in `evaluation/answer-keys/`, and fails for each indicator that is in both, naming the indicator and the key. It finds new keys by itself.
  - Indicators are the values in `iocs`, the innocent users, and the names in required links.
  - Whole values count, in any letter case. For an operation with its service, such as `ssm:SendCommand`, the operation alone counts too.
  - The test is shown to fail for the prompt of commit `f6a7ce7`, with the four indicators above.
- AC-2: No example tells the course of a practice incident or names one of its gaps. Each example is read beside the five keys and the README of each incident in `evidence/`. A test checks the parts that can be compared:
  - No account, address or resource name of an example is in a file under `evidence/`.
  - No example has a gap word (`keywords`) of a key.
  - No row with the status CONFIRMED has a technique ID together with a word that a key accepts as evidence for that technique.
- AC-4: Every row with the status CONFIRMED in the example of `workflow/schemas/technique-coverage.md` names each operation exactly as a source writes it, beside its technique ID. The sentence that the example uses plain words is gone. A test in `tools/src/__tests__/` takes each operation and the technique ID of its row, and fails when no mapping pack in `catalog/packs/` links them.
- AC-8: The example of `workflow/schemas/timeline.md` names its operations as a source writes them too, and its sentence about plain words is gone. The same test checks that each operation is in a mapping pack.

### The instructions

- AC-5: The report formats say to write accounts and operations as the source writes them, such as `first.last` and not only "First Last". They say it at least once for each table that names them: the indicator matrix, the technique coverage and the timeline. A test fails when one of them no longer does.
- AC-6: The instructions ask, for each kind of log, which resources it covers and which it does not, and to write each uncovered one as a visibility gap. They say it in general, and name no resource, log or gap of a practice incident. A test fails when this instruction is gone. `docs/workflow-safeguards.md` has an entry for it.

### The documents

- AC-3: `evaluation/runs/README.md` still says what the prompt of the published runs had. The test that compares the page with the prompt (`evaluation/__tests__/published-runs-docs.test.ts`, "code-review F4") uses the prompt of commit `f6a7ce7`, and works in a copy without Git history.
- AC-7: `evaluation/runs/README.md` and the three stored AWS reports are read for the reason why all three missed that object access is logged for some buckets only. `design.md` says what was found, or that they do not show it.
- AC-9: The pages say which statements are about the prompt of the published runs and which about the prompt of today. Each file under "Files that describe the examples" is read in full.

### Unchanged behaviour

- AC-10: The files under `evidence/`, `evaluation/answer-keys/`, `evaluation/runs/*/`, `evaluation/samples/` and `evaluation/reference-results/`, the scorer and the published scores do not change.
- AC-11: The prompt still names no vendor outside the approved list, which has at most 10 entries, each an example and never a rule. The headers of the tables, the allowed status words and the existing safeguards stay.
- AC-12: The example of the timeline still has an event that turns off or removes logging, with the tactic Defense Impairment.

AC-1 to AC-7 have the numbers of the roadmap item. AC-8 applies AC-4 to the second file with the same sentence. AC-9 to AC-12 keep the pages true and the rest as it is. `unattended-stops.md`, entries 3 to 5, explains how the item was read.

## Files that describe the examples

| File | What happens to it |
|---|---|
| `workflow/schemas/indicator-matrix.md`, `technique-coverage.md`, `timeline.md` | Change: examples and instructions (AC-1, AC-2, AC-4 to AC-6, AC-8) |
| `workflow/schemas/triage-report.md`, `workflow/communication-guidelines.md`, `adapters/claude-code/prompt-preamble.md` | Read for examples and for text that no longer fits. Change only for AC-5 or AC-6 |
| `workflow/system-prompt.md` | Changes for AC-6 |
| `adapters/claude-code/prompt.md` | Generated from the seven files above with `compose-prompt.sh` |
| `docs/workflow-safeguards.md` | Changes: a new entry for AC-6, and each entry whose words move |
| `evaluation/runs/README.md` | Changes: "What the agent can see" and "Why techniques earned nothing" speak of the examples as they are today |
| `evaluation/README.md` | Changes: "What these numbers cannot show" says that the examples use accounts of the AWS incident |
| `evaluation/__tests__/published-runs-docs.test.ts` | Changes: AC-3, and the wording that it holds |
| `tools/src/__tests__/neutral-workflow.test.ts` | Changes: the approved list gets the operations of the examples |
| `tools/src/__tests__/current-tactics.test.ts` | Changes: it looks for the words "Turn off audit logging" (AC-12) |
| `workflow/README.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/product/prd.md`, `docs/product/manual.html` | Read for statements that the change makes untrue |
| `.aidlc/knowledge/modules/generated-prompts.yaml`, `neutral-names-checks.yaml`, `recorded-evaluation-runs.yaml` | Read. Change only if untrue |
| `.aidlc/specs/agent-instructions.md`, `.aidlc/specs/evaluation.md` | No present requirement becomes untrue. The first gets three new ones, below |
| `workflow/guidance/aws.md` | Stays. See "Open decision" |

## Non-functional requirements

- **Security:** examples use only made-up accounts and addresses from the ranges reserved for documentation, and no secret. No rule on secrets, scopes or hostile log text becomes weaker (AC-11). No permission or credential changes.
- **Comparability:** results from before and after this change cannot be compared as if only chance differed. The pages say which prompt the published runs had (AC-3).
- **Cost:** tests run no model and use no network.
- **Performance, accessibility and compatibility:** not affected.

## Out of scope

- New runs, which are `20270102-second-evaluation-runs`.
- Changing the evidence, the answer keys or the scorer.
- The sentence on one search by `actor`, which is `20270102-two-names-in-the-prompt`.
- Making technique IDs differ from those in the keys. They are public and few (`roadmap-item.md`, "Challenge").

## Risks

- **The names of operations in an example can send the agent to look for them in a case of another vendor.** The workflow was made neutral for this reason. The approved list keeps them few and in examples only (AC-11).
- **The instruction of AC-6 is written because of a gap that the runs missed.** It helps with exactly this kind of gap, so a later pass on the same incident is weaker proof. `20270102-second-evaluation-runs`, "Challenge", says so already.
- **A test cannot tell whether two stories are alike.** AC-2 adds comparisons, and the review reads the rest.
- **Better examples may not change what the agent writes.** Only new runs can show it.

## Open decision

One, in `requirements-questions.md`: whether the example in the advice for AWS changes too. The recommended option, to leave it here and say so on the page about the runs, was taken without a person, and the pull request waits for the answer. Under this option, `evaluation/runs/README.md` also says that the published runs got this text and that it is still there (AC-9).

## Spec delta

### ADDED agent-instructions: Show no answer of a practice incident

The examples in the report formats use accounts, addresses and events that are in no practice incident. `npm test` compares the generated prompt with every answer key in `evaluation/answer-keys/`, and fails when an indicator, an innocent user or a name of a required link is in both. It also fails when an example has a gap word of a key, or gives a technique evidence that a key accepts for it, in any status. Technique IDs alone may be the same.

### ADDED agent-instructions: Write names as the source writes them

The formats of the indicator matrix, the technique coverage and the timeline say to write accounts and operations as the source writes them, and their examples do so. `npm test` fails when one of the three formats no longer says it, when an operation in the examples is in no mapping pack, or when no pack links a confirmed operation to the technique in its row.

### ADDED agent-instructions: Say what each log does not cover

The agent's instructions ask, for each kind of log, which resources it covers and which it does not. Each resource that is not covered is reported as a visibility gap. `npm test` fails when this instruction is gone.
