# Retrospective: find the techniques of an Okta event in the form the tool asks for

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #52 on 2027-01-01 (local time). `catalog_lookup` and `npm run catalog:list` find all 21 linked Okta event types with and without `Okta:` before them. Answers about AWS events did not change.
- **Checked:** "Build and test" passed on the pull request. For this retrospective, `main` at `ffdec26` was built in a copy. `Okta:user.session.start` gave T1078.004 and T1110 there, and `Okta:iam:CreateUser` gave nothing, as intended. "Build and test" on the merge commit and on the close-out commit was still running, so its result is not known here.

## What surprised us?

- **The change made a second kind of statement untrue, and nobody had listed it.** The requirements listed the files that say how an event is written. The design then added a list, `SERVICES`, in which a later source may need an entry. That made "a new pack needs only one line" untrue in seven places. Implementation found one (`unattended-stops.md`, entry 8), the first review pass four (`code-review.md.review.md` F6) and the second two (F11).
- **The fix left the same fault open for the next source.** The design named this risk and relied on a comment. The review asked for a test over every pack (F4).
- **The draft code in the design had a fault.** An event with a blank before it in a pack would not have been found with `Okta:` (F2). Implementation used the code as it was. No entry has such a blank today.

## What would we do differently?

- When the design adds a step for later changes, list the files that describe those steps too, in the design.
- When the design names a risk for the next source, plan a test for it, not only a comment.
- When one description of a tool is corrected, read all of that tool's text. The argument was corrected and the sentence seven lines above it was not (F3).

## What took longer than expected?

- **Review took 20 of the 37 minutes** and two thirds of the cost, with three passes. The second and third pass found only texts: F11 and F15. `aidlc cost` counts 6 of the 20 minutes as active, and the record does not say what the rest was.
- The record gives no expected times to compare with. The roadmap item said "hours".

## Constitution and register

- `ADR-0001` is cited in `design.md` only to say that it is not touched. Should it change? Not asked: this was written unattended.

## Review findings

- **By lens:** security none; adversarial 3 minor; project rules 4 minor; compliance none, because no pack is installed. All 7 are resolved. None was rejected. The other 9 entries only record what was checked.
- **By phase that could have caught it:** requirements none, design 5 (F2, F3, F4, F6, F11), implementation none, none of the three 2 (F7 came from a change in testing, F15 from a fix made in review). This is the judgement of this retrospective.

There was no critical or major finding. Listed are the minor ones that repeat an earlier lesson.

**F4, minor: no test fails when the next source is left out of `SERVICES`** (`code-review.md.review.md` F4)

- **Could have been caught in:** design, which named the risk.
- **What stops it next time:** a test goes over every pack in use. It takes any colon in an event for a service, so a source whose event names have a colon for another reason passes without an entry. [test: tools/src/__tests__/okta-pack.test.ts]
- repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

**F3, F6 and F11, minor: texts kept a statement that the change had made untrue** (`code-review.md.review.md`)

- **Could have been caught in:** design. For F6 and F11, the cause is a decision made there.
- **What stops it next time:** nothing yet for F6 and F11. The guidance asks for the list of files in the requirements, before the design exists. Adding the design is queued as `20270101-design-in-change-guidance`. For F3, a test now reads the description of the tool. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "A second source and a second data file made several documents incomplete, and one sentence untrue. Three review passes in a row each found another one" — from 20261227-okta-source, 2027-01-01

**F7 and F15, minor: records of this instance were no longer true after a later change** (`code-review.md.review.md`)

- **Could have been caught in:** none of the three phases. Testing changed a test title after the record had said that nothing there differs, and a fix in review updated one record and not the other.
- **What stops it next time:** the review compares the records with the final diff. It found both. [check: aidlc-code-review]
- repeats: "The three were corrected, but the fourth repeated the wrong claim in two other lines, one of them in the rollback steps." — from 20261229-knowledge-entries-in-guidance, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 1m 53s |
| Design | 2m 47s |
| Implementation | 4m 41s |
| Testing | 4m 13s |
| Review | 20m 8s |
| Deployment | 3m 46s |
| Total | 37m 28s |

## Cost

From `aidlc cost`: $12.50 at API prices, 8.7M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.7M | $0.97 |
| Design | 0.7M | $0.84 |
| Implementation | 2.0M | $2.14 |
| Testing | 0.8M | $0.32 |
| Review | 4.5M | $8.22 |
| Deployment | no data | no data |

**Autopilot's record gives more:** $15.11 and 10.5M tokens for five sessions, of which $9.08 is the review. The record does not explain the difference.

## Queued

- `20270101-design-in-change-guidance`: list the affected files again when the design adds something.

## Observed, not queued

- Nobody has tried whether an agent asks in the form with `Okta:`. Both forms work now.
- An event with a blank after the colon, such as `Okta: user.session.start`, still gives no mapping. A test expects this.
- `20261227-add-a-source-guide` is in progress and will describe mapping packs in `docs/adding-a-source.md`. That page does not mention `SERVICES` today. Its branch does not have this change yet, so the guide may miss the step. `catalog/README.md`, "Adding a pack", has it.
- `user.authentication.sso` is found only by its type, because its service is the name of the application. It has no link today. A later link for it would have the old fault, and the test for F4 would not show it.
- The argument `event` has no maximum length, which `secure-defaults.md` asks for. This was so before the change (F1).
- The comparison of 1,340 answers before and after was made by a script outside the repository, so it cannot be repeated from the record.
- `dist/` in the primary checkout is from 2026-12-27. Anyone who starts the server there gets the old lookup until `npm install` and `npm run build` are run.
- The autopilot watcher, not a person, kept four interpretations: entries 2, 3, 5 and 11 in `unattended-stops.md`.
- The text of pull request #52 is only a list of commit titles.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 60 KB and has more than 25 sections, so consolidation is due. That needs a person.
