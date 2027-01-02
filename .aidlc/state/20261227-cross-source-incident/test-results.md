# Test results: a synthetic incident that crosses Okta and AWS

**Result: pass.** 5,201 tests in 128 files passed with the network blocked, after one bug was found and fixed (`b541db6`). The build passed, and `npm audit` found no vulnerability.

## Found and fixed

The scorer accepted some reports that deny the link. "Nothing shows that `imogen.tarrant` and `wx20417` are the same person" counted as stating it, and so did "nobody can say", "we have yet to confirm" and "was refuted" or "was disproved". AC-13 and AC-17 require such a report to fail. Seven new cases in `evaluation/__tests__/links.test.ts` failed before the fix and pass after it. Three fair sentences beside them still pass: "nobody else opened the application, so ...", "nothing else explains the session, so ..." and "..., which ruled out a second attacker".

**Later, in the review,** more wordings of denial and doubt were found and fixed, with a test for each (`b895ed2`, `c172251` and `dd799f4`, code-review F2, F3, F10 and F15).

**A limit that stays.** The scorer matches words. "A and B are the same person is a claim we reject" still counts as stated, and other wordings can too. `evaluation/README.md` already tells the reader to read a report that passed.

## Test plan

| What | Where | Criteria |
|---|---|---|
| The required link: stated, denied, doubted, incomplete keys, hostile reports | `evaluation/__tests__/links.test.ts` | AC-13, AC-14, AC-17 |
| The bundle, the story as the tools show it, the gaps, safety, the generator | `evaluation/__tests__/wexcombe-incident.test.ts` | AC-1 to AC-8, AC-18 to AC-22 |
| The key, the sample reports, the documents | the same file | AC-9, AC-10, AC-15 to AC-17, AC-23, AC-24 |
| The other sample reports score as on `main` | `links.test.ts` | AC-25 |
| History, unchanged files, run without a network | checked by hand, below | AC-11, AC-12, AC-25, AC-26 |

**Security.** The report is the only untrusted input that this change reads in a new way. `links.test.ts` checks that the time grows in step with its length for hostile texts, and `wexcombe-incident.test.ts` checks that the evidence holds no credential, no instruction and only made-up identifiers. There is no new authentication, path, query or process input.

## Results

| Run | Files | Tests |
|---|---|---|
| All but `new-source.test.ts` | 127 | 5,197 passed |
| `new-source.test.ts`, at the same time | 1 | 4 passed |

Both ran on `b541db6` under `sandbox-exec` with the network blocked, apart from this computer. `curl` and `fetch` to the npm registry failed under the same block, and a request to a local server worked. `npm run build` passed.

## Checked by hand

- **AC-11.** `9089bdc` (key, and a tick in `tasks.md`) is an ancestor of `3fe7e6c` (evidence and generator), which is an ancestor of `baaa4cb` (sample reports).
- **AC-12.** `git log` of the key shows only `9089bdc`, so it did not change after the evidence existed. `code-complete.md` says so in the text for the pull request. Since then there is one change, `8416970`, a commit of its own. The release plan does not exist yet; it has to copy that text and ask for a merge commit.
- **AC-25.** `git diff origin/main...HEAD` only adds files under `evidence/`, `evaluation/answer-keys/` and `evaluation/samples/`, all of the new incident, and nothing under `evaluation/reference-results/`. The scorer of `origin/main` and of this branch, before the fix, gave the same results for each other key with its sample reports. The fix only acts on keys that require a link.
- **AC-26.** The same diff has nothing under `tools/`, `catalog/`, `workflow/` or `adapters/`.

A person still has to read the answer key before the merge (`unattended-stops.md`, entry 5). No system diagram applied: the template has a deployment phase.

```ac-coverage
AC-11: commit order checked with git merge-base; see "Checked by hand"
AC-12: git log of the key; text for the pull request in code-complete.md; see "Checked by hand"
AC-26: diff against origin/main, build and all tests without a network; see "Results"
```
