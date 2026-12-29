# Code review: compact results that say what they leave out

**Result:** the change is ready for a pull request. The review found nothing critical or major. Of the seven minor findings, four are fixed, two are accepted and one was wrong.

- **Reviewed:** `git diff main...19e0fee`, the whole change, tests, docs and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, two passes. It reads and does not run code. The checks below were run for it.
- **Stored results:** the 159 changed files in `evaluation/reference-results/` were sampled, not read in full. A test compares every event in them with the answers frozen before the change.

## What the review changed

- **The list of left-out names keeps its limit of 600 characters** when a name holds a secret. The marker that hides a secret can be longer than the secret, and planted names could make the list more than three times as long (F1).
- **A field in which a name is written twice is named**, and a secret in the value that parsing loses is reported (F4).
- **Three slow tests have 30 seconds** in place of 5. They failed by timeout on a busy laptop (F5).
- **The docs** say these rules, and say correctly what the benchmark measures (F4, F8).

## Checks on the final code

All on `833a345`, the last commit that changes anything outside this instance's records.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 2333 of 2333 tests pass |
| Build and tests, Linux, `node:22-bookworm` container | build passes; 2332 pass, 1 skipped. The skipped test runs on macOS only |
| `npm audit` | 0 vulnerabilities |
| 500,000 events, one run | loading 5.8 seconds, slowest search 0.30, slowest later part 0.14 |
| "Build and test" on GitHub | not run yet; needs the pull request |

Before the fixes, `npm test` on macOS failed at a load of about 30: 3 of 2331 tests ran into the 5-second limit. With a longer limit they passed.

The real Claude Code session in `test-results.md` ran before the fixes. It was not repeated: they change only records with a repeated name, or with a secret in the name of a field.

## Findings by lens

| Lens | Minor | Info |
|---|---|---|
| Security | 1 resolved | 2 |
| Adversarial | 2 resolved, 2 accepted, 1 rejected | 2 |
| Project rules | 1 resolved | 2 |
| Compliance | No pack installed | 1 |

An info entry says what was checked and asks for nothing.

| ID | Finding | Lens | Status |
|---|---|---|---|
| F1 | Names in `notShown` can take several times 600 characters once secrets are hidden | security | resolved (833a345) |
| F2 | Trust boundaries checked | security | info |
| F3 | A record that writes `false` as its account is taken as shown when the scope is unknown | adversarial | rejected: the scope is never unknown then |
| F4 | A value under a repeated field name is neither shown nor named, and its secret is not reported | adversarial | resolved (833a345) |
| F5 | Three tests pass the default 5-second limit on a busy machine | adversarial | resolved (833a345) |
| F6 | The size test is in `evaluation/__tests__/`, and AC-12 names `tools/src/__tests__/` | adversarial | accepted-risk: only the folder differs |
| F7 | Tracing and tests checked | adversarial | info |
| F8 | `docs/ARCHITECTURE.md` still says the benchmark times include hiding secrets | project rules | resolved (833a345) |
| F9 | Other project rules checked | project rules | info |
| F10 | No pack installed | compliance | info |
| F11 | The new code of 833a345 read against hostile input | security | info |
| F12 | A number that parsing changes is shown changed, and its field is not named | adversarial | accepted-risk: rounded before this change too, and `get_original` returns the digits as written |
| F13 | Resolved findings, F3, F6, tracing and tests checked again | adversarial | info |
| F14 | Project rules checked again | project rules | info |
