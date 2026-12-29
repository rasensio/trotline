# Test results: compact results that say what they leave out

Tested on 2026-12-29 on top of commit `a312afc`. No product code changed in this phase.

Added here: `tools/src/__tests__/compact-results-docs.test.ts` (9 tests), for the parts of AC-15 and AC-16 that no test checked: what the tool descriptions say, the table of changed answers, and the two documents on large results. Four other test files got a comment or a changed test name that writes out the criteria they check, because the testing gate cannot read IDs that a helper builds.

## Test plan

- The automated tests written with each task, run on macOS and on Linux.
- A dependency audit.
- The three things that `code-complete.md` lists under "Not checked yet". Claude ran them on Rodrigo's laptop, under the standing permission for checks by hand in autopilot runs.

## Results

| Check | Result |
|---|---|
| Build, macOS, Node 24.15.0 | pass |
| `npm test`, macOS, with the added tests | 2,331 of 2,331 passed, 62 files |
| `npm test`, macOS, before them, machine load about 17 | 2,322 of 2,322 passed, 61 files |
| `npm test`, macOS, machine load about 36 | 2 and then 4 tests failed by timeout, see below |
| Build and `npm test`, Linux (`node:22-bookworm`, Node 22.24.0, aarch64) | 2,330 passed, 1 skipped |
| `npm audit` | 0 vulnerabilities |
| Docker images `demo` and `agent` | both build; the tour runs to its end with no network and a read-only file system; Claude Code 2.1.358 starts in `agent` |
| One real Claude Code session with the new prompt | see below |

## Timeouts under load

On a busy machine some tests passed the 5-second limit of Vitest: two of `answer-size.test.ts` (`evidence_search`, AC-11), one of `reference-results.test.ts` and one of `large-bundle.test.ts`. Run by themselves, the three files passed. Run in turn with the code from before this change, they used about the same processor time once the added tests are counted (`reference-results` 11.7 to 14.1 seconds against 10.8 to 12.2; `answer-size` has 31 tests against 11). No limit was raised in this phase. Review then gave three of these tests 30 seconds (`code-review.md`, F5).

The `evidence_search` size tests are the closest to the limit: each took 2.5 to 3 seconds at a load of about 36.

## The real session

`adapters/claude-code/start.sh` on `evidence/demo-incident`, model `claude-sonnet-5-6`, with the opening message of the demo and a request to run all phases without waiting. One run, so it shows what a model did once, not how often.

- **Cut results:** where it needed the whole result, it sent the cursor back and read to the end: the events of `vendor.support` (116), the lookups of the pool (72) and the flows of `10.40.` (48).
- **Narrowing:** it narrowed a cut DNS search by time, and listed "most of the web server's DNS lookups" among what it had not read.
- **Originals:** it called `get_original` 11 times.
- **Sign-ins:** it reported 14 failed sign-ins before one that succeeded for `vendor.support`, and 2 for `sam.okafor`.
- **Score:** `npm run evaluate` on all the text of the session gives 94 of 100, all four parts passing. The one miss is the gap `transfer-content`: the report does not say that logs show no content of what was sent. On the last message alone, which starts at Phase 2, it gives 91.

## Coverage

Every criterion has automated tests that name it.

| Criteria | Main tests |
|---|---|
| AC-1 to AC-5 | `not-shown.test.ts`, `original-records.test.ts` |
| AC-6 to AC-10 | `paging.test.ts` |
| AC-11 | `answer-size.test.ts` |
| AC-12, AC-13, AC-18 | `before-compact-results.test.ts` |
| AC-14 | `guides.test.ts`; also the real session above |
| AC-15 | `compact-results-docs.test.ts`; vendor names in `neutral-tools.test.ts` |
| AC-16 | `compact-results-docs.test.ts`; a row for each returned field in `ocsf-mapping.test.ts` |
| AC-17 | `before-neutral-names.test.ts`, which runs the tour; also the tour in the Docker image |
| AC-19 | `not-shown.test.ts`, `strict-arguments.test.ts`, `paging.test.ts` and the existing safety tests |
| AC-20 | `large-bundle.test.ts`; the timing with 500,000 events is in `docs/ARCHITECTURE.md` |

Negative security tests for the new input, `cursor`, are in `paging.test.ts`: changed, forged, oversized (100,000 characters), holding a password, from another tool, other filters or other evidence. Planted field names and secrets are in `not-shown.test.ts`.

The template has a deployment phase, so no system diagram was updated here.

## Not covered

- The AI investigation inside the `agent` image: the session above ran on the host.
- The timing with 500,000 events was not repeated in this phase.
