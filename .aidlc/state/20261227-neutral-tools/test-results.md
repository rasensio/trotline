# Test results: neutral tool names, filters and cross-class search

Every acceptance criterion has a test, and all tests pass on macOS and on Linux. No defect was found in the server. No code of the server changed in this phase.

A **class** is a kind of event, such as a sign-in or a DNS lookup.

## Test plan

- Trace each criterion of `requirements.md` to a test that names it.
- Add tests for what was weakly covered: the new field names in real bundles, existing bundles with both scope settings over all classes, and hostile arguments.
- Run the build and all tests on macOS, and on Linux with Node 22.
- Run by hand what no test runs: the 500,000-event measurement, the demo's Docker images, and one Claude Code session with the new names.

## Results

| Check | Result |
|---|---|
| macOS, Node 24.15.0: build, `npm test` | 58 files, 2,183 tests passed |
| Linux (arm64 container, `node:22`, Node 22.24.0): `npm ci`, build, tests | 58 files; 2,182 passed, 1 skipped (in `start-server.test.ts`) |
| `npm run benchmark`, 500,000 events (AC-27) | loading 5.8 s, slowest of 41 searches 0.30 s; targets are 60 s and 2 s. A second run: `docs/ARCHITECTURE.md` has the one from implementation, 5.7 s and 0.31 s |
| `docker compose run --rm --build tour` | exit 0, ran through all phases with no network |
| `docker compose --profile ai build investigate` | the image builds |
| `git diff main...HEAD` for `evidence/`, `package.json`, the lock file | empty |
| `npm audit` | 0 vulnerabilities |

### One Claude Code session with the new names

Claude ran it, at Rodrigo's standing request, on `evidence/sample-incident` with `adapters/claude-code/start.sh -- -p "…"` (model `claude-opus-5-6`). The question was what the actor `app-backend` did.

- It was offered the nine tools under their new names.
- It called `evidence_aggregate` twice and `evidence_search` once, each with `actor`. No call was refused.
- It reported 0 sign-ins, 7 API calls and 2 data access records, as AC-6 gives them.
- It said that these are 7 actions and not 9, because both S3 records share a request ID with a CloudTrail call (AC-13).
- It said that DNS and network records have no actor, so this search does not cover them (AC-10).

This is one question and one run. It shows that the names work, not that the model chooses tools as well as before. The published runs of Stage 4 measure that.

## Added in this phase

`tools/src/__tests__/neutral-tools-verification.test.ts`:

- No event of either bundle returns or lists an old field name (AC-4).
- The inventory counts equal those under the old keys of `account-state.json`, and `SEC_SCOPES` and `SEC_ACCEPT_UNKNOWN_SCOPE` give each source its status (AC-24).
- Wrong types, limits out of range, unknown values and an argument that declares a scope are refused, without a path or a stack trace. Injection, path and very long texts are only compared, and find nothing.

The first run of the inventory test failed because the test was wrong: it expected every type in the sample bundle, whose snapshot holds only users and data stores.

In five other test files, a comment now names the criterion that a test checks, because the gate cannot read the numbers from the helper `ac()`.

## Coverage

All 27 criteria are named in tests. The gate reports none without one.

## Not covered

- **A sign-in to the demo's agent container.** The image builds, but no investigation ran inside it. The session above ran on the host.
- **Role changes on real evidence.** No bundle holds one, so a made-up record tests that class.
- **S3 operations that do not say whether they change something**, such as `S3.EXPIRE.OBJECT`. `mutatingOnly` keeps them for both values, as AC-11 says for an access that does not say it.
