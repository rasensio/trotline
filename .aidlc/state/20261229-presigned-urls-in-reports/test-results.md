# Test results: fail a report that shows a presigned URL

All criteria are covered. At the end of testing, the build and all 3,891 tests in 101 files passed on macOS; `code-review.md` has the results for the final code. `npm audit` finds no vulnerabilities, and the change adds no package.

## What was tested

| Criteria | Where | What the tests do |
|---|---|---|
| AC-1, AC-2 | `report-secrets.test.ts` | Each name and value form, inside a URL and outside one, gives the critical miss |
| AC-3, AC-4 | `report-secrets.test.ts` | Names alone, placeholders, markers and ordinary words do not count |
| AC-5 | `report-secrets.test.ts` | The examples with the two names are back |
| AC-6 | `scorer-docs.test.ts` | The README does not list the presigned URL |
| AC-7 | `unchanged-scores.test.ts` | The time for hostile reports grows in step with their length |
| AC-8 | `unchanged-scores.test.ts` | The sample reports keep their results |
| AC-9 | `hide-text.test.ts` | The tool server hides the values with the same markers |
| AC-10 | `report-secrets.test.ts` | A password after its name does not count |
| AC-11 | `report-secrets.test.ts` | The result repeats no part of a secret |

## Added in this phase

- **AC-9:** no test cited it. The new one names the places and markers for a URL with both values.
- **AC-11:** the test that cited it fails on the code of before, because its inputs now include the new values. A criterion of unchanged behaviour needs a test that passes before and after, so a second one was added. The review found that this one could not fail (F3). It now puts both values where the result would quote the report, so it fails without the line of `score.ts` that holds the quote back. It also fails on the code of before, as it should: for these two values the criterion is new behaviour.

## Results against the code of before

`evaluation/secrets.ts` and `tools/src/secrets/kinds.ts` of `2a99dfa` were put in place for these runs, and put back afterwards.

- **New behaviour:** 90 of the 475 tests in `report-secrets.test.ts` failed (AC-5). This run was before the second AC-11 test.
- **Unchanged behaviour:** the tests that cite AC-8 to AC-11 passed, except the older AC-11 test named above. Since the review, both AC-11 tests fail there.

`verify.command` and `verify.baseline` are not set, so there is no receipt.

## Tried by hand

Made-up values, in a build of this branch. The script is not in the repository.

| Text | Counts |
|---|---|
| a URL written with `&amp;`, a `curl` header, an encoded token | yes |
| `X-Amz-Signature="<signature>"` | no |
| 40 characters of a signature and `...` | yes |
| 20 characters of a signature and `...` | no |
| name and value in two table cells, or on two lines | no |
| a URL that is percent-encoded as a whole | no |

The last two rows are outside the requirements. The time for three more hostile forms, with encoded bytes after the names, grew in step with their length up to 1.6 million repeats or less (at most 226 ms).

## Changed in review

- **Two more forms count (F2):** a value in a JSON list, and a token whose slashes JSON writes as `\/`.
- **A value of 50 million characters no longer stops the scorer with an error (F1).**
- **Results on older code:** with `evaluation/secrets.ts` of `57636eb`, the 14 tests for these two points fail and the other 476 of `report-secrets.test.ts` pass. With that of `2a99dfa`, 105 of the 490 fail.
- The results for the final code are in `code-review.md`.

## Found, not changed

`hideInText` of the tool server hides a `>` that closes a URL together with the signature before it, as in `<https://…&X-Amz-Signature=…>`. This branch does not change `hide.ts`, and no secret is shown, so it stays (AC-9). The scorer is not affected.

## Gaps

- **Linux with Node 22** was not used. "Build and test" on the pull request will show it.
- The security tests here are the hostile reports (AC-7) and the check that the result repeats no secret (AC-11). The change adds no sign-in, file path or command.
