# Code review: tests that fail for the code, not for the load

**Result:** no critical or major finding. Of twelve minor findings, ten are fixed and two are accepted.

The review found a real fault: when a test had started a test run of its own, stopping the outer run could leave the inner one's processes running. That is fixed for Ctrl-C and for a failed test, each with a test (F4, F13, F14).

- **Reviewed:** `git diff main...3a1df53`, the whole change, tests and records included
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, four passes
- **Checks on `746e53f`, the last commit that changes code:** build, type check and all 2,499 tests pass on macOS (Node 24). `npm audit` reports no vulnerabilities. A trial merge with `main` at `161bcd8` passes too.
- **Under load:** five full runs in a row passed on `0c83a55`, at a load average of 39 to 295. After it, only tests and a comment changed.
- **After the last pass:** only records of this instance changed. F25 and F26 are marked accepted, and `design.md` names the risk of F25.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 4 open |
| Adversarial | 0 | 0 | 9 resolved, 2 accepted-risk | 4 open |
| Project rules | 0 | 0 | 1 resolved | 4 open |
| Compliance (no pack installed) | 0 | 0 | 0 | 4 open |

An info entry says what was checked where nothing was found, so it stays open.

## Accepted

- **F25:** Ctrl-\ ends the script but not Vitest, and Ctrl-Z pauses only the script. Ctrl-C stops everything. This was read from the code and not tried.
- **F26:** if the script stopped counting runs inside other runs, one test would notice, but not every time. It caught the same fault in 2 of 3 runs.

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | Two tests of the script depend on a 15-second wall-clock limit they do not need | adversarial | resolved (6883aac) |
| F3 | The 2-second bound of the growth check would pass every test with the line removed | adversarial | resolved (6883aac) |
| F4 | After Ctrl-C, a nested run gets the same pause as the outer run, not a shorter one | adversarial | resolved (6883aac) |
| F5 | Stopping `npm test` by force no longer stops Vitest, and the risk is recorded too mildly | adversarial | resolved (6883aac), records only |
| F6 | Two records give different counts for the same AC-3 trial | adversarial | resolved (6883aac), records only |
| F7 | No untraced hunk — adversarial | adversarial | info |
| F8 | The design says no decision belongs in the register, and the same change adds two | project rules | resolved (6883aac), records only |
| F9 | No other findings — project rules | project rules | info |
| F10 | No findings — compliance | compliance | info |
| F11 | No findings in the second pass — security | security | info |
| F12 | The resolved findings are confirmed against `6883aac`, and no hunk is untraced | adversarial | info |
| F13 | The order of nested runs after Ctrl-C still rests on a margin of time | adversarial | resolved (0c83a55, test in 746e53f) |
| F14 | When Vitest ends by itself, a nested run is stopped by force without its own clean-up | adversarial | resolved (0c83a55) |
| F15 | No findings in the second pass — project rules | project rules | info |
| F16 | No findings in the second pass — compliance | compliance | info |
| F17 | No findings in the third pass — security | security | info |
| F18 | F2 to F6, F8 and F14 are confirmed, and no hunk is untraced | adversarial | info |
| F19 | The fix for F13 has no test, and one test no longer checks the number the script uses | adversarial | resolved (746e53f) |
| F20 | `test-results.md` names two inputs of the script, and there are three | adversarial | resolved (746e53f), records only |
| F21 | No other findings in the third pass — project rules | project rules | info |
| F22 | No findings in the third pass — compliance | compliance | info |
| F23 | No findings in the fourth pass — security | security | info |
| F24 | F2 to F6, F8, F13, F14, F19 and F20 are confirmed, and no hunk is untraced | adversarial | info |
| F25 | A signal the script does not pass on leaves Vitest running, and the record accepts that only for SIGKILL | adversarial | accepted-risk |
| F26 | No test fails reliably when the script stops counting the depth | adversarial | accepted-risk |
| F27 | No findings in the fourth pass — project rules | project rules | info |
| F28 | No findings in the fourth pass — compliance | compliance | info |

## Not seen yet

- **Linux with Node 22.** "Build and test" on the pull request runs it.
