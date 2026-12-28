# Code review: originals, missing fields and unreadable records

**Result:** no critical and no major finding. Of seven minor findings, five are fixed and two are accepted with a reason. The server code did not change during the review.

- **Reviewed:** `git diff main...7ff7b32`, the whole change, tests, docs and records included. Only this instance's records changed after it.
- **Reviewer:** `aidlc-reviewer` in a fresh context each time, on `claude-fable-5-2`, three passes. It reads and does not run code; the checks below were run for it.

The most useful finding was about size. A DNS search for `s3` in the sample was already longer than Claude Code shows before this change, and gaps made it longer. The investigator prompt now asks for 22 DNS records at a time instead of 30 (F4).

## A person still has to decide

**The changed stored answers need approval before the merge.** The review does not replace it. See question 2 in `requirements-questions.md`; `deployment-record.md` lists the four kinds of difference and their number of files.

## Checks on the final code

Run on `7ff7b32`, or on `877e79a`, which has the same code.

| Check | Result |
|---|---|
| Build and tests, macOS, Node 24.15.0 | build passes; 1245 of 1245 tests pass |
| Build and tests, Linux, `node:22` container (Node 22.24.0), clean clone after `npm ci` | build passes; 1244 pass, 1 skipped. The skipped test runs on macOS only |
| `compare-answers.mjs` against `80a21ba` | no difference other than the four kinds |
| Scorer samples | good report passes (100), weak report fails (23) |
| `npm audit` | 0 vulnerabilities |
| `evidence/`, `package.json`, `package-lock.json` | unchanged |

The project has no lint or docs check, and `verify.command` is not set, so there is no test receipt.

## Counts

| Lens | Critical | Major | Minor | Info |
|---|---|---|---|---|
| Security | 0 | 0 | 1 accepted-risk | 3 open (nothing found) |
| Adversarial | 0 | 0 | 3 resolved, 1 accepted-risk | 1 resolved, 2 open (fixes confirmed) |
| Project rules | 0 | 0 | 2 resolved | 3 open (nothing found) |
| Compliance | 0 | 0 | 0 | 3 open (No pack installed) |

## Findings

| Id | Title | Lens | Status |
|---|---|---|---|
| F1 | No findings — security | security | info |
| F2 | One colliding record ID stops a whole source, and the ID has a 2^64 collision bound | security | accepted-risk: needs about 2^64 hash calls and exact control of two whole log lines, and the effect is a loud error, not hidden evidence |
| F3 | Hunks traced and criteria checked | adversarial | info; a wrong number in a test comment is resolved (4147517) |
| F4 | The `dns_search` limit of 30 leaves about 1,500 characters, and was not checked with gaps as flow logs were | adversarial | resolved (4147517), with a test |
| F5 | The deployment record understates what a consumer of the answers has to change | adversarial | resolved (4147517), docs only |
| F6 | `docs/product/architecture.html` still says eight tools in its diagram and its label | project rules | resolved (4147517), with a test |
| F7 | No findings — project rules | project rules | info |
| F8 | No findings — compliance | compliance | info |
| F9 | No findings — security, second pass | security | info |
| F10 | Resolved findings confirmed, second pass | adversarial | info |
| F11 | The test for F4 does not check that the answer holds as many records as the limit | adversarial | resolved (877e79a), in the test itself |
| F12 | The knowledge entry for the reference results still says eight tools | project rules | resolved (877e79a), description only |
| F13 | No findings — project rules, beyond F12 | project rules | info |
| F14 | No findings — compliance, second pass | compliance | info |
| F15 | No findings — security, third pass | security | info |
| F16 | Resolved findings confirmed, third pass | adversarial | info |
| F17 | No test guards the `network_search` limit of 40 | adversarial | accepted-risk: only the prompt reads it, and the longest case measured is 48,052 characters, `coverage` included |
| F18 | No findings — project rules, third pass | project rules | info |
| F19 | No findings — compliance, third pass | compliance | info |

## Not seen yet

- **"Build and test" on GitHub.** The pull request runs it.
- **This change together with the newest `main`.** The two conflict in `docs/ocsf-aws-mapping.md`. A trial merge before the review's fixes passed all tests; `deployment-record.md` says how to resolve it.
