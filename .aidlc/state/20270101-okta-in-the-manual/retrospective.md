# Retrospective: say in the manual that Okta logs work today

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #57 on 2027-01-02, with a merge commit. The manual says that the Okta System Log and OCSF files work today, and a test fails when it stops saying so.
- **Checked:** "Build and test" passed on the pull request. On the merge commit and the close-out commit it was still running. For this retrospective, `manual-docs.test.ts` was run on `main` at `e3bfb81`: 8 of 8 tests pass.

## What surprised us?

- **An open pull request already changed the same line of the manual.** The requirements call this unlikely, because "no open item names the manual". Pull request #56, with the results of the real runs, had been open for almost ten hours. It now conflicts with `main` in the manual, the README and `evaluation/README.md`.
- **The manual will say something untrue once #56 is merged.** Its new text for Stage 4 says that results "are not published yet", and #56 publishes them. The test in #56 does not look for this sentence. Queued.
- **The new text first promised too much.** It said that Okta logs work today, and not that no real export was ever tried. The review found it (`code-review.md.review.md` F4).

## What would we do differently?

- Look at the changed files of every open branch when the requirements list the affected files. `git diff --name-only main...<branch>` shows them.
- Read the page about a source, here `docs/ocsf-okta-mapping.md`, before writing that the source works. Its limits belong in the same text.
- Let one item cover all pages that make the same statement. This item covered one, and a second is now needed for the others.

## What took longer than expected?

- **Nothing stands out.** The roadmap item said about an hour, and the work took 41 minutes from start to close-out.
- **Review took 16 minutes** and 73 % of the cost, for three passes on a change of one page and one test.
- **The merge waited for a person for about two minutes.** Autopilot did not merge by itself, because bringing in `main` had changed `AGENTS.md` after the review.

## Review findings

- **By lens:** security none; adversarial 6 minor; project rules 3 minor; compliance none, because no pack is installed. Seven are resolved and two are accepted risks. None was rejected. The other ten entries only record what was checked.
- **By phase that could have caught it:** requirements 2 (F8, F9), design 5 (F2, F4, F5, F6, F7), implementation 0. F3 is about a test that the testing phase added, and F13 came from a correction during the review. This is the judgement of this retrospective.

None is critical or major. Listed are those that repeat an earlier lesson.

**F2, minor: the test passes when the manual no longer says that OCSF files work today**

- **Could have been caught in:** design, which let the test search the whole cell. The cell names OCSF a second time, in the sentence about the manifest.
- **What stops it next time:** the test reads only the names marked as working today, and one case removes only that mark. [test: tools/src/__tests__/manual-docs.test.ts]
- repeats: "A test that the manual lists a new tool looked only for the tool's name." — from 20261227-list-sources, 2026-12-29

**F8 and F9, minor: other pages still say AWS only, and the guide for a new source does not name the manual**

- **Could have been caught in:** requirements. They found most of the pages and left them out, as the roadmap item asks.
- **What stops it next time:** queued as `20270102-okta-in-the-other-pages`. [test: tools/src/__tests__/guides.test.ts]
- repeats: "A later item noticed it, left it as out of scope, and named it only in its own records, where no later item would look." — from 20261227-non-aws-incident, 2027-01-01

**F13, minor: a knowledge entry still described the test as it was before F2 was fixed**

- **Could have been caught in:** none of the three phases. The correction of F2 left it behind.
- **What stops it next time:** the guidance already names the knowledge entries, and was not followed here. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md]
- repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

## Time per phase

From the phase files. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 2m 30s |
| Design | 3m 1s |
| Implementation | 3m 56s |
| Testing | 2m 42s |
| Review | 16m 19s |
| Deployment, with the wait for CI and the merge | 12m 51s |
| Total | 41m 20s |

## Cost

From `aidlc cost`: $10.21 at API prices, 6.8M tokens, most of them cache reads.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 0.7M | $0.82 |
| Design | 0.7M | $0.82 |
| Implementation | 0.9M | $0.90 |
| Testing | 0.5M | $0.20 |
| Review | 4.0M | $7.47 |
| Deployment | no data | no data |

**Autopilot's record gives more:** $12.68 and about 8.7M tokens for five sessions, of which $7.97 is the review. The record does not explain the difference.

## Queued

- `20270102-manual-and-published-runs`: best done inside #56, while its conflict in the manual is solved.
- `20270102-okta-in-the-other-pages`: should come after #56, which also changes the README.

## Observed, not queued

- **The guidance on changing a feature does not mention open branches.** Adding it was not queued. The page is at its limit of 50 lines, and Rodrigo set a similar addition aside on 2027-01-02 (`20270101-design-in-change-guidance`).
- **The manual calls D-2 and D-4 decided, and the PRD calls them proposals.** The manual says so openly (F6). `20270102-okta-in-the-other-pages` asks a person to confirm both.
- The text of the manual has a test only for its sources and its sections. Everything else in it can become outdated unnoticed.
- The manual has its text on a few very long lines, so two changes to different sections conflict.
- The dark theme was not looked at. No style changed.
- The description of the pull request is again only a list of commits. Autopilot writes it, and its code is not in this repository.
- The autopilot watcher, not a person, kept the four interpretations in `unattended-stops.md`: entries 2, 3, 4 and 11.
- The rollback has not been rehearsed.
- `lessons.md` is over 70 KB and has more than 25 sections, so consolidation is due. That needs a person.
