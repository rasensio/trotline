# Test results: neutral tool names, filters and cross-class search

Every acceptance criterion has a test, and all tests pass on macOS and on Linux. No defect was found in the server. No code changed in this phase.

A **class** is a kind of event, such as a sign-in or a DNS lookup.

This is the second run of the testing phase. Amendment 1 corrected the prompt (AC-28) after the code review, so every check ran again on 2026-12-29, at commit `07e11a6`. Since the first run, only the prompts and `neutral-prompts.test.ts` changed.

A **class** is a kind of event, such as a sign-in or a DNS lookup.

## Test plan

- Trace each criterion of `requirements.md` to a test that names it.
- Test what the prompts must say (AC-28) in `neutral-prompts.test.ts`, which also shows that it fails when a sentence is lost or an old one is put back.
- Run the build and all tests on macOS, and on Linux with Node 22.
- Run by hand what no test runs: the 500,000-event measurement, the demo's Docker images, and Claude Code sessions with the corrected prompt.

## Results

| Check | Result |
|---|---|
| macOS, Node 24.15.0: build, `npm test` | 58 files, 2,216 tests passed |
| Linux (arm64 container, `node:22`, Node 22.24.0): `npm ci`, build, tests | 58 files; 2,215 passed, 1 skipped (in `start-server.test.ts`) |
| `npm run benchmark`, 500,000 events (AC-27), twice | loading 8.0 s and 26.6 s, slowest of 41 searches 1.63 s and 1.79 s; targets are 60 s and 2 s |
| `docker compose run --rm --build tour` | exit 0 |
| `docker compose --profile ai build investigate` | the image builds |
| `git diff main...HEAD` for `evidence/`, `package.json`, the lock file | empty |
| `npm audit` | 0 vulnerabilities |

Both benchmark runs met the targets, but were slower than the 0.54 s that `docs/ARCHITECTURE.md` records. The load average of the laptop was about 14 at the second run, and no code of the server changed since that measurement, so load is the likely cause. It was not proven: no run on an idle laptop was made.

### Two Claude Code sessions with the corrected prompt

Claude ran them, at Rodrigo's standing request, on `evidence/sample-incident` with `adapters/claude-code/start.sh -- -p "…"` (model `claude-opus-5-6`). Both asked how many API calls the evidence records and which actor did the most, without naming an actor. A count of the CloudTrail file gives 114 calls, 107 of them by `ci-deploy-svc`.

| | Session 1 | Session 2 |
|---|---|---|
| Question also said | counting only, do not stop for approval | the case is account 111122223333 |
| Answer | 114 calls, 107 by `ci-deploy-svc` | the same |
| S3 access records | not added to the count | not added to the count |
| Unknown scope | said that the S3 records name no account | stopped, and asked to decide on `s3Access` and `dns` |

- In both, the agent limited `evidence_aggregate` with `classes`, so it did not take a count over all logs for a count of API calls. This was the risk of the old wording.
- In session 1, the first count included data access, and the answer also said that with S3 requests the AWS Config role would lead, with 135 records. Those records have an unknown scope, which the prompt says not to analyze. The question had told the agent not to stop. Session 2, without that sentence, kept to the rule.

These are two runs of one question. They do not show that a model follows the prompt in every case. The published runs of Stage 4 measure that.

The first run of this phase held one more session, with the earlier wording: a question about the actor `app-backend`. It returned 0 sign-ins, 7 API calls and 2 data access records, as AC-6 gives them.

## Tests added in the first run of this phase

`tools/src/__tests__/neutral-tools-verification.test.ts`:

- No event of either bundle returns or lists an old field name (AC-4).
- The inventory counts equal those under the old keys of `account-state.json`, and `SEC_SCOPES` and `SEC_ACCEPT_UNKNOWN_SCOPE` give each source its status (AC-24).
- Wrong types, limits out of range, unknown values and an argument that declares a scope are refused, without a path or a stack trace. Injection, path and very long texts are only compared, and find nothing.

The first run of the inventory test failed because the test was wrong: it expected every type in the sample bundle, whose snapshot holds only users and data stores.

In five other test files, a comment now names the criterion that a test checks, because the gate cannot read the numbers from the helper `ac()`.

## Coverage

All 27 active criteria are named in tests. The gate reports none without one.

## Not covered

- **A sign-in to the demo's agent container.** The image builds, but no investigation ran inside it. The sessions above ran on the host.
- **Role changes on real evidence.** No bundle holds one, so a made-up record tests that class.
- **S3 operations that do not say whether they change something**, such as `S3.EXPIRE.OBJECT`. `mutatingOnly` keeps them for both values, as AC-11 says for an access that does not say it.
