# Retrospective: a guide for adding a log source

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #54 on 2027-01-01 (local time). `docs/adding-a-source.md` has every step for adding a log source, and `npm test` follows its code in a temporary copy.
- **Not done:** no person has tried the guide. The product plan asks for that (SRC-005), so this requirement is still open.
- **Checked:** "Build and test" passed on the pull request. On the merge commit it was still running when this was written.

## What surprised us?

- **The first version of the guide had ten gaps, and its author had not seen them.** An agent that had only the guide reported them. The second agent found five more, the third two, and the fourth two in the steps it repeated (`trial-record.md`).
- **The guide became wrong while it was being built.** `main` was merged twice, and both times it had changed how a source is added (`unattended-stops.md`, entries 9 and 15). The second merge also brought a test that failed for everyone who followed the guide (entry 16).
- **Tests passed for the agent and failed in an ordinary container.** In an agent session Vitest prints no colors. Elsewhere it does, and the color codes split the line that a test looked for (`test-results.md`, "Faults found").
- **One long value makes an answer too long to read.** Testing found this and left it as out of scope. It was tried again for this retrospective: with a 200,000-character user agent, even one event gives an answer of about 201,000 characters.

## What would we do differently?

- Ask in the requirements whether anybody is available for a check by a person. The question came up as a condition for the merge, and the answer was that there is nobody.
- Run the tests once outside the agent session before implementation ends.
- When a test looks something up in data that every source adds to, expect that the answer contains it, and not that it is the only one.

## What took longer than expected?

- **Review took 30 minutes** and almost half of the cost, for three passes and twelve minor findings. `aidlc cost` counts 11 of the 30 minutes as active. Merging `main`, correcting the guide and running all tests again were part of it.
- **Implementation took 39 minutes,** with four trials by agents in it. `aidlc cost` counts 7 of them as active.
- **The pull request was open for 32 minutes.** Rodrigo's decision not to wait for a trial was recorded after 21 of them.
- The record gives no expected times to compare with. The roadmap item said "hours to a day".

## Review findings

- **By lens:** security 1 minor; adversarial 8 minor; project rules 3 minor; compliance none, because no pack is installed. All twelve are resolved. None was rejected. The other 10 entries only record what was checked.
- **By phase that could have caught it:** requirements none, design 2 (F1, F6), implementation 6 (F5, F7, F8, F9, F11, F12), none of these 4 (F3, F4, F15, F17, which came from the review phase itself). This is the judgement of this retrospective.

There was no critical or major finding. Listed are those that repeat an earlier lesson.

**F6, minor: the tests of the example fail when a real source has an event of the same name**

- **Could have been caught in:** design, which knew that a lookup by the event alone covers all sources.
- **What stops it next time:** the copy now has a second source with events of the same names. [test: tools/src/__tests__/adding-a-source-example.test.ts]
- repeats: "A guide told users how to add a second data file, and four tests failed for whoever did so correctly." — from 20261227-sigma-import, 2027-01-01

**F8, minor: a test for "each step has a check" passed for a step that said "none yet"**

- **Could have been caught in:** implementation, which wrote the test and the step.
- **What stops it next time:** the test now refuses a check that starts with "none", in lower case only. [test: tools/src/__tests__/adding-a-source-guide.test.ts]
- repeats: "A test that pinned the wording of two documents passed while the wording was wrong." — from 20261228-ocsf-value-names, 2026-12-28

**F12, minor: the design still described the lookup and the shared files as before the merges**

- **Could have been caught in:** implementation for the shared files. The lookup changed only in the review phase.
- **What stops it next time:** the guidance already asks for it. Here a note at the top of `design.md` names what differs. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

**F17, minor: the fix of one finding (F5) added a link with the fault that another (F11) had just named**

- **Could have been caught in:** no phase before the review. The same commit corrected F11 and added the new link.
- **What stops it next time:** a test that fails when two links in a guide have the same text and different targets. F11 proposed it, and it was not built. It is not queued, because it is small and nobody was misled. [test: tools/src/__tests__/guides.test.ts]
- repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 8s |
| Design | 6m 44s |
| Implementation | 39m 28s |
| Testing | 16m 45s |
| Review | 30m 23s |
| Deployment, with the wait for a person | 33m 14s |
| Total | 2h 8m 42s |

## Cost

From `aidlc cost`: $25.91 at API prices, 26.8M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.7M | $1.02 |
| Design | 2.1M | $2.20 |
| Implementation | 13.1M | $9.61 |
| Testing | 2.0M | $0.66 |
| Review | 8.8M | $12.42 |
| Deployment | no data | no data |

**Autopilot's record gives more:** $28.40 and 29.2M tokens for five sessions. The record does not explain the difference.

## Queued

- `20270101-very-long-values`: shorten very long values in search results, and say so.

## Observed, not queued

- **SRC-005 is open, and no open roadmap item says so.** The item is in `done`. The steps for the trial are in `unattended-stops.md`, entry 5. It is not queued, because Rodrigo said that nobody is available. Step 1 there names the branch; use `main` now.
- The guide does not say that only agents have tried it.
- **The comment on the pull request is outdated.** It is a copy of `code-review.md`, and both still say that the merge waits for the trial by a person. `deployment-record.md` has the later decision.
- What changed in the guide after the last trial was not tried by another agent: two sentences from that trial, a row under "If something fails", the entry for `SERVICES`, the row for `workflow/README.md`, and the changes from the review. Tests follow its code, not its text.
- The agents said themselves which files they had opened. That was not compared with their sessions.
- The commands of the guide were last run by hand at `91cd741`, before the last merge of `main` into the branch.
- `npm test` runs the code blocks of the guide, so a change to them needs the review that code gets.
- The autopilot watcher, not a person, kept seven interpretations: entries 2, 3, 4, 9, 15, 16 and 17 in `unattended-stops.md`.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 70 KB and has more than 25 sections, so consolidation is due. That needs a person.
