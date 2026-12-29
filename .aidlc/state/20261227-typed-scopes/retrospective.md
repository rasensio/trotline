# Retrospective: typed scopes in place of the account check

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #22. Every record now says which account, subscription, project, tenant or domain it comes from, and a case can have several. The agent's prompt tells it to stop on evidence from the wrong place, and now also from an unknown one. "Build and test" passed on the pull request and on the merge commit. No real session has been run with the new prompt.

## What surprised us?

- **A criterion was met, and its purpose was not.** AC-10 asked each group to count its events that are out of scope or blocked, "so that they are not mixed in unseen". Without configured scopes no event has either status, so the events of an account that the analyst had left out were still mixed in unseen (`code-review.md.review.md` F4). That is the first way of working that the README and the demo show.
- **One planted record could make every answer of its source unreadable.** The list of scopes covers the whole source, so a very long ID was in each answer, whatever the filters (`test-results.md`, "Found and fixed"). The fix limited one ID, and the review found that 20 shorter ones could have the same effect (F3).
- **The manual was missed until the fifth review pass** (F27). It still described the old account check, although `.aidlc/guidance/removing-a-feature.md` asks for a list of every such file.

## What would we do differently?

- Try each criterion about a safeguard in every mode, starting with the one that needs no configuration.
- When a value from a log goes into every answer, set a limit for the whole list in the design. The design said that IDs are not shortened, and estimated sizes from the sample bundles only.
- Treat replacing a feature as removing the old one, and list the files that describe it in the requirements. AC-18 named four places, and the manual was not one of them.

## What took longer than expected?

- **Review:** 46m 5s of the 1h 19m 5s total. It took six passes. Four of the 13 findings that were more than notes came from the review's own fixes (F11, F12, F21, F23).
- **Implementation:** 15m 18s, but almost half of the cost, with ten tasks in one session.

## Review findings

- **By lens:** security 4 minor (resolved); adversarial 1 major and 3 minor (resolved); project rules 5 minor (3 resolved, 2 accepted); compliance none. The other 19 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** requirements 1 (F4), design 3 (F3, F27, F31), implementation 3 (F2, F5, F6). F19 began with a fix made in testing. F11, F12, F21 and F23 belong to the review's own fixes. F15 is about decisions that no person has confirmed, which no phase of an unattended run can settle.

**F4, major: groups still counted evidence that the analyst had left out** (`code-review.md.review.md` F4)

- **Could have been caught in:** requirements, by asking what AC-10 does when no scopes are configured.
- **What stops it next time:** the answer warns when groups can mix known scopes, and the prompt tells the agent not to use them while one is left out. Tests hold the warning and the wording. [test: tools/src/__tests__/scope-answers.test.ts] Whether the agent obeys is not tested.

**F2, minor: some different IDs still counted as equal** (`code-review.md.review.md` F2)

- **Could have been caught in:** implementation, by checking what `trim()` and `toLowerCase()` change besides blanks and ordinary letters. Testing tried look-alike and zero-width characters, but not the ones these two functions change.
- **What stops it next time:** five tests, with both failing inputs among them. [test: tools/src/__tests__/scope.test.ts]
- repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

**F3, minor: the length limit held for one ID, not for the list** (`code-review.md.review.md` F3)

- **Could have been caught in:** design, by working out the longest list that logs can produce.
- **What stops it next time:** all five search tools are tested with the longest list that the limits allow. [test: tools/src/__tests__/answer-size.test.ts]
- repeats: "The number of records an answer may hold was chosen by measuring runs of neighbouring records, and the longest fitted." — from 20261227-evidence-honesty, 2026-12-28

**F5, minor: a rule in the prompt could change without a failing test** (`code-review.md.review.md` F5)

- **Could have been caught in:** implementation, when the rule about leaving evidence out was widened.
- **What stops it next time:** that sentence and the new one on who may leave evidence out are both tested. [test: tools/src/__tests__/scope-prompt.test.ts]
- repeats: "Tests that pinned the main statements of a guide left two required ones unprotected, and the deliberate breakages tried were only of statements the tests covered." — from 20261228-update-existing-copy, 2026-12-28

**F27 and F31, minor: the manual still described the old check** (`code-review.md.review.md` F27, F31)

- **Could have been caught in:** design, by listing every file that describes the account check.
- **What stops it next time:** a test now reads the manual's first message. [test: tools/src/__tests__/scope-docs.test.ts] It does not read the rest of the page, and one row is still out of date (F31, accepted).
- repeats: "After a feature was removed, a test that searched the guides for known wording passed while the agent's prompt still told people to use the feature in other words. The list of files to correct had named the generated prompt but not the source that held the text." — from 20261227-remove-live-aws, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 1s |
| Design | 5m 20s |
| Implementation | 15m 18s |
| Testing | 4m 1s |
| Review | 46m 5s |
| Deployment | 5m 19s |
| Total | 1h 19m 5s |

## Cost

From `aidlc cost`: $12.97 at API prices, 19.1M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 865k | $0.85 |
| Design | 971k | $1.53 |
| Implementation | 9.4M | $6.13 |
| Testing | 1.3M | $0.64 |
| Review | 6.5M | $3.82 |

## Queued

Nothing. Each repeated lesson already has a test, and what is left is small or accepted.

## Observed, not queued

- **Four choices about the safeguard were merged without a person's confirmation:** entries 12, 14, 17 and 18 in `unattended-stops.md`. The autopilot watcher kept three of them. Entry 12, a deviation from the design, has no mark at all.
- An ID of 257 to 1,000 characters is not listed even when it is the only long one. The review left this reading of AC-3 for a person to confirm (F19).
- In `docs/product/manual.html`, the row for an account that does not match suggests naming the account or changing the folder. It does not say that you can leave that account out, or that `--scope` needs a new session (F31).
- `.aidlc/guidance/removing-a-feature.md` says to read it when a feature is removed or renamed. It does not mention replacing one, which is what this change did.
- Without configured scopes, groups that mix accounts get a warning. No tool can filter by scope (`unattended-stops.md` entry 18).
- Accepting a source, leaving one out and stopping all depend on the model following the prompt. The evaluation runs of Stage 4 are the first planned check.
- Analysts will be stopped more often, because S3 access logs and `account-state.json` never name their account.
- A script that reads `account` from an answer now fails. The description of pull request #22 is only a list of commit titles and does not say so; `docs/ocsf-aws-mapping.md` does.
- The Docker images of the demo were not tried with the new opening message.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB, the size at which consolidation is offered. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
