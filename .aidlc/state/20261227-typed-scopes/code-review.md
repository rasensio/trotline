# Code review: typed scopes in place of the account check

**Result:** no critical finding. The one major finding is fixed, with a test. Of twelve minor findings, ten are fixed and two are accepted with a reason. No stop of the agent became weaker.

- **Reviewed:** `git diff main...db2c34e`, the whole change, tests, docs and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, six passes. It reads and does not run code. The checks below were run for it.

**The major finding, F4:** without configured scopes, a group of `evidence_aggregate` mixed in events of an account that the analyst had left out, and nothing said so. The answer now warns, and the prompt tells the agent not to use such groups.

## For a person to look at

These logged choices decide how the safeguard works. The reviewer found all four sound, but no person has confirmed them. They are in `unattended-stops.md`.

| Entry | Choice |
|---|---|
| 12 | A reply can leave the evidence of a scope out, also when scopes are configured. The design allowed it only without configured scopes. |
| 14 | In the list of scopes, the length stands in place of an ID of more than 256 characters. |
| 17 | The same holds for the longest IDs when all in the list have more than 1,000 characters together. Four search limits in the prompt are lower. |
| 18 | Groups that can mix scopes get a warning, not a filter by scope. |

- **Entries 14 and 17 were deviations until `def4fc3`.** AC-3 lets a long list leave scopes out when it says how many and loses no status. The count was missing, and `def4fc3` added it.
- **Only the autopilot watcher kept 14, 17 and 18.** Entry 12 has no mark. To change a decision before the merge, run `aidlc autopilot review 20261227-typed-scopes`.
- **One reading of AC-3 to confirm:** an ID of 257 to 1,000 characters is not listed, also when it is the only long one.

## Accepted

- **F15:** nobody can confirm an entry in an unattended run. The table above is for that.
- **F31:** in `docs/product/manual.html`, the row for an account that does not match was not updated. It does not say that you can leave an account out, or that `--scope` needs a new session. The agent and `README.md` say both.

## Checks on the final code

Run on `db2c34e`. The benchmark ran on the code of `def4fc3`; no server code changed after it.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 2030 of 2030 tests pass |
| Build and tests, Linux, `node:22` container (Node 22.24.0), clean clone after `npm ci` | build passes; 2029 pass, 1 skipped. The skipped test, in `start-server.test.ts`, runs on macOS only |
| Trial merge with `main` at `d689854` | no conflict. `main` adds only two files of records, so the merged tree was not built or tested |
| `npm run benchmark`, 500,000 events | loading 5.6 s (target 60 s), slowest search 0.23 s (target 2 s), peak memory 1.2 GB |
| `npm audit` | 0 vulnerabilities |
| `evidence/`, `package-lock.json` | unchanged |

The new tests for F2, F3, F4, F5 and F19 were run on the code before each fix, and failed there, except two: one holds a sentence that already existed (F5), and one checks that a log cannot imitate a marker that did not exist yet (F3). The project has no lint or docs check, and `verify.command` is not set, so there is no test receipt.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 4 resolved | 5 open (what was checked) |
| Adversarial | 0 | 1 resolved | 3 resolved | 7 open (what was checked) |
| Project rules | 0 | 0 | 3 resolved, 2 accepted-risk | 1 open (what was checked) |
| Compliance | 0 | 0 | 0 | 6 open (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | Trust boundaries checked, no vulnerability found | security | info | info |
| F2 | Scopes are equal in more cases than AC-8 and the test results say | security | minor | resolved (52ad08a) |
| F3 | Entry 14 (long ID not listed) is sound, with two gaps left | security | minor | resolved (52ad08a) |
| F4 | Without configured scopes, evidence that the analyst left out is still counted unseen in every group | adversarial | major | resolved (52ad08a) |
| F5 | Entry 12 (leave out by a reply, also with configured scopes) weakens no stop, but no test holds its limits | adversarial | minor | resolved (52ad08a) |
| F6 | design.md contradicts the code in two places | adversarial | minor | resolved (52ad08a) |
| F7 | Every hunk traces to a task; claims checked against the code | adversarial | info | info |
| F8 | No findings — project rules | project rules | info | info |
| F9 | No pack installed | compliance | info | info |
| F10 | No stop became weaker through the fixes; no vulnerability found, second pass | security | info | info |
| F11 | Entry 17 is sound, but no rule says what the agent does with an ID that is not listed | security | minor | resolved (74bdba7) |
| F12 | The size test does not use the longest list that the two limits allow | adversarial | minor | resolved (74bdba7) |
| F13 | Entry 18 (a warning for mixed groups, not a filter) is sound | adversarial | info | info |
| F14 | Every hunk of the fix traces to a finding; claims checked again | adversarial | info | info |
| F15 | Four entries about the safeguard have no person behind them, and two records are stale | project rules | minor | accepted-risk |
| F16 | No pack installed — compliance, second pass | compliance | info | info |
| F17 | No findings — security, third pass | security | info | info |
| F18 | No findings — adversarial, third pass | adversarial | info | info |
| F19 | Entries 14 and 17 narrow AC-3, and the departure rule does not allow that as a logged deviation | project rules | minor | resolved (def4fc3) |
| F20 | No pack installed — compliance, third pass | compliance | info | info |
| F21 | The new prompt sentence stands between a stop rule and what it refers to | security | minor | resolved (ad842d3) |
| F22 | No findings — adversarial, fourth pass | adversarial | info | info |
| F23 | Entries 14 and 17 carry a watcher's mark from the fix commit, and entry 17 says its mark was taken out | project rules | minor | resolved (ad842d3) |
| F24 | No pack installed — compliance, fourth pass | compliance | info | info |
| F25 | No findings — security, fifth pass | security | info | info |
| F26 | No findings — adversarial, fifth pass | adversarial | info | info |
| F27 | The manual still describes the old account check, and one design difference is not recorded | project rules | minor | resolved (da8e0a5) |
| F28 | No findings — compliance, fifth pass | compliance | info | info |
| F29 | No findings — security, sixth pass | security | info | info |
| F30 | No findings — adversarial, sixth pass | adversarial | info | info |
| F31 | The manual's row for an account that does not match still assumes one account for all the evidence | project rules | minor | accepted-risk |
| F32 | No pack installed — compliance, sixth pass | compliance | info | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
- **A real session with the new prompt.** The tests read the wording and do not show that a model follows it. The requirements leave that to the evaluation runs of Stage 4.
- **The Docker images of the demo.**
