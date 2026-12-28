---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** bin/sec-tools-server.sh:22-50
- **Issue:** Read `git diff main...HEAD` at 0ab833f against `.aidlc/guidance/secure-defaults.md`; no vulnerability found.
  - **Trust boundary:** the only one the diff touches is the `USER` environment variable reaching subprocess construction.
  - **`USER` is never executed:** the `eval` is gone and nothing replaces it. `USER` appears only as the quoted left side of two `[[ ]]` comparisons and as one quoted argument to `getent passwd` or `/usr/bin/id -P`.
  - **Options and numbers:** a leading `-` is refused before either command sees it. Values made only of digits, `+`, `-` and whitespace are refused, which covers what `strtol`/`strtoul` in `id` and `getent` would take as a user ID.
  - **Path traversal:** the `/Users/$USER` fallback is removed, so `USER` no longer forms a path and `../../etc` cannot resolve to a folder.
  - **Output handling:** the lookup result goes through `read`, never through a second expansion, and the caller still checks `-d` before it exports `HOME`.
  - **Other boundaries:** no secret, credential, permission, network call, deserialization or dependency changes. `npm audit` on 0ab833f exited 0 with 0 vulnerabilities.
  - **Not run by me:** this agent's shell is limited to `git diff` and `git log`, so the launcher was read, not executed. The behavioural evidence is `npm test` on 0ab833f (exit 0, 460 tests, macOS) and the Linux runs recorded in `test-results.md`, which were not repeated in this phase.
- **Suggestion:** None.
- **Status:** open

## F2: Part of the number refusal is not covered by any test [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** bin/sec-tools-server.sh:27; tools/src/__tests__/start-server.test.ts:146-160
- **Issue:** The class `[!0-9+[:space:]-]` refuses digits, `+`, `-` and whitespace, but the only numeric test value is `String(uid)`, which is digits alone. With `+`, `[:space:]` and `-` removed from the class, all 13 AC-2 cases would still pass. Values such as `+<uid>`, ` <uid>` and ` -2` would then reach `id`/`getent`, whose `strtol`/`strtoul` accept a leading sign and whitespace, and resolve a folder for a value that is not an account name (AC-2). `design.md` ("Checked before writing this") lists `0`, `+0` and `+` as values that must now warn, so the behaviour is intended but unguarded. This comes from reading the test list; the removal was not run.
- **Suggestion:** Add `+${uid}`, a space followed by `${uid}`, and ` -2` to the `it.each` list in the AC-2 test.
- **Status:** resolved (4ace7a2)

## F3: A colon in the account's full name makes the lookup read the wrong field [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** bin/sec-tools-server.sh:29 and :32
- **Issue:** Both lookups split the record on `:` and count fields from the left: field 6 for `getent`, field 9 for `id -P`. The full-name field comes before the home folder in both records. On macOS the full name is free text, and a directory service on Linux can return one with a colon. In that case `home` receives a later piece of the name or the folder's neighbour, the `-d` check fails, and the launcher warns instead of restoring `HOME`. On `main` the first attempt was tilde expansion, which does not parse the record, so this is a regression for such accounts (AC-3). The failure is safe: a warning and a start. Not run; no account with such a name was available to this agent.
- **Suggestion:** Take the home folder from the right, where it is the second-to-last field in both formats: read the whole line, drop the last `:`-separated field, then keep what follows the last remaining `:`. Otherwise accept the risk with one line in `design.md`, Risks.
- **Status:** resolved (4ace7a2)

## F4: `getent` is taken from PATH, so a Mac with a third-party `getent` skips the `id -P` lookup [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** bin/sec-tools-server.sh:28-33
- **Issue:** The branch is chosen by `command -v getent`, not by platform, and the two lookups are exclusive. `design.md` decision 2 calls `id` by its full path because another `id` can come first in `PATH` on a Mac; the same reasoning is not applied to `getent`. If a package manager's `getent` is on `PATH` on macOS and prints nothing or another format for the name, `/usr/bin/id -P` is never tried and the home folder is not found. `main` reached the folder through tilde expansion regardless. The tests cannot see this: they fix `PATH` to `${nodeOnly}:/usr/bin:/bin`. The outcome is the warning and a start, not a failure.
- **Suggestion:** When `getent` yields no folder, fall through to `/usr/bin/id -P` if that file is executable, instead of `else`. Otherwise add the case to `design.md`, Risks, next to the Linux-without-`getent` row.
- **Status:** resolved (4ace7a2)

