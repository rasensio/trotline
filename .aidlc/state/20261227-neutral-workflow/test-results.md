# Test results: an investigation workflow without vendor wording

## Test plan

Implementation added tests for the new behaviour. This phase traced each criterion to a test, added tests for those that had none of their own, and ran the three checks that `code-complete.md` listed as not done.

| Criteria | Tests (`tools/src/__tests__/`) |
|---|---|
| AC-1 to AC-3, AC-20 | `vendor-names.test.ts`, `neutral-workflow.test.ts`, `generated-prompts.test.ts` |
| AC-4 | `workflow-safeguards.test.ts`: the number of steps of each phase (new) |
| AC-5 to AC-7, AC-24 | `workflow-safeguards.test.ts` |
| AC-9 to AC-12 | `coverage-prompt.test.ts` |
| AC-13 to AC-19 | `guidance-for-sources.test.ts`, `coverage-prompt.test.ts`, `answer-size.test.ts` |
| AC-21 | `guidance-for-sources.test.ts` for the description; the documents were read in task T9 |
| AC-22 | `start-server.test.ts`, and the Docker check below |
| AC-23, AC-25, AC-26 | `unchanged-behaviour.test.ts` (new), `offline.test.ts`, `evaluation/__tests__/reference-results.test.ts`, `evaluation/__tests__/score.test.ts` |

`unchanged-behaviour.test.ts` also passes on the code at `0f959d2` (7 of 7), so its expected values are the old ones.

```ac-coverage
AC-8: no assertion of an existing safeguard test changed. `git diff 0f959d2 -- tools/src/__tests__ evaluation` shows, in existing files, only the vendor lists moved out of neutral-tools.test.ts, a new argument in ask.ts, a folder added in compiled-server.ts and new cases in start-server.test.ts.
```

## Results

| Run | Result |
|---|---|
| macOS, Node 24 | build passes; 2,627 tests in 73 files pass |
| Linux, Node 22.24.0, as a non-root user | build passes; 2,626 pass, 1 skipped (a test for macOS only) |
| `npm audit` | 0 vulnerabilities; no new package |
| Docker image (`demo` target), no network | `list_sources` returns the AWS guidance for all six sources, the same text as `workflow/guidance/aws.md` |

No bug was found, so no product code changed.

## A real Claude Code session

The testing agent ran this, not a person, with the laptop's Claude login (model `claude-opus-5-6`), on the synthetic `evidence/demo-incident` bundle. One run for each case, Phase 1 only.

| Check | Scope declared | No scope declared |
|---|---|---|
| `list_sources` is the first call | yes | yes |
| Coverage report with six sources and a list of gaps | yes | yes, in the blocked phase |
| The analysis waits for the scope | not applicable | yes, the phase is blocked and asks for the account |
| One phase, then stop | yes | yes |

One run of each does not show that a model always does this. No run reached Phase 2 or later, so no run shows the use of the AWS guidance in a search or in a ruled-out tactic.

## Coverage notes

- The tests read the wording of the prompt. Whether the new words mean less than the old ones is for the review phase to compare, entry by entry.
- Whether the agent investigates as well as before is not measured here. Stage 4 measures it.
- The living system diagram is left to the deployment phase, which this template has.
