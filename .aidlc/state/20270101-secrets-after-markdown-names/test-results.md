# Test results: hide a secret whose name has Markdown around it

All 12 criteria have tests that pass. Testing found one leak against AC-4, which is fixed (`f5985db`). Timing tests fail now and then on Linux when the whole suite runs, on `main` too.

## Test plan

- The tests of implementation, run again, and new tests for AC-7, AC-8 and AC-10 in `hide-markdown-names.test.ts`, so that each criterion is cited by a test.
- Random texts, hidden by the old code and the new, to find a value that becomes readable.
- Forms as people write them (lists, quotes, tables, brackets, line ends), tried by hand.
- The branch with `main` merged, on macOS with Node 24 and on Linux with Node 22, in copies outside the repository.

## Results

| Check | Result |
|---|---|
| Build and `npm test`, macOS, branch | 4,620 tests in 116 files pass |
| Build and `npm test`, macOS, with `main` merged (`d6db48c`) | 4,823 tests in 120 files pass |
| New tests on the `hide.ts` of `a35fd59` | 90 of 119 fail. The 4 tests of unchanged behaviour (AC-7, AC-8, AC-10) pass there, as they should |
| `evaluation/reference-results/` | no change |
| `npm audit` | 0 vulnerabilities, no new package |

### Finding, fixed: a word of a value in backticks stayed readable

`` **password:** `two words V`|note| `` became `` **password:** [hidden: password or secret] words V`|note| ``. The same happened with `<br>`, `/next`, a dash or a full stop joined to a letter. This broke AC-4. Now all of it is hidden, from the opening backtick to the end of the joined word. The test failed before the fix. In 8 million random texts, no value that was hidden before the fix is readable after it.

### Left as it is: a few random texts show a value that the old code hid

Random texts against `a35fd59` still give a few where a value was hidden before and is readable now, as `code-complete.md` says. Those looked at are scrambled text: an ARN with a value joined to it, which stays after a plain name too (AC-9), a value in backticks with a comma and more text behind it, or `--password` inside or behind the value of a marked name, which the search then takes as that value. No form as people write it did this. The review found one more, an ARN and a setting in the same backticks or quotes, and fixed it (code-review F2, F11). It then compared another 22 million texts, now with values in quotes, with the code of `2021d83`. In 53 a value that was hidden before is readable. The 18 of them that were looked at are scrambled: an ARN with more text joined to it, more text behind a comma, a semicolon or a quote that ends the value, or a name inside the value of another.

### Linux timing tests fail now and then

| Linux, Node 22, whole suite | Runs with a failure |
|---|---|
| `main` (`9d7403f`) | 1 of 12 |
| Branch with `main` merged | 4 of 11 |
| `hide-text` and `hide-json` alone, branch with `main` | 0 of 6 |

Each failure is a limit of `expectSteadySearch`, in a different test each time, also in tests that were there before (backslashes, JSON inside JSON). Timed alone on Linux, old and new code take 75 and 71 ms for one million characters of `password=a,`, which is one of the pieces that failed. So the searches grow in step with length, and the failures come from a busy machine. The runs are few, and the branch added 85 searches to these two files when these runs were made, and adds 72 since the review, which may make failures more frequent. The limits were not changed. No workflow in the repository was run.

## Coverage

| Criteria | Where |
|---|---|
| AC-1 to AC-5, AC-9 | `hide-markdown-names.test.ts` |
| AC-6 | `hide-text.test.ts`, `hide-json.test.ts` |
| AC-7, AC-8, AC-10 | `hide-markdown-names.test.ts`, `HARMLESS` |
| AC-11 | `reference-results.test.ts` |
| AC-12 | `report-secrets.test.ts` |

```ac-coverage
AC-11: reference-results.test.ts passes, and git diff shows no change in evaluation/reference-results/
```

## Gaps

- `**Admin password (old):** V` stays readable: the name is not the last word of the phrase, so AC-3 does not ask for it.
- A value on the line after its name stays readable, as after a plain name.
- `_**Admin password:**_ V`, in bold and italic together, and `1.**Admin password:** V`, without a blank behind the full stop, stay readable, as before this change (code-review F3). Italic is out of scope.
- After a marked name, `V` stays readable in `"<ARN>,password=V"`, also in backticks, when all the text in the quotes, the ARN and `V` together, has more than 200 characters. The code before hid it. The limit keeps the time of a search in step with the length (code-review F11, F16).

No system diagram applies.
