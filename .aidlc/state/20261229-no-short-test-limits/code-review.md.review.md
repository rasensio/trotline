## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 84535b0
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Trust boundaries the diff touches: file paths only. `testFiles` passes the `include` patterns of the repository's own `vitest.config.ts` to `globSync` with `cwd: ROOT`, and `read` joins the results to `ROOT`; no pattern or path comes from a user or the environment. `vitest.config.ts` and `tools/run-limit.mjs` are loaded with `import()` by a fixed path, as `run-tests.test.ts` already does. The test files are parsed with `noLib` and `noResolve` and never run. The diff adds no subprocess, query, network call, secret, authentication or deserialization of outside data. `package.json` and the lock file are not in the diff; `npm audit` at 84535b0 reports 0 vulnerabilities. The removed per-test limits weaken no safeguard: `RUN_LIMIT_MS = 60_000` on the started programs in `start-server.test.ts` is unchanged.
- **Suggestion:** None.
- **Status:** open

## F2: AGENTS.md promises a failure that the check gives only for the forms it can read [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** AGENTS.md:24-25; tools/src/__tests__/time-limits.ts (`report`, `numberOf`, `calledName`); .aidlc/state/20261229-no-short-test-limits/code-complete.md, "What the check does not see"
- **Issue:** `AGENTS.md` says without condition: "Do not give a test or its setup a shorter limit of its own: `npm test` fails and names the file and line." `report` returns silently whenever `numberOf` gives `undefined`, so the check passes for any limit it cannot read. `code-complete.md` lists an imported constant, a `let`, a function result and a spread. Read from the code, not run, these also pass unreported although the value stands in the same file:
  - a conditional, such as `}, process.env.CI ? 30_000 : 60_000)`;
  - an enum member, or a constant taken by destructuring;
  - element access, such as `LIMITS["short"]` or `it["only"](...)`;
  - a computed key, `{ ["timeout"]: 30_000 }`;
  - a number after a test function imported from a helper of the project that exports `test.extend(...)`. `time-limits.test.ts` ("a function that is not from Vitest") asserts that nothing is reported there, under AC-3.

  A setup function with a limit in a helper file that `include` does not match is not read either (`design.md`, Risks). None of these exists in the repository today: the three helpers that import `vitest` (`compiled-server.ts`, `search-growth.ts`, `aws-convert.ts`) import only `expect`. The requirements put unreadable limits out of scope, so no criterion fails. The claim in `AGENTS.md` and the list in `code-complete.md` are wider than the code.
- **Suggestion:** Either qualify the sentence in `AGENTS.md` ("for a limit written as a number or a constant of the same file") and complete the list in `code-complete.md`, or make the check fail closed: report an argument in a limit position that is neither a function nor an object and whose value cannot be read.
- **Status:** resolved (1e1868a) — words only, in `AGENTS.md` and `code-complete.md`, so no test can show it

## F3: The AC-5 test pins values that this change never touches, against the intent of AC-4 [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/time-limits.test.ts, "the common limit and the limit of the whole run keep their values" (the test before "compares with the common limits that it is given")
- **Issue:** The test expects `[testTimeout, hookTimeout, RUN_LIMIT_MS]` to equal `[120_000, 120_000, 420_000]`. It passes with every line of this change removed, because neither `vitest.config.ts` nor `tools/run-limit.mjs` is in the diff; the diff itself already shows AC-5. From now on a deliberate change of the common limit fails a test in the file of the check, while AC-4 says "a change there needs no change in the check". It also does not cover the third value AC-5 names, `RUN_LIMIT_MS` in `start-server.test.ts`, which `test-results.md` confirms by hand. Its one real effect is indirect: `shortLimits` reports nothing when `common[kind]` is `undefined`, because `ms < undefined` is false, so without this pin a removed `testTimeout` would make the repository check pass silently.
- **Suggestion:** Replace the pinned values with what the check needs: that `config.test.testTimeout` and `config.test.hookTimeout` are positive numbers, or make `shortLimits` throw when one is not. Otherwise mark this `accepted-risk` and say that the pin is intended.
- **Status:** resolved (1e1868a)

## F4: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked the always-read layers of `.aidlc/guidance/index.yaml` (`secure-defaults`, `accessibility`, `api-conventions`, and `lessons-digest`, which has no entries), `.aidlc/context/style-guide.md`, the decision register and the conventions in `AGENTS.md`. There is no constitution. The new files use 2-space indentation, camelCase names and ungrouped imports. No user interface or API changes. The new decision `time-limits-read-from-syntax` and the module entry `test-time-limits-check` agree with `design.md` and the code, and no earlier decision conflicts; `whole-run-test-limit` still holds, with 2 minutes for a test and 7 for the run. The behaviour change comes with tests. No test compares elapsed time with a fixed number. Record claims checked against the code and the check results in the brief:
  - 48 tests in `time-limits.test.ts`, and 2,698 + 48 = 2,746, the count of `npm test` at 84535b0 (exit 0);
  - `LISTING_LIMIT_MS` and the limits at `start-server.test.ts:516` and `workflow-safeguards.test.ts:126` are gone, and nothing else changed in those two files;
  - `NO_LIMIT` has the four extra methods that `code-complete.md` names as a difference from the design;
  - `engines.node >= 22` covers `globSync`;
  - every hunk traces to T1, T2 or a phase record.

  The Linux run in `test-results.md` was not repeated in this phase; the full suite there predates the three tests added in testing, which the record states.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief states that no compliance pack is installed, so no compliance check was run, no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
