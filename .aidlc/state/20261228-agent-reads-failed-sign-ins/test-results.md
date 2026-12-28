# Test results: tell the agent how to recognise a failed sign-in

All seven acceptance criteria pass. No defect was found and no code changed in this phase.

## Test plan

- The tests from implementation, in `tools/src/__tests__/guides.test.ts`: the rule is present in both texts (AC-1, AC-2, AC-3, AC-6), and no paragraph, list item or table row names the error code outside the sentences of the rule (AC-5).
- The existing `generated-prompts.test.ts` for the generated prompt (AC-4).
- Checks outside the test files: put the old text back, rebuild the prompt, compare the changed files, run the tool on the evidence, and try the change together with the newest `main`.

The testing phase added no test: the tests from implementation cover the criteria. The review added two (see "Added in review").

## Results

Run on macOS with Node 24.15.0.

| Check | Result |
|---|---|
| `npm run build`, `npm test` | Pass: 31 files, 1,027 tests |
| Old text of `system-prompt.md` put back, in a temporary copy | Both tests for that file fail |
| Old text of `timeline.md` put back, in a temporary copy | Both tests for that file fail |
| `compose-prompt.sh` run again | `prompt.md` does not change |
| Changes since `78d3a0f` under `tools/`, `evidence/`, `evaluation/`, `catalog/` and the package files | Only `guides.test.ts` |
| `evidence_search` for sign-in events in `demo-incident` | 23 events, none with an `errorCode`: 16 `Failure` and 7 `Success`, each readable in `raw.responseElements` |
| `npm audit` | 0 vulnerabilities; no dependency changed |

## Added in review

The review found that the test for AC-5 missed a wrong sentence added to the rule's own list item (`code-review.md.review.md`, F2). The check is now stricter, and two test cases were added, which makes 1,029 tests. Both cases fail with the earlier check. In a temporary copy, such a sentence was added to each real file, and the old text was put back in each: a test failed all four times. The trial merge described below was repeated after the fix: no conflict, and all 1,278 tests passed.

## Together with the newest `main`

`main` (`f03c682`) has commits that this branch lacks. They change the tools and the system prompt, and add the `get_original` tool. In a temporary clone, this branch merged into `main` without a conflict, the rebuilt prompt did not differ, the build and all 1,276 tests passed, and the sign-in events still carried `responseElements` in `raw`. `main` was not merged into this branch.

## Coverage

AC-1, AC-2, AC-3, AC-5 and AC-6 are cited by tests. The other two are shown as follows.

```ac-coverage
AC-4: generated-prompts.test.ts passes, and running compose-prompt.sh again changes nothing
AC-7: npm test passes (1,029 tests after the review); since 78d3a0f no tool code, stored reference result or file under evidence/ differs
```

## Security

The change is to instructions and one test. It touches no input handling, credential, permission or network use, so no negative security test applies. The text in `raw` stays untrusted evidence.

## Not covered

- **A real agent run.** The effect on an investigation is not measured, as the roadmap item accepts.
- **Linux and Node 22**, which `package.json` gives as the lowest version.
- **The same mistake without the words "error code"**, such as "a sign-in with no error succeeded". The test does not find it (`design.md`, Risks). The test for the right rule still applies.

## System diagram

Not applicable: the template has a deployment phase, and this instance drew no diagram.
