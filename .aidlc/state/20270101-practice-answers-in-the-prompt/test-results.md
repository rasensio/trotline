# Test results: no answers of a practice incident in the agent's prompt

All tests pass, and no bug was found. No test calls a model or uses the network.

## What was tested

| Criteria | Where | What it shows |
|---|---|---|
| AC-1 | `tools/src/__tests__/prompt-examples.test.ts` | The prompt shares no indicator with any key. Every indicator of every key is seen when it is added. The prompt of the published runs fails with four |
| AC-2 | the same file | The examples share no name or address with the evidence, no gap word and no evidence of a confirmed technique. Each check fails for the old prompt or a changed row |
| AC-3 | `evaluation/__tests__/published-runs-docs.test.ts` | The page is compared with the stored prompt, which has the Git ID of the file at `f6a7ce7` |
| AC-4, AC-8 | `prompt-examples.test.ts` | Each operation is in a mapping pack, which links it to the technique of its row. Five changed rows fail |
| AC-5 | the same file | Each of the three formats asks for names as the source writes them |
| AC-6 | the same file, `workflow-safeguards.test.ts` | Phase 4 has the step, which names no gap word and nothing from the evidence. The list of safeguards has its entry |
| AC-7, AC-9 | `published-runs-docs.test.ts` | The pages tell the prompt of the runs from today's, and the counted buckets match the evidence |
| AC-10 | `published-runs.test.ts` | Each stored report gets its stored score again |
| AC-11 | `neutral-workflow.test.ts`, `prompt-examples.test.ts` | No vendor wording outside at most 10 approved texts, and the same table headers and status words as before |
| AC-12 | `current-tactics.test.ts` | One row of the timeline removes or turns off logging, with the tactic Defense Impairment |

## Added in this phase

- Tests and test names for AC-10, AC-11 and AC-12, which hold what does not change.
- A stricter test for AC-6: the new step names nothing that the evidence has.

## Results

| Check | Result |
|---|---|
| Build | passed |
| All tests, on this branch | 135 files, 5,640 tests passed |
| All tests, on this branch merged with `origin/main` at `3a3c0f6b` | no conflict; 135 files, 5,855 tests passed |
| The AC-10 and AC-12 tests on the code from before the change (`896b7cd7`) | passed, 13 tests |
| `npm audit` | 0 vulnerabilities; no package changed |

The config sets no `verify` command, so there is no receipt and no baseline run.

## Security

The change adds no input, sign-in, file path or command that takes a value from outside. So there are no new tests with hostile input. No safeguard lost a word (`workflow-safeguards.test.ts`).

## Coverage by hand

```ac-coverage
AC-9: each file of the table in requirements.md was read in full during implementation, see code-complete.md, "Files read in full"
AC-10: `git diff` from 896b7cd7 shows no difference in the evidence, answer keys, run folders, samples, stored answers, scorer, catalog or code of the tools
```

## What the tests cannot show

- Whether two stories are alike. The review reads the examples beside the incidents.
- A single word without a dot or a hyphen, used as a name in an example, is not compared with the evidence. Today's examples have no such name.
- Whether the agent now finds more. Only new runs can show it.

Question 1 in `requirements-questions.md`, on the example in the advice for AWS, still waits for a person.

No system diagram changed: the instance has a deployment phase and drew none.
