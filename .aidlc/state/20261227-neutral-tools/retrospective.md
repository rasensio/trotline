# Retrospective: neutral tool names, filters and cross-class search

Drafted by the agent from the record; not reviewed by a person.

- **Template and scope:** quick-feature, standard
- **Result:** merged in pull request #23. The tools name no vendor, and one search by person returns their sign-ins, API calls and data access in time order. "Build and test" passed on the pull request and on the merge commit.

## What surprised us?

- **A criterion kept the agent's prompt wrong.** AC-20 allowed new names in the prompt and "no other wording" changes. But `evidence_search` now covers seven classes of event, and the prompt still called it a search of CloudTrail events (`code-review.md.review.md` F6). The agent could have taken a count over all logs for a count of API calls. Rodrigo decided to correct it before the merge, and amendment 1 did.
- **One outdated sentence had copies in several places.** All tools shared the text that `scopes.found` lists every scope "whatever the filters". That stopped being true for the two event tools. The third review pass found it in their descriptions (F19). The fourth found it in `docs/ARCHITECTURE.md` and the spec (F25, F26).
- **The first real session did not test the risk.** It asked about one named person, which is the case the old prompt did cover (F15). The two later sessions asked for a count without a name, and both counted correctly.

## What would we do differently?

- When a tool changes what it covers, list every text that describes it in the requirements, and let the criteria change what those texts say, not only the names.
- Before one tool starts to read several sources, check each sentence it shares with the other tools.
- Choose the question for a real session from the open risk.

## What took longer than expected?

- **Waiting for a person:** about 11h 45m overnight, between the end of the first review and the amendment. The amended work then took about 34 minutes, from design to completion.
- **Review:** 1h 17m 51s in eight passes, five before the amendment and three after. Four of the 15 findings were about how the review itself had recorded or handed over earlier ones (F14, F15, F32, F41).
- **Implementation:** 27m 5s, but almost half of the cost, with twelve tasks.

## Review findings

- **By lens:** security 1 minor; adversarial 5 minor; project rules 1 major and 8 minor; compliance none. All 15 are resolved and none was rejected. The other 32 entries only record what was checked.
- **By phase that could have caught it:** requirements 2 (F6, F26), design 2 (F19, F25), implementation 6 (F1, F3, F4, F7, F12, F30). F8 is about the release plan. F14, F15, F32 and F41 belong to the review's own records.

**F6, major: the prompt still called `evidence_search` a CloudTrail search** (`code-review.md.review.md` F6)

- **Could have been caught in:** requirements, by comparing AC-20 with what the tool would do afterwards.
- **What stops it next time:** tests hold what the prompt says about the two event tools, and fail when a prompt calls either one a CloudTrail search. [test: tools/src/__tests__/neutral-prompts.test.ts]
- repeats: "A search filter was corrected to find failures that have no error code, while the agent's instructions still named the error code as the sign of a failure." — from 20261228-failed-sign-ins-in-errors-only, 2026-12-28

**F19, F25 and F26, minor: a shared sentence was no longer true for two tools** (`code-review.md.review.md` F19, F25, F26)

- **Could have been caught in:** design for F19 and F25, and requirements for F26, by listing every text that says what a filter does to the scopes.
- **What stops it next time:** a test covers the tool descriptions, but not `docs/ARCHITECTURE.md` or the spec. The queued item adds this case to the guidance. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "A check was replaced by a wider one, and the manual still described the old one until the fifth review pass." — from 20261227-typed-scopes, 2026-12-28

**F3 and F4, minor: two tests relied on something they did not check** (`code-review.md.review.md` F3, F4)

- **Could have been caught in:** implementation, by asking what each test does with an input it does not expect.
- **What stops it next time:** both tests now fail in that case. [test: evaluation/__tests__/before-neutral-names.test.ts]
- repeats: "A test collected the file paths named in a text with a pattern and checked that each one existed. It passed although the pattern had skipped a file named without its folder, because it only required that at least one path was found." — from 20261228-feature-removal-guidance, 2026-12-28

**F7, minor: the README still described `coverage` as one object** (`code-review.md.review.md` F7)

- **Could have been caught in:** implementation, by reading the README in full after the form of the answer changed.
- **What stops it next time:** the same queued item. [guidance: .aidlc/guidance/removing-a-feature.md]
- repeats: "A check was replaced by a wider one, and the manual still described the old one until the fifth review pass." — from 20261227-typed-scopes, 2026-12-28

## Time per phase

From the phase files. They add up the first run and the one after the amendment. `transitions.log` holds only the last transition, out of deployment, so it cannot be used for this.

| Phase | Time |
|---|---|
| Requirements | 3m 30s |
| Design | 8m 17s |
| Implementation | 27m 5s |
| Testing | 17m 52s |
| Review | 1h 17m 51s |
| Deployment | 33m 37s |
| Total | 2h 48m 12s |

From start to completion it was 13h 39m 51s. The deployment figure holds about 30 minutes from before the amendment, and does not count the rest of the wait.

## Cost

From `aidlc cost`: $18.85 at API prices, 24.2M tokens, most of them cache reads. It has no data for deployment.

| Phase | Tokens | Cost |
|---|---|---|
| Requirements | 1.1M | $1.62 |
| Design | 2.5M | $3.25 |
| Implementation | 11.2M | $8.92 |
| Testing | 2.9M | $1.00 |
| Review | 6.6M | $4.06 |

## Queued

- `20261229-changed-feature-guidance`: extend the guidance on removing a feature to features that are replaced or change what they cover.

## Observed, not queued

- **The description of pull request #23 warns nobody.** It is a list of commit titles from before the amendment. It does not say that old names now fail or that scripts reading the answers must be adapted. The release plan and `docs/ocsf-aws-mapping.md` do. The same happened with pull request #22.
- **Whether neutral names make the agent choose tools less well is not measured.** This is the main risk the roadmap item names. The evaluation runs of Stage 4 are the first planned check.
- In one session, the agent reported on S3 records of unknown scope, which the prompt says not to analyze. The question had told it not to stop for approval. The session without that sentence kept to the rule (`test-results.md`).
- The autopilot watcher, not a person, kept ten interpretations: entries 3 to 7, 9, 10, 13, 21 and 22 in `unattended-stops.md`. They include searching DNS and network by default, and returning an action twice when two logs hold it.
- The slowest search with 500,000 events took between 0.28 and 1.79 seconds, against a target of 2. A busy laptop is the likely cause of the slow runs, but no run on an idle one was made to confirm it.
- No evidence bundle holds a role change, so that class is tested only on a made-up record.
- The filter `region` of `inventory_search` still does nothing, as its description says.
- No investigation ran inside the demo's agent container. Its image builds.
- The rollback has not been rehearsed.
- `verify.command` is not configured, so there is no test receipt.
- `lessons.md` is over 20 KB, the size at which consolidation is offered. That needs a person.
- `.aidlc/guidance/index.yaml` still has no entry for `lessons.md`.
