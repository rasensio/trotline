# Test results: stop the server launcher from running shell code in USER

## Test plan

The launcher tests are in `tools/src/__tests__/start-server.test.ts`. They run the real `bin/sec-tools-server.sh` with a reduced environment against a freshly compiled copy of the server. `USER` is untrusted input, so most of them are negative security tests.

| Criterion | What is tested |
|---|---|
| AC-1 | The script contains no `eval`. The AC-2 tests check by behavior that nothing else executes `USER`. |
| AC-2 | No file is created, the warning appears and the server starts for: three kinds of shell code, an unknown name, `-x`, `-P`, `-sfiles`, a name with a line break, 10,000 characters, `../../etc`, `<name>/..`, `Shared` and a numeric user ID, also with a `+` or a space before it, and ` -2`. |
| AC-3 | With no `HOME`, the current user's folder is found, also when the full name contains a colon and, on macOS, when another `getent` does not know the account. |
| AC-4 | The full `npm test` run. |
| AC-5 | With `HOME` set to a missing folder, the current user's folder is found. |
| AC-6 | With no `HOME`, `root`'s folder is found. |

```ac-coverage
AC-4: `npm test` passes on macOS and Debian, see Results
```

## Added in this phase

Five AC-2 values: `-P`, `-sfiles`, the line break, the long value and `../../etc`. The existing `-x` case passed even without the refusal of a leading `-`. `-P` (macOS `id`) and `-sfiles` (Linux `getent`) are read as options and print a record, so they need that refusal. No product code changed.

## Results

| Where | All tests | Launcher test file |
|---|---|---|
| macOS, Node 24.15.0, `/bin/bash` 3.2 | 460 of 460 pass | 33 of 33 pass |
| Linux `node:22` (Debian), bash 5.2 | 460 of 460 pass | included |
| Linux `node:22-alpine`, bash 5.3 added | 456 pass, 4 fail | 33 of 33 pass |

The 4 Alpine failures are in `ocsf-schema.test.ts`: the image has no `git` (`spawnSync git ENOENT`). The same 4 tests fail there on `main`. They are unrelated to this change.

**The tests can fail.**

| Breakage, in a temporary copy | Result |
|---|---|
| The launcher from `main`, on macOS | 8 tests fail: AC-1 and seven AC-2 values |
| The launcher from `main`, on Linux | AC-1 and the AC-2 tests fail; on Linux `main` also stops on unknown names |
| The leading `-` refusal removed, macOS | the `-P` test fails |
| The leading `-` refusal removed, Debian | the `-sfiles` test fails |
| The leading `-` refusal removed, Alpine | none fails: no tried value is harmful with its `getent` |

The breakages listed in `code-complete.md` (wrong field, no number check, `eval` put back) were not repeated.

**End to end.** The built server was started through the launcher with `env -i`, `PATH=/usr/bin:/bin` and no `HOME`, then sent an MCP `initialize` and `tools/list`. With the current user it resolved the home folder and listed 8 tools. With `;touch <file>` after the name it warned, listed 8 tools and created no file. This stands in for a host that omits `HOME`; no real MCP host was used.

**Dependency audit.** `npm audit`: 0 vulnerabilities.

## After the review fixes

Review changed `account_home` and added five tests (code-review F2, F3 and F4). The tables above are from before that. The runs were repeated with the fixes:

| Where | All tests |
|---|---|
| macOS, Node 24 | 465 of 465 pass |
| Linux `node:22` (Debian) | 464 pass, 1 skipped |
| Linux `node:22-alpine`, bash and git added | 464 pass, 1 skipped |

The skipped test needs `id -P`, which only macOS has. Before the fixes, the F3 and F4 tests failed on macOS. With only digits refused, the three new number values fail on macOS. With the leading `-` refusal removed, the `-P` test still fails there. The end-to-end run with an MCP client was not repeated.

## Findings

No defect found in the change.

## System diagram

Not applicable: the instance has a deployment phase and drew no diagram.
