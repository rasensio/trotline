# Code review: gap words that only a statement of the gap earns

**Result:** the code is ready for a pull request. Five passes found no security fault and nothing critical. They found four major and ten minor faults. All are fixed except two minor ones, which are accepted. No question to a person is open.

- **Reviewed:** `git diff main...08c9c408`, the whole change, tests and records included. After it, only records of this instance changed, among them two sentences in the spec text and the design that the last pass asked for.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, five passes. It reads and does not run the tests. The checks below were run for it.

## What changed in the review phase

- **The gap words were made stricter again (F2 to F5, F12, F19, F24).** With the first set, advice such as "extend flow log coverage to all subnets" still passed with two keys, and so did claims that all is well. Such sentences are now in a test, and another test refuses a phrase that ends with an open "not" or "is".
- **`main` was merged, with a fifth answer key (F11).** The gap words of the Wexcombe key had the same weakness and were replaced too (entries 18 and 19 in `unattended-stops.md`).
- **The guide (F6, F13)** says what the test does not check, and that a pass can be wrong as well as a failure.
- **Records (F15, F26)** no longer claim more than the keys and the test hold.

## Worth knowing before the merge

- **Many fair reports fail for gaps.** Of 30 made-up fair reports that the words were not tuned on, 9 pass. It was 11 when Rodrigo kept option A, and 27 before this change. None of 66 careless ones passes, against 64 before.
- **The Wexcombe key is no better on made-up texts:** 1 of 10 unseen fair reports passes, against 2 of 10 before, and no careless one with either. Its new words stop two known sentences that scored 86.
- **Some phrases can still be earned wrongly (F13, F30).** "Versioning is not enabled on all buckets" earns one gap of the sample key. That alone does not pass.
- **The lists are long,** 71 to 368 phrases for each gap of the four changed keys.
- **No stored answer changed,** so none needs approval.

## Checks on the final code

Run on `af6f8787`. Only records of this instance changed after it.

| Check | Result |
|---|---|
| `npm run build`, `npx tsc --noEmit` | exit 0 |
| `npm test`, macOS, Node.js 24, in three parts | exit 0; 130 files, 5,507 tests pass |
| `npm audit` | 0 vulnerabilities |
| The new tests with the words from before each fix | fail: 45, 25, 9 and 12 cases |

**No test receipt exists,** because `verify.command` is not set. The project has no lint or docs check. Linux was not run here; "Build and test" on the pull request does that.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 0 | 5 |
| Adversarial | 0 | 4 resolved | 6 resolved, 1 accepted-risk | 5 |
| Project rules | 0 | 0 | 2 resolved, 1 accepted-risk | 5 |
| Compliance | 0 | 0 | 0 | 5 (No pack installed) |

## Findings

| Id | Title | Lens | Severity | Status |
|---|---|---|---|---|
| F1 | No findings — security | security | info | open |
| F2 | Remediation advice alone still passes the score for gaps in the demo and Northgate keys | adversarial | major | resolved (3219528) |
| F3 | Several gap words have no lack in them, so a report that claims full visibility scores 100 for gaps | adversarial | major | resolved (3219528) |
| F4 | General doubt earns the gap on logging, against the README's own rule | adversarial | minor | resolved (3219528) |
| F5 | One phrase earns two gaps of the sample key | adversarial | minor | resolved (3219528) |
| F6 | The test applies the rule to one hand-written report per key, while the guide says it checks the rule | adversarial | minor | resolved (3219528) |
| F7 | No findings — trace of hunks to tasks | adversarial | info | open |
| F8 | No findings — project rules | project rules | info | open |
| F9 | No findings — compliance | compliance | info | open |
| F10 | No findings — security, second pass | security | info | open |
| F11 | The test holds every key except Larkfield to the strict rule, and `main` now has a fifth key that breaks it | adversarial | major | resolved (d5107e8d) |
| F12 | Some gap words still have no lack in them, or stop at "not", so claims that all is well earn gaps | adversarial | major | resolved (d5107e8d) |
| F13 | Advice or a careless claim that is worded with the lack still passes, and the README warns only of wrong failures | adversarial | minor | resolved (d5107e8d) |
| F14 | No findings — fixes of F2 to F6 and trace of hunks, second pass | adversarial | info | open |
| F15 | Three records say more about the words than the keys hold | project rules | minor | resolved (b7fc8248) |
| F16 | No findings — project rules, second pass | project rules | info | open |
| F17 | No findings — compliance, second pass | compliance | info | open |
| F18 | No findings — security, third pass | security | info | open |
| F19 | Some gap words still break the rules of "Writing gap words", most of them in the Wexcombe key | adversarial | minor | resolved (b7fc8248) |
| F20 | No findings — fixes of F11 to F13, criteria and trace of hunks, third pass | adversarial | info | open |
| F21 | No findings — project rules, third pass | project rules | info | open |
| F22 | No findings — compliance, third pass | compliance | info | open |
| F23 | No findings — security, fourth pass | security | info | open |
| F24 | Some gap words still stop at a denial or a verb that the ending test does not list | adversarial | minor | resolved (af6f8787) |
| F25 | No findings — fixes of F15 and F19, criteria and trace of hunks, fourth pass | adversarial | info | open |
| F26 | Four texts say that a test refuses any word that stops at a verb or its denial, and the test checks 13 endings | project rules | minor | resolved (af6f8787) |
| F27 | No findings — project rules, fourth pass | project rules | info | open |
| F28 | No findings — compliance, fourth pass | compliance | info | open |
| F29 | No findings — security, fifth pass | security | info | open |
| F30 | A few gap words still name no log, or stop at a preposition | adversarial | minor | accepted-risk |
| F31 | No findings — fixes of F24 and F26, criteria and trace of hunks, fifth pass | adversarial | info | open |
| F32 | No findings — project rules, fifth pass | project rules | info | open |
| F33 | Three texts say that no gap word ends with a form of "do", and three words of the Wexcombe key end with "did" | project rules | minor | accepted-risk |
| F34 | No findings — compliance, fifth pass | compliance | info | open |

An `info` block says what was checked. Its "open" asks for nothing.
