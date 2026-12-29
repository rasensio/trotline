# Test results: name the knowledge entries in the guidance on changing a feature

## Test plan

The change is a page of guidance, its test, and a knowledge entry that records a design decision. No test checks the entry. No code that runs in the product changed, so the tests are those of `tools/src/__tests__/guidance.test.ts`, run with the whole suite. Implementation wrote them; this phase ran them again and added none, because each criterion already has one.

## Results

On macOS with Node 24.15.0, on 2026-12-29:

| Check | Result |
|---|---|
| `npm run build` and `npm test` | Pass: 78 test files, 2,749 tests. |
| `guidance.test.ts` alone | 15 of 15 pass. |
| The same test against the page as it was (`aebe743`), then the new page put back | 5 fail: AC-1, AC-2, the opening and the front matter (AC-4), and the list of paths. 10 pass. |
| `npm audit` | 0 vulnerabilities. |
| `aidlc cross-check` | No gaps between requirements, tasks and design. |

`code-complete.md` also records each new check failing when its instruction was removed or moved. That was not repeated.

No bugs found.

## Coverage

| Criterion | Covered by |
|---|---|
| AC-1 | The list line in step 1; the list of paths. |
| AC-2 | The sentence on a corrected statement in step 1. |
| AC-3 | The two checks above, each reading only its step. |
| AC-4 | The front matter check and the opening check. |
| AC-5 (unchanged) | The size check: the page has 50 lines and 448 words, of 50 and 450. |
| AC-6 (unchanged) | The index entry check and the `name` check. |
| AC-7 (unchanged) | The checks of the earlier phrases, the description and the opening. |

The opening and front matter checks fail on the old page although they also name AC-6 or AC-7, because they now expect the new text of AC-4 as well. The part that covers unchanged behaviour is the same as before.

## Security

No trust boundary is touched: no input, credential, permission or data handling changes. No negative security test applies. The page holds no secrets or account details.

## Not checked

Linux with Node 22. The checks on GitHub do this for the pull request.

No diagram applied: the template has a deployment phase, and this work drew none.
