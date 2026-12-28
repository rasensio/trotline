# Test results: remove live AWS access

## Test plan

The criteria are in `requirements.md`. Automated tests cover them in the repository's Vitest suite. Testing added no test files: the tests written in implementation cover every criterion, and `code-complete.md` records that each new check was made to fail once. Testing ran the suite again and then ran the three things implementation had not checked: Linux with Node 22, the Docker images, and a real Claude Code session.

## Results

| Run | Result |
|---|---|
| `npm run build`, `npm test` on macOS, Node 24.15.0 | 12 files, 198 tests, all pass |
| The same on Linux (arm64), Node 22.24.0, in a container, from the committed files | 12 files, 198 tests, all pass |
| `npm audit` | no vulnerabilities, so no new advisory |
| Docker `demo` and `agent` images | both build |
| Guided tour in the `demo` image, no network, read-only filesystem | runs to the end, exit 0 |
| Server in the `demo` image with `SEC_BACKEND=aws` | exit 1 with the "Live AWS access was removed" message |
| Server in the `demo` image with no network | starts on the offline bundle and answers MCP requests |
| `agent` image | no `@aws-sdk` or `@smithy` folder, no `aws` command, no `AWS_*` variable |
| `adapters/claude-code/start.sh -- -p … --model sonnet`, Claude Code 2.1.358, sample bundle | exit 0; the 8 tools listed are all `sec_tools`; a tool call returned account `111122223333` and its 114 events |

The only files in the images that name the AWS package or the removed backend are compiled tests under `dist/`. The build compiled tests into `dist/` before this change too.

The Claude Code session used the Claude login on this laptop. Rodrigo's standing instruction of 2026-12-28 allows this for autopilot's hand checks. Claude ran it, not a person.

## Run again in review

The review changed the agent prompt, three guides and the guide tests, and asked for the Linux and Docker evidence (code-review F3, F4). Claude ran every check again on commit `a509f04`. Later commits up to the review record change only this instance's records.

| Command | Result |
|---|---|
| `npm run build`, `npm test` on macOS, Node 24.15.0 | exit 0; 12 files, 199 tests |
| `npm ci`, `npm run build`, `npm test` in `node:22-bookworm-slim` (Node 22.24.0, arm64), from `git archive a509f04` | exit 0; 12 files, 199 tests |
| `docker build --target demo .` and `docker build --target agent .` | exit 0 for both |
| `demo` image: `tour --no-pause`, no network, read-only | exit 0 |
| `demo` image: `server` with `SEC_BACKEND=aws` | exit 1, "Live AWS access was removed" |
| `demo` image: `server`, no network, one MCP `tools/list` request | exit 0; ready with `backend=local`; 8 tools |
| `agent` image: search for `@aws-sdk`, `@smithy` and `aws-sdk` folders, the `aws` command and `AWS_*` variables | none found |
| `start.sh -- -p … --model sonnet` on the sample bundle, naming account `999988887777`, which the bundle does not contain | exit 0; Phase 1 blocked, and it asked for a new session with the right evidence, not for a reconnect |

The two test images had their own tags and were removed afterwards.

## Coverage

| Criteria | Evidence |
|---|---|
| AC-1, AC-2 | `no-live-aws.test.ts` |
| AC-3, AC-4 | `start-server.test.ts`, `local-bundle.test.ts` |
| AC-5, AC-15, AC-16 | `start-server.test.ts` |
| AC-6, AC-7 | `start-server.test.ts`, `no-live-aws.test.ts` |
| AC-8 to AC-12 | `guides.test.ts` |
| AC-13, AC-14 | below |

```ac-coverage
AC-13: evaluation/__tests__/reference-results.test.ts passes on macOS and Linux (95 tests); `git diff 71f1548 HEAD -- evaluation evidence` is empty
AC-14: account.test.ts, time-window.test.ts and local-bundle.test.ts pass; the diff against 71f1548 removes only the live cases (two AwsReadOnlyBackend.account, two AwsReadOnlyBackend coverage, one "aws without region")
```

## Security checks

- **Refusals:** `SEC_BACKEND=aws` in three letter cases, with and without a bundle, and each removed `start.sh` option are tested, and none starts a server or Claude Code.
- **No path to AWS:** the tests fail on an AWS package import, an AWS package in either package file, and an `AWS_*` variable in code, scripts or adapters.

## Finding, not fixed

**The launcher runs shell code held in `USER` (low, older than this change).** When `HOME` is missing, `bin/sec-tools-server.sh` runs `eval echo "~${USER}"`. Testing started it with `USER='$(touch <file>)'` and no `HOME`, and the file was created. The same line is in the launcher at `71f1548`, before this change. `USER` comes from the host that starts the script, and that host can already run any command, so this crosses no permission boundary. It is left as it is because the roadmap item is about removing AWS. The review phase should decide whether it needs its own roadmap item.

## Gaps

- The guide search knows only the listed wording. A new description of live AWS in other words would pass.
- The `agent` image was not signed in to Claude, so no investigation ran inside it. The real session ran on the host.
- `.aidlc/config.yaml` sets no `verify.baseline.command`, so no baseline run was made.

## System diagram

Not applicable here: the template has a deployment phase.