## F5: The decision register entry traces to no task, and `design.md` says there is none [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/launcher-account-lookup.yaml (whole file, commit 3f24bfc); .aidlc/state/20261228-launcher-eval/design.md:86
- **Issue:** Commit 3f24bfc adds `launcher-account-lookup.yaml` to the decision register. The same commit's `design.md` ends its decisions with "None of these is project-wide, so there is no decision register entry." No task in `tasks.md` and no criterion asks for the file, and no other record mentions it. Its `source` is `bin/sec-tools-server.sh` and its `lastVerified` is 2026-12-28T16:05:49Z, before the code it describes was committed in 8671f41 at 16:08Z. Its description does match the code at HEAD. Rated minor because it is a record and changes no behaviour.
- **Suggestion:** Either remove the entry, or keep it and correct the sentence in `design.md` in the same commit. A docs-only fix needs no test.
- **Status:** resolved (4ace7a2) — records only, so no test; the entry stays and `design.md` names it

## F6: `requirements.md` cites the wrong line for `set -euo pipefail` [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261228-launcher-eval/requirements.md:13
- **Issue:** "What happens today" says the failed `getent` ends the script because of "`set -euo pipefail`, line 14". That statement is on line 13 of `bin/sec-tools-server.sh`, at HEAD and on `main`, since the diff changes nothing above line 19. Line 14 is the `REPO_ROOT` assignment. The other line numbers in that section (26, 30, 32, 34) and in `design.md` (26-42, 27-37) match the file on `main`. The other record claims I checked hold:
  - `code-complete.md`: `account_home` equals the `design.md` text word for word.
  - `test-results.md`: 17 new tests, 33 in the launcher file, 460 in total.
  - `deployment-record.md`: CI runs on Ubuntu only, so the macOS lookup is tested only on the development machine.
- **Suggestion:** Change "line 14" to "line 13", or accept as is; nothing depends on it.
- **Status:** resolved (4ace7a2) — records only, so no test

## F7: `design.md` does not state why `USER` gets no allowlist or length limit [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** bin/sec-tools-server.sh:27; .aidlc/state/20261228-launcher-eval/design.md, Design decisions 3
- **Issue:** `.aidlc/guidance/secure-defaults.md`, Input Validation, says "Use an allowlist approach for accepted values when possible" and "Enforce maximum length, type, and format constraints on every input field", and that "Deviations require explicit justification in the design artifact". The check on `USER` is a deny-list (leading `-`, numeric forms) with no length limit. Decision 3 explains what is refused and why `--` and a name comparison were rejected. It does not say why an allowlist of name characters or a maximum length was not used. A reason likely exists, since macOS account names can hold spaces and directory names can hold `\` or `@`, and the 10,000-character test shows a long value is harmless.
- **Suggestion:** Add one sentence to decision 3 giving that reason, or add a length limit. No code change is required for safety.
- **Status:** resolved (4ace7a2) — records only, so no test

## F8: The test helper `PATH` is a function named like a constant [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** tools/src/__tests__/start-server.test.ts:142
- **Issue:** `.aidlc/context/style-guide.md` gives camelCase as the naming convention. The file uses upper case for constant values (`ROOT`, `READY`, `RUN_LIMIT_MS`) and camelCase for helper functions (`offline`, `launch`, `resolvedTo`). `const PATH = () => ...` is a function in upper case, called as `PATH()`. The rest of the diff follows the guide: 2-space indentation, and `account_home` matches the script's existing `node_major` and `find_node`. The other always-read layers (accessibility, api-conventions, lessons-digest) have nothing that applies to a shell launcher; the digest has no entries. There is no constitution.
- **Suggestion:** Rename it to `reducedPath`, or accept as is.
- **Status:** resolved (4ace7a2) — a rename in a test, so no test of its own

## F9: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that no compliance check was run for that reason, so there are no controls to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
