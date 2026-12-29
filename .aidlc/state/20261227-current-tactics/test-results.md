# Test results: use the current ATT&CK tactics everywhere

All 17 criteria are covered and pass. No defect was found and no code changed in this phase.

## Test plan

| File | What it holds | Criteria |
|---|---|---|
| `tools/src/__tests__/current-tactics.test.ts` (new) | The prompt, formats, catalog, keys and documents against the 15 tactics of `attack.json`; `catalog_lookup` through an MCP client; made-up faults that show the checks can fail | AC-1 to AC-8, AC-12 |
| `evaluation/__tests__/current-names.test.ts` (new) | Scores of the three sample reports, and checksums of the files before the change | AC-9, AC-10, AC-11 |
| `tools/src/__tests__/mapping-packs.test.ts` (extended) | `ttc.json` byte for byte as it was, with the old tactics put back | AC-13 |

The tests were written with the implementation. This phase read them against the criteria and added none.

The review phase added one test later, for its finding F2, so the final code has 3,164. The counts below are those of this phase.

## Results

| Run | Result |
|---|---|
| `npm run build` and `npm test`, outgoing network blocked except to this computer | pass: 3,163 tests in 95 files |
| The block itself: `curl` to a public site under it | fails, as it must |
| `npm run reference:update` | wrote 257 results, none differs |
| `./adapters/claude-code/compose-prompt.sh` | `prompt.md` does not change |
| `npm audit` | 0 vulnerabilities; `package.json` and the lock file are unchanged |

### The new tests can fail

`.aidlc/config.yaml` sets no `verify.baseline.command`, so this was done by hand: the three test files ran against the files of `6d6ac18` in a scratch copy. 34 of 93 tests fail there. The checks of AC-1 to AC-8, AC-11 and AC-12 fail on the old files. These pass there, as they should:

- AC-9 and AC-10: the scores are meant to stay as they were.
- AC-13: the catalog is meant to be unchanged apart from the tactics.
- Tests of the checks themselves on made-up faults, and of what was true before (15 tactics, the keys are found).

## Security

No trust boundary changed: there is no new input, path, query, subprocess or permission, so no new negative security test is needed. No safeguard of the prompt lost words (word-by-word diff of `workflow/`).

## Coverage

```ac-coverage
AC-14: `git diff 6d6ac18` shows no change in attack.json, the packs, the scorer or the thresholds
AC-15: reference:update changed nothing; the only file changed under evidence/ is the README; no code of the server changed, and the existing tool tests pass
AC-16: word-by-word diff of workflow/ shows only tactic names, and "etc." removed from the list that is now complete
AC-17: npm run build and npm test pass with outgoing network blocked
```

## Not checked

- **Linux with Node 22.** This run used macOS with Node 24, and no Node 22 is installed here. "Build and test" on the pull request will show it.
- **A run with a model.** No test shows how an agent uses the longer list of tactics. No criterion asks for it.

## System diagram

Not updated here: the instance has a deployment phase, and it drew no diagram.
