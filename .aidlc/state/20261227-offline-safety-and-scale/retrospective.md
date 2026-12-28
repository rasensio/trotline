# Retrospective: hide secrets, stay offline and handle large bundles

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #21. Known kinds of secret are hidden in every answer and error, a test fails when the server opens a connection, and 500,000 events load in under 6 seconds. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **Fixing one pattern broke another case.** The first review pass asked for URL passwords that contain `/`, `?` or `#`. The fix then hid the port in ordinary URLs such as `http://10.0.0.5:8080.`, and every test passed (`code-review.md.review.md` F15). The second pass found it before the merge.
- **A whole part of the hiding could be turned off without a failing test.** With the reading of JSON inside a field disabled, the plain-text rules still found the simple examples (`test-results.md`, "Breaking the code on purpose"). Two tests now cover what only that part finds.
- **Speed was not the hard part.** Loading took 5.5 to 5.7 seconds against a target of 60, and the slowest search 0.21 to 0.22 seconds against 2. The first version of the generated data gave almost every event its own address, and grouping by address then took 2.5 seconds (`unattended-stops.md` entry 8).

## What would we do differently?

- When a pattern changes, run the old and the new version on the same varied texts and look at every difference, in both directions, before asking for the next review.
- List the ways a secret can be quoted, cut off or nested in the design. F1, F2 and F3 were all forms that the design had not listed.
- State from the start that filters read the original values, so a caller can work out a hidden value with many searches (F4). The requirements first named only the check for a known secret.

## What took longer than expected?

- **Review:** 47m 58s, the longest phase. It took four passes. Six of the 14 findings that were more than notes came from the fixes made during the review, or were left over by them.
- **Implementation:** 23m 20s and about half of the cost, with ten tasks in one session.
- **Deployment:** 14m 6s. The check on the pull request passed about two minutes after it was opened, and the merge came about ten minutes later. The record does not say why.

## Review findings

- **By lens:** security 1 major (resolved) and 8 minor (7 resolved, 1 accepted); adversarial 1 major (resolved) and 3 minor (2 resolved, 1 accepted); project rules 1 minor (resolved); compliance none. The other 16 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** requirements 1 (F4), design 3 (F1, F2, F3), implementation 4 (F5, F6, F8, F10). The other six (F14, F15, F16, F21, F23, F27) belong to the fixes made during the review.

**F1, major: a password after an escaped single quote was shown** (`code-review.md.review.md` F1)

- **Could have been caught in:** design, by listing how PHP, Python and JavaScript write a quote inside a logged string.
- **What stops it next time:** examples of these forms, and a test that repeats the escaping. [test: tools/src/__tests__/hide-text.test.ts]

**F15, major: a URL without a password lost its port** (`code-review.md.review.md` F15)

- **Could have been caught in:** the review's own fix for F2. Every harmless URL with a port in the tests had a path or a query right after it.
- **What stops it next time:** nine harmless URLs that must stay as they are. [test: tools/src/__tests__/hide-text.test.ts]
- repeats: "The fix came with a test for the harmless phrase only, so all tests passed, and a second review found the gap by reading the pattern." — from 20261227-correct-tool-docs, 2026-12-28

**F14, minor: a password that begins with a bracket was no longer hidden** (`code-review.md.review.md` F14)

- **Could have been caught in:** the review's own fix for F3, by comparing it with the code before.
- **What stops it next time:** eight examples of such values. [test: tools/src/__tests__/hide-text.test.ts]
- repeats: "A text check was narrowed because it rejected a harmless phrase, and it then missed two wrong phrases it had caught before." — from 20261227-correct-tool-docs, 2026-12-28

**F8, minor: the scorer no longer caught a key on the line after its name** (`code-review.md.review.md` F8)

- **Could have been caught in:** implementation, when the pattern was narrowed to accept a name without a value.
- **What stops it next time:** tests with the key on a later line and in a padded table. [test: evaluation/__tests__/score.test.ts]
- repeats: "A text check was narrowed because it rejected a harmless phrase, and it then missed two wrong phrases it had caught before." — from 20261227-correct-tool-docs, 2026-12-28

**F6, minor: the offline check missed processes that the code waits for** (`code-review.md.review.md` F6)

- **Could have been caught in:** implementation, by planting an attempt for each way to start a process.
- **What stops it next time:** the check now watches these three functions, with a planted attempt for each. [test: tools/src/__tests__/offline.test.ts]
- repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 12s |
| Design | 7m 8s |
| Implementation | 23m 20s |
| Testing | 11m 1s |
| Review | 47m 58s |
| Deployment | 14m 6s |
| Total | 1h 46m 45s |

## Cost

From `aidlc cost`: $13.59 at API prices, 21.1M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 1.0M | $1.17 |
| Design | 1.2M | $1.51 |
| Implementation | 12.8M | $7.08 |
| Testing | 862k | $0.24 |
| Review | 5.3M | $3.59 |

## Queued

Nothing. Each repeated lesson already has a test, and the gaps that remain are rare or accepted.

## Observed, not queued

- `list_findings` with `limit: 1000` can exceed 10 MB, and the MCP client in the TypeScript SDK then closes the connection. `docs/ARCHITECTURE.md` says so. `20261227-compact-results` is about shorter answers and may be the place for it.
- Some URL passwords with an unencoded `/`, `?` or `#` are still shown (F21, F27), and a URL with a placeholder for its port and a later `@` is hidden up to that `@`.
- `null`, a number or an empty list under a secret name is still counted as a secret in some text that is not whole JSON (F23, accepted). The investigator prompt then has the agent report it.
- `"password":[],x1` in plain text stays as it is. The third review pass called this too contrived for a finding (F20).
- A password as an XML element, on the line after `password:`, or after a tab is not hidden (`unattended-stops.md` entry 9).
- A caller can still work out a hidden value in a searched field, one character at a time (F4). It is documented, not prevented.
- The six choices of interpretation in `unattended-stops.md` were kept by the autopilot watcher, not by a person. The same holds for the unanswered question on bare 40-character texts, where the default was taken.
- The benchmark does not run on pull requests, by decision, so a slower loader would not be noticed there.
- The rollback has not been rehearsed.
- The description of pull request #21 is only a list of commit titles. It does not mention that scripts reading the answers have to expect markers and `hiddenSecrets`.
- `verify.command` is not configured, so there is no test receipt.
- With this entry, `lessons.md` passes 20 KB, the size at which consolidation is offered. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
