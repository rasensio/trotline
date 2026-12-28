# Code complete: originals, missing fields and unreadable records

All eight tasks in `tasks.md` are done, one commit each. The tasks ran in one session, which is the recommended mode when `task_agents` is not set in `.aidlc/config.yaml`.

`aidlc cross-check` found no gap between the requirements, the design and the tasks.

## What changed

| Part | Files |
|---|---|
| Exact text, IDs and counts while loading | `tools/src/backends/aws-records.ts` |
| Named gaps, one field table for each answer | `tools/src/backends/gaps.ts`, `tools/src/gap-words.ts`, `tools/src/backends/aws-shape.ts` |
| Table of sources, groups, filters, lookup, coverage | `tools/src/backends/local-bundle.ts` |
| `get_original`, `coverage` in six tools, descriptions | `tools/src/tools.ts`, `tools/src/types.ts` |
| Guides and prompt | `README.md`, `docs/`, `workflow/`, `adapters/claude-code/` |

New tests: `evidence-loading`, `original-records`, `gaps`, `gap-groups`, `coverage` and `evidence-honesty-docs`, all in `tools/src/__tests__/`, with the fixture `broken-bundle`.

## Differences in the stored answers, for the deployment record

Made with `node .aidlc/state/20261227-evidence-honesty/compare-answers.mjs`, which compares all 199 stored files of `80a21ba` with the current ones and exits with 1 when anything else differs. It found nothing else: counts, order, filter matches and group totals are the same.

| Kind of difference | Files |
|---|---|
| An `id` on each event, as `original.id` | 129 |
| `not provided by source` in place of `-` | 11, all from `s3_access_search` |
| The list `notProvided` | 11, the same files |
| New files for `get_original` | 12 |

Together these are 4,409 returned events with 759 missing values. No file under `evidence/` changed. The good sample report still scores 100 and passes, and the weak one still scores 23 and fails.

**A person still has to approve these differences before the merge**: question 2 in `requirements-questions.md`, and entry 5 in `unattended-stops.md`.

## Size of the answers

The 199 stored files grew from 5.90 to 6.29 million characters, by 7%. The host shows a result of up to about 50,000 characters. The largest answers at the `limit` of `adapters/claude-code/prompt-preamble.md`, in characters:

| Tool | `limit` | Largest answer before | Largest answer now |
|---|---|---|---|
| `list_findings` | 5 | 42,524 | 42,914 |
| `evidence_search` | 12 | 38,731 | 39,667 |
| `s3_access_search` | 25 | 32,961 | 36,808 |
| `dns_search` | 30, now 22 | 45,057 | 47,397 at 30 |
| `network_search` | 50, now 40 | 41,095 | 44,995 |

These are the largest runs of neighbouring records in the two sample bundles. S3 searches by address reach 39,773 now.

**The `limit` of `network_search` is now 40.** The samples hold no flow records without traffic (`NODATA`), which real exports often have. In those, eight values are missing. 50 of them grew from about 38,000 to 59,500 characters, and 40 of them are 47,700.

**The `limit` of `dns_search` is now 22.** The review tried parts of names that an analyst might type, such as `s3`. At 30, such a search was already too long before this change, up to 54,000 characters. It now reached 56,700, or 59,200 with two values missing in every record. At 22 the longest is 47,500, with gaps and `coverage` included. `answer-size.test.ts` checks the search for `s3`, which 44 records in the sample match. The same trial found no answer over 50,000 characters from the other four tools at their `limit`, on the samples as they are.

`coverage` adds about 500 characters when it is present.

## For the reviewer

- An S3 access time in the usual form that is no date, such as `[28/Aug/2026:99:00:00 +0000]`, is now returned as written. Before, it was rewritten as an ISO date with the same numbers. See entry 11 in `unattended-stops.md`.
- Tests that held the earlier answers were changed in `aws-answers.test.ts` and `incomplete-records.test.ts`. The mapping document lists each changed answer.
- `ocsf-isolation.test.ts` now allows `node:crypto`, which makes the IDs.
- The two product pages in `docs/product/` got one word and one table row, because they count or list the tools.
