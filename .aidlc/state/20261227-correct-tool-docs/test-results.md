# Test results: correct the flow-log statement in the workflow guide

## Test plan

The criteria are in `requirements.md`. The three tests written in implementation, in `tools/src/__tests__/guides.test.ts` (AC-1 once for each guide, and AC-2), cover both. Testing added no test files. It ran the whole suite on macOS and Linux, ran the new tests against the old guide, searched both folders by hand, and checked the guide's new statement against the running tool server.

## Results

| Run | Result |
|---|---|
| `npm run build`, `npm test` on macOS, Node 24.15.0, at `40be90a` | 12 files, 202 tests, all pass |
| `npm ci`, `npm run build`, `npm test` in `node:22-bookworm-slim` (Node 22.24.0, arm64), from `git archive 40be90a` | 12 files, 202 tests, all pass |
| `npm audit` | no vulnerabilities, so no new advisory |
| The new tests with `workflow/README.md` as it was at `c82c064` | the AC-1 case for that guide and the AC-2 case fail; the AC-1 case for `docs/ARCHITECTURE.md` passes, as that guide was already correct |
| `network_search` on the built server, `evidence/sample-incident` bundle | returns flow records |
| The same on a copy of that bundle without `flow-logs.jsonl` | no error; `count: 0` |

### Repeated in review, at `01c04be`

Review changed the AC-2 check and added five cases that test it (`code-review.md`, F3, F4 and F8).

| Run | Result |
|---|---|
| `npm run build`, `npm test` on macOS, Node 24.15.0 | 12 files, 207 tests, all pass |
| `npm ci`, `npm run build`, `npm test` in `node:22-bookworm-slim` (arm64), from `git archive 01c04be` | 12 files, 207 tests, all pass |
| `npm audit` | no vulnerabilities |
| `guides.test.ts` with `workflow/README.md` as it was at `c82c064` | the AC-1 case for that guide and the AC-2 case fail |
| Each new case with the check as it was before its fix | all five fail |

## Coverage

| Criterion | Evidence |
|---|---|
| AC-1 | `guides.test.ts`, one case for each of the two guides; the server runs above |
| AC-2 | `guides.test.ts`; a search of `workflow/` and `docs/` for flow logs, network telemetry and `network_search`, which found no statement that they are not read |

Both folders hold only Markdown and HTML files, and the AC-2 test reads both kinds.

**Security tests:** none added. The change is text and a test, and touches no trust boundary.

## Finding, not fixed

**A bundle without flow logs is reported as `available: true` (older than this change).** `network_search` then returns `count: 0`, the same as when the logs hold no match. `workflow/system-prompt.md:34-35` says an unavailable source reports `available: false`. The corrected guide is still right, because it calls any empty result a visibility gap. Changing the tool is out of scope. The backlog item `20261227-list-sources` would report the event count for each source.

## Gaps

- The AC-2 test knows only some wordings. The same error in other words, such as "flow logs are ignored", would pass. `design.md` accepts this risk.
- `.aidlc/config.yaml` sets no `verify.baseline.command`, so no `aidlc verify --baseline` run was made. The run against the old guide above was made by hand.
- No agent session ran. The change is to a guide that the agent prompt is not built from.

## System diagram

Not applicable here: the template has a deployment phase.
