# Retrospective: give the guidance on changing a feature a name that fits

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #48 on 2027-01-01. `.aidlc/guidance/removing-a-feature.md` ("the page") is now `changing-or-removing-a-feature.md`. Its index entry, its test and the knowledge entries use the new name. Its instructions did not change.
- **Checked after the merge:** on `main`, the old name is in no knowledge entry and not in the index, and no file has it. "Build and test" passed on the pull request, and the CI run on the merge commit passed.

## What surprised us?

- **Most sessions read the page under its old name.** Five of the six requirements sessions that were checked did. The rename rests on one miss, `20261227-okta-source`, and on counting that item as one that changes a feature (`requirements.md`, "Is the rename needed?"; `unattended-stops.md`, entry 3).
- **The sessions that missed the page had seen its name.** For this retrospective, the commands of two Okta sessions were read. Both listed the guidance folder. The requirements session then opened the index together with two other pages, and never came back to this one. The design session opened four other pages and not this one. This fits the idea that agents choose by name, but does not prove it.
- **The new test found a real case before the merge.** `20270101-specs-in-change-guidance` was merged first and brought a new knowledge entry with the old name. Git reported no conflict for that file. The design had predicted this, and the entry was corrected in the merge (`7a4cc77`).

## What would we do differently?

- When a decision rests on files outside the repository, write down at once where they are and how they were searched (`code-review.md.review.md` F2).
- Build two items that change the same page and test one after the other. Here they ran at the same time, which cost three conflicts in the test file and one more session ($0.54).

## What took longer than expected?

- **Deployment lasted 1h 46m 38s,** nearly all of it waiting. Solving the conflicts changed code after the review, so autopilot asked for a merge by hand. The pull request was ready at 20:11 UTC and was merged at 21:49 (autopilot's run log).
- **Review was the longest working phase,** with 7m 18s of the 17m 51s before the pull request, and $3.11 of $4.80. It had two passes and found three minor points, none of which changed what the code does.
- The record gives no expected times to compare with. The roadmap item said "under an hour", which the work kept to.

## Constitution and register

- `ADR-0001` (reading YAML with a package) is cited in `design.md` only to say that it is not affected. Should it change? Not asked: this was written unattended.

## Review findings

- **By lens:** security none; adversarial 2 minor; project rules 1 minor; compliance none, because no pack is installed. All three are resolved, and none was rejected. The other 7 entries only record what was checked.
- **By phase that could have caught it:** requirements 2 (F2, F9), implementation 1 (F3). This is the judgement of this retrospective.

There are no critical or major findings. Listed are the minor ones that repeat an earlier lesson.

**F3, minor: a test title and its comment still described the old name as kept** (`code-review.md.review.md` F3)

- **Could have been caught in:** implementation. The expected values in the test were changed, and the text around them was not read again.
- **What stops it next time:** step 2 of the page, which says to read each listed file in full. It existed and was not followed here. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "Another section and a knowledge entry kept the old statement until the next review pass." — from 20261227-mapping-packs, 2026-12-29

**F9, minor: the list of files with the old name left out this item's own roadmap file** (`code-review.md.review.md` F9)

- **Could have been caught in:** requirements. The file was meant to stay as it is, so nothing in the change was wrong.
- **What stops it next time:** step 1 of the page, which asks for every file. The review applied it. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "A data set was replaced, and the requirements named four documents to correct. A diagram, a code comment and the notes on two older comparisons also described it, and only the review phase found them." — from 20261227-attack-catalog, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 5s |
| Design | 3m 12s |
| Implementation | 2m 43s |
| Testing | 2m 6s |
| Review | 7m 18s |
| Deployment | 1h 46m 38s |
| Total | 2h 4m 2s |

## Cost

From `aidlc cost`: $4.80 at API prices, 3.3M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 565k | $0.66 |
| Design | 436k | $0.44 |
| Implementation | 263k | $0.29 |
| Testing | 692k | $0.30 |
| Review | 1.4M | $3.11 |
| Deployment | no data | no data |

**Autopilot's log gives more:** $7.90 for six sessions, of which $3.65 is the review and $0.54 the session that solved the conflicts. The record does not explain the rest of the difference.

## Queued

Nothing.

## Observed, not queued

- **Whether the new name helps is not known yet.** When the transcripts were searched for this retrospective, no requirements session had started on a branch that has it. `20270101-secrets-after-markdown-names` started just before the merge and read the page under the old name. The check in `requirements.md` can be repeated after a few more items.
- **If sessions still miss the page,** naming it in `AGENTS.md` or `CLAUDE.md` is the next thing to try. The two pages that a skill or a rule names were read in all 31 earlier sessions (`roadmap-item.md`, "Challenge").
- The requirements of `20270101-secrets-after-markdown-names` name the old path, which is gone once that branch takes in `main`. No test looks at instance records.
- Seven lessons in `lessons.md` have a tag with the old path. The roadmap item accepts this, and a consolidation could correct them.
- The new test searches the index, the knowledge entries and the old path, but not the guides, the skills or `AGENTS.md`. None of them has the old name today.
- The autopilot watcher, not a person, kept the three interpretations, entries 3, 4 and 7 in `unattended-stops.md`. Entry 3 is the one that allowed the rename.
- The merge that solved the conflicts was not reviewed by the reviewer. The build and all 4,445 tests passed on it.
- Five of the 16 entries in `unattended-stops.md` say only that the primary checkout was not updated, because it had uncommitted changes.
- The description of pull request #48 is a list of commit titles.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB and has more than 25 sections, so consolidation is due. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
