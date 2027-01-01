# Retrospective: let a new source be added without failing tests about older changes

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #50 on 2027-01-01. Registering a made-up source now fails nine tests in three files, and each asks for something its author has to update. Before, 27 tests in eight files failed. `docs/adding-a-source.md` says what to do for the three, and `new-source.test.ts` compares that list with the tests that really fail.
- **Checked:** "Build and test" passed on the pull request, on the merge commit and on the close-out commit. For this retrospective, the `demo` stage of the Docker image was built from `main`, and its tour ran to the end.

## What surprised us?

- **The new test stopped the Docker image from building, and every check passed.** It imported `vitest.config.ts`, which the image does not have. Another test already had a comment about this trap. The review found it by reading the `Dockerfile` (`code-review.md.review.md` F2). The image is the first thing that `README.md` tells people to try, and "Build and test" does not build it.
- **The new test probably made other tests fail.** With it, two of five full runs on Linux failed, each in one test that compares processor times. Without it, none of four did (F11, `test-results.md`). It now does less at a time, and 11 of 11 runs pass. That is not proof.
- **The new test failed for the very case it is about.** When a source was really registered, its first version failed too. It leaves itself out of the tests it runs, so only the run of all tests by hand showed it (`code-complete.md`).
- **The item was partly out of date when work began.** Okta had been merged since. Measuring again gave 27 failures in place of 30, and the examples of an unknown source were already right (`requirements.md`).

## What would we do differently?

- Build the Docker image whenever a change adds a file that `tsconfig.json` compiles, until a check does it.
- When a new test starts many programs, compare full runs with and without it before the review. The design named this risk, and implementation measured only the running time.
- When one run fails, do not plan a second try before the cause has been looked for. The first release plan did (F11).

## What took longer than expected?

- **Review took 55 of the 101 minutes,** with three passes. `aidlc cost` counts 12 of the 55 as active. The record does not say what was waited for, but 26 full runs on Linux fall into this phase (`test-results.md`), most of them to settle F11.
- **Implementation took 19 minutes,** the next longest. It included 22 faults tried in copies and runs of all tests with a made-up source.
- **`npm test` on GitHub takes more than twice as long.** Vitest reports 131, 147 and 155 seconds for the three runs with the change, and 62 seconds for each of two runs of `main` before it. The release plan gave 68 to 113 seconds, measured on a laptop.
- The record gives no expected times to compare with. The roadmap item said "hours".

## Constitution and register

- `ADR-0001` (reading YAML with a package) is cited in `design.md` only to say that it is not touched. Should it change? Not asked: this was written unattended.

## Review findings

- **By lens:** security 1 minor; adversarial 1 major and 9 minor; project rules 3 minor; compliance none, because no pack is installed. 13 are resolved and 1 is an accepted risk. None was rejected. The other 6 entries only record what was checked.
- **By phase that could have caught it:** requirements none, design 3 (F1, F4, F11), implementation 6 (F2, F3, F5, F6, F7, F13), none 5 (F10, F12, F14, F17, F18: they came from fixes made during the review, or from its records). This is the judgement of this retrospective.

Listed are the major finding and the minor ones that repeat an earlier lesson.

**F2, major: the Docker image no longer builds** (`code-review.md.review.md` F2)

- **Could have been caught in:** implementation, by building the image or by reading the comment in `time-limits.test.ts`.
- **What stops it next time:** a test finds a compiled file that imports one which the build stage does not copy. It does not find other causes, so building the image in CI is queued as `20270101-docker-image-in-ci`. [test: tools/src/__tests__/docker-build.test.ts]

**F11, minor: a failing Linux run was not shown to be independent of the new test** (`code-review.md.review.md` F11)

- **Could have been caught in:** design, which named the risk and chose two workers for each of two runs at the same time.
- **What stops it next time:** the inner runs have one worker and a low priority. `20270101-repeat-slow-timings`, already in the inbox, lets a timing test measure again before it fails. [test: tools/src/__tests__/search-growth.test.ts]
- repeats: "Tests with a limit of a few seconds failed on correct code while other work used the processor. Runs were repeated until they passed" — from 20261227-list-sources, 2026-12-29

**F7, F12, F13 and F18, minor: texts kept a statement that a change or a fix had made untrue** (`code-review.md.review.md`)

- **Could have been caught in:** implementation for F7 and F13, which are the same statement in different files. The fix for F7 did not look for it in the knowledge entries. F12 and F18 came from fixes made during the review.
- **What stops it next time:** the guidance asks for a search for every other copy. It existed and did not prevent these. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 1s |
| Design | 7m 21s |
| Implementation | 18m 42s |
| Testing | 7m 8s |
| Review | 54m 52s |
| Deployment | 9m 28s |
| Total | 1h 40m 31s |

## Cost

From `aidlc cost`: $15.33 at API prices, 13.1M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.8M | $1.09 |
| Design | 1.8M | $1.81 |
| Implementation | 3.1M | $2.26 |
| Testing | 1.0M | $0.37 |
| Review | 6.5M | $9.82 |
| Deployment | no data | no data |

**Autopilot's record gives more:** $17.72 and 15.2M tokens for five sessions, of which $10.64 is the review. The record does not explain the difference.

## Queued

- `20270101-docker-image-in-ci`: build the Docker image in CI.

## Observed, not queued

- **The new test needs up to half of its own limit on GitHub.** The file took 103, 116 and 122 seconds there, and its programs may take four minutes together. F17 was accepted because the longest whole run took 113 seconds, which no longer holds. About half of the limit is still free.
- **Each new test file that names the list of sources makes `npm test` longer,** because it is run twice more.
- The two failures of F11 came from `expectSteadySearch`, which `20270101-repeat-slow-timings` is about. They are two more cases for that item: 410 and 330 ms, where at most 320 ms were allowed.
- `20261227-add-a-source-guide` is in progress and writes its guide under the same name, `docs/adding-a-source.md`. `new-source.test.ts` reads the table there, so its heading "Test file" has to stay.
- No failing test brings up a new source of AWS any more. Only the document does (`unattended-stops.md`, entry 7).
- The check runs only test files that contain one of four expressions. One that depends on the list in another way is not noticed (F4).
- A stopped test run can leave two copies of the repository in the temporary folder.
- The steps of the document were carried out by a test and by agents, not yet by a person or for a real source.
- The autopilot watcher, not a person, kept six interpretations: entries 2, 3, 4, 6, 7 and 14 in `unattended-stops.md`.
- The title of pull request #50 is only the name of the branch.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 60 KB and has more than 25 sections, so consolidation is due. That needs a person.
