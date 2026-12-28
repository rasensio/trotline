# Retrospective: normalizer interface, tried on Okta events

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #13. `tools/src/normalizer.ts` defines what a normalizer takes and returns, and a trial in test code converts made-up Okta records with it. The running server does not use it yet. "Build and test" passed on the pull request, after the branch was updated with `main`, and on the merge commit.

## What surprised us?

- **The interface held, but the small function around it did not.** Its types did not change once the Okta converter was started (`code-complete.md`). `normalizeRecord`, which promised never to throw, needed two rounds of fixes (`code-review.md.review.md` F2, F12 and F13).
- **The first fix made one failure quieter.** With an unusable scope from the caller, the function no longer crashed. Instead, every record that should have been converted came back as `unparsed`. The new test missed it, because its stand-in normalizer ignored the scope (F13).
- **Okta's event names say more than the events prove.** `user.authentication.auth_via_mfa` also covers a first factor, and no field names the Okta organization. Design found both in Okta's own files before any fixture was written (`design.md`, "What was checked first").

## What would we do differently?

- When a function promises never to throw, list in the design everything it reads: the record, the context, and each part of what the normalizer returns. The design covered only a normalizer that throws.
- When a deliberate breakage fails no test, look for an input that shows the difference before writing down why it is harmless. The reason in `test-results.md` was wrong (F4).

## What took longer than expected?

Review took 19m 33s of the 48m 50s total. It needed three passes, because each of the first two led to code changes, and the build and tests were repeated on macOS, on Linux and after a trial merge. Deployment took 9m 48s. The last check on the pull request took 39 seconds and started about six minutes before the merge; the record does not say what the wait was for.

## Review findings

- **By lens:** adversarial 10 minor; security, project rules and compliance none. Nine were resolved and one accepted as a risk (F19). The other 12 entries only record what was checked. None was rejected.
- **By phase that could have caught it:** design 4 (F2, F3, F12, F13), implementation 2 (F4, F5). F6 is a record that the testing phase made outdated. F14, F19 and F20 concern the review's own fixes and records, so no earlier phase could have caught them.

There was no critical or major finding. Two minor findings repeat earlier lessons:

**F4, minor: a check could be removed without failing a test, and the record explained why wrongly** (`code-review.md.review.md` F4)

- **Could have been caught in:** implementation, or testing, which removed the check, saw no failure and took it as harmless.
- **What stops it next time:** two test cases, a list and a buffer that hold the text of a record. Only the removed check stops them. [test: tools/src/__tests__/okta-normalizer.test.ts]
- repeats: "Tests for a check that refuses unsafe input passed although parts of the check could be removed." — from 20261228-launcher-eval, 2026-12-28

**F5, minor: the meaning of an OCSF number could not be checked in the repository** (`code-review.md.review.md` F5)

- **Could have been caught in:** implementation, by naming the source beside the number.
- **What stops it next time:** a comment now cites the source for this one number. For the others, the queued item below adds the official names to the stored schema, and a test that uses them. [test: tools/src/__tests__/okta-normalizer.test.ts]
- repeats: "A test proved that every field and number in a mapping document existed in the schema, but not that they meant the right thing." — from 20261227-ocsf-types-and-validation, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 23s |
| Design | 6m 26s |
| Implementation | 7m 12s |
| Testing | 3m 28s |
| Review | 19m 33s |
| Deployment | 9m 48s |
| Total | 48m 50s |

## Cost

From `aidlc cost`: $6.52 at API prices, 8.7M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 495k | $0.46 |
| Design | 1.5M | $1.60 |
| Implementation | 2.5M | $1.98 |
| Testing | 747k | $0.39 |
| Review | 3.5M | $2.08 |

## Queued

- `.aidlc/roadmap/inbox/20261228-ocsf-value-names.md`: keep the official names of OCSF numbers in the stored schema, so that tests can check what an event says. It is most useful before `20261227-aws-normalizers`, which will write many such numbers.

## Observed, not queued

- A normalizer that gives a blank reason is reported as failed, and neither a comment nor a test says so (F19). The fix is two words in the comment on `Conversion` and one test case. `20261227-aws-normalizers` is the first real user of the interface.
- `normalizeRecord` does not check the content of events, and a promise that rejects would still end the process (F12, F18). The comments state both limits.
- Text from a record goes into an event with no length limit (F1). The item that puts events into tool results has to set one.
- Which missing fields a normalizer must list is a judgment, so two normalizers can still differ, for example on `service.uid` (F11). That matters once gaps are counted for the analyst.
- Who the actor and target of Okta's `user.account.lock` are is not documented. The fixture is an assumption, for Stage 4 to check against real data (`unattended-stops.md` entry 6).
- The vendor-name test does not catch an unlisted name in lower case, and checks capitalized words in the interface file only (F7).
- The description of pull request #13 is only a list of commit titles.
- The rollback has not been rehearsed.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`, and `transitions.log` again holds only the last transition.
