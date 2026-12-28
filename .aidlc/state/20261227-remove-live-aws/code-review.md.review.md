---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: The launcher runs shell code held in USER when HOME is missing [minor] [accepted-risk]
- **Lens:** security
- **Severity:** minor
- **Section:** bin/sec-tools-server.sh:30
- **Issue:** `eval echo "~${USER}"` expands `USER` before `eval`, so a value such as `x; command` runs as shell code. It runs only when `HOME` is unset or not a directory (line 26). Trust boundary: the environment the MCP host gives the launcher. It is not rated critical because whoever sets that environment also sets `PATH`, from which the launcher takes `node` first (line 57), and `BASH_ENV`, so they can already run any command as the same user. No permission boundary is crossed. This change does not make it worse or more reachable: lines 26 to 37 are context lines in the diff, the condition is the same as on `main`, and the removed AWS code sat after this block. The new tests enter this path only with the real user name. What did change is the reason for the line: the home folder is now needed only to find a Node.js under nvm, Volta or asdf.
- **Suggestion:** Replace the `eval` in this change or in its own roadmap item; either is defensible. A small fix: accept `USER` only when it matches `^[A-Za-z_][A-Za-z0-9_.-]*$` before line 30, or drop the `eval` and keep the `getent` and `/Users/$USER` lookups. Add a case to `start-server.test.ts` that starts the launcher with no `HOME` and a `USER` holding a command, and expects no side effect. If it is left, mark it `accepted-risk` with that reason and name the roadmap item.
- **Status:** accepted-risk — older than this change and not made worse by it; whoever sets `USER` for the launcher also sets `PATH` and can already run any command. No roadmap item is needed for that reason.

## F2: No path to AWS found in the committed tree [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change; requirements.md, Non-functional requirements, Security
- **Issue:** This records the confirmation requirements.md asks of review. Checked at 2bb08a0:
  - **Server:** `tools/src/backends/aws-readonly.ts` is gone. `tools/src/config.ts` refuses `aws` in any letter case before it looks at `SEC_BUNDLE`, and can only build `LocalBundleBackend`. `tools/src/index.ts` builds the config before it creates the transport.
  - **Imports:** `local-bundle.ts`, `time-window.ts` and `catalog/load.ts` import only `node:fs`, `node:path` and `node:url`.
  - **Packages:** `package.json` has one runtime dependency, `@modelcontextprotocol/sdk`. `package-lock.json` contains no `aws` or `smithy` text.
  - **Launcher:** `bin/sec-tools-server.sh` reads no `AWS_*` variable, no `~/.aws`, and does not look for `aws`.
  - **Start script:** `adapters/claude-code/start.sh` always exports `SEC_BACKEND=local` and refuses `--aws`, `--region` and `--profile` before it looks for `claude`. `mcp.json` starts only the launcher.
  - **Demo and Docker:** `demo/entrypoint.sh` passes a leftover `SEC_BACKEND=aws` to the server, which refuses it. `Dockerfile` installs no AWS tool. `compose.yaml` passes only the two Claude sign-in variables, and `tour` has no network.
  - **CI:** `.github/workflows/ci.yml` uses no AWS action or secret.
  - **Guides:** no remaining guide gives an AWS setting, credential step or command.
  - **Secrets:** none in the diff.
  - **Trust boundaries touched:** environment variables (`SEC_BACKEND`, `SEC_BUNDLE`, `HOME`, `USER`, `PATH`), `start.sh` arguments, the bundle path, and the `exec` of `node` and `claude`. The only weakness found is F1.
  - **Limit:** the MCP SDK's unused HTTP packages stay installed, as on `main`.
- **Suggestion:** None. See F5 for existing checkouts and F6 for how far the tests keep this true.
- **Status:** open

## F3: The agent prompt still tells the analyst to reconnect the tool server to an account [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** workflow/system-prompt.md:16-17, 309-311, 324, and the same text in adapters/claude-code/prompt.md; docs/product/manual.html, "Use your own evidence"
- **Issue:** AC-10 requires that `prompt.md` describes offline use only, with no instruction about connecting to AWS. Three passages from `workflow/system-prompt.md` remain in it:
  - "Reconnect the tool server to account <in-scope account>, then reply 'retry'" (line 309).
  - "'retry' after reconnecting the tool server" (line 324).
  - "management and, for bundled evidence, data events" (lines 16-17), which implies evidence that is not a bundle.

  The change corrected the same wording elsewhere: "connected to the wrong account" in `README.md`, "connect the right one" in `manual.html`, and "for the local bundle" in `tools.ts`. So the agent will still give an analyst an instruction that no longer has a meaning. This is wording only and opens no path to AWS. `guides.test.ts` passes because its patterns do not know these words. Smaller, in the same family: `manual.html` still says a missing file "is reported as a gap", which design.md ("Missing log files") says was true only for live AWS and which `README.md` now corrects.
- **Suggestion:** In `workflow/system-prompt.md`, tell the analyst to start the session with the bundle exported from the in-scope account, and write "management and data events". Regenerate `prompt.md` with `compose-prompt.sh`. Add patterns such as `reconnect` and `for (bundled evidence|the local bundle)` to `LIVE_AWS` in `guides.test.ts`, citing `code-review F3`. Correct the `manual.html` sentence in the same commit.
- **Status:** resolved (a509f04) — `guides.test.ts` has the new patterns and now covers `workflow/system-prompt.md`; four guides failed before the fix. `README.md` held one more copy, fixed too.

## F4: The Linux and Docker rows in test-results.md have nothing behind them [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-remove-live-aws/test-results.md, Results; phase-testing.yaml
- **Issue:** Unconfirmed: the brief carries no result for Linux with Node 22 or for the Docker images, and the record cites no log or receipt. `phase-testing.yaml` gives the testing phase 198 seconds (entered 14:20:54Z, complete 14:24:12Z; commits 22f7bbd and 7152b55 agree). In that time the record claims a container run of the build and 198 tests, two image builds, the tour, two server checks, an image inspection, a real Claude Code session and the `USER` probe. That is possible with cached layers, but I cannot confirm it. The exposure is small: `Dockerfile` and `compose.yaml` are unchanged and copy none of the deleted files, and the release plan already waits for "Build and test" on GitHub. Nothing after this phase checks the Docker rows or the `agent` image claim. `docker run --rm -i --network none trotline-demo node -v` followed by `docker compose run --rm --build tour` settles the image rows; `npm ci`, `npm run build` and `npm test` in a `node:22` container settles the Linux row.
- **Suggestion:** Run those commands again before the phase closes and put each command, commit and exit code in `test-results.md`, or mark this `accepted-risk` and name the pull request check as the Linux evidence.
- **Status:** resolved (685a3b0) — every check was run again and recorded in `test-results.md`; a record change, so no test can show it.

## F5: The after-merge advice leaves live AWS working in a checkout that is not rebuilt [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261227-remove-live-aws/deployment-record.md, "After the merge", "Docs", "Outcome"
- **Issue:** Checked against the code:
  - **Old build still works.** After `git pull` alone, the old `dist/` and old `node_modules` still hold the live backend. `start.sh` checks only that `dist/tools/src/index.js` exists, and the launcher runs whatever is built. An MCP host entry with `SEC_BACKEND=aws` therefore keeps calling AWS until `npm ci` and `npm run build` run. The record lists the commands but not this consequence.
  - **Stale compiled backend.** `npm run build` is plain `tsc` and deletes nothing, so `dist/tools/src/backends/aws-readonly.js` stays on disk. design.md (Compatibility) says `npm run clean` removes it; the record does not pass that on. Nothing loads the file after a rebuild.
  - **Host settings.** The record does not say to remove `SEC_BACKEND=aws`, `AWS_REGION` and `AWS_PROFILE` from MCP host entries. It mentions a role or policy made for the tool, but not a profile or access key.
  - **Docs list.** It omits `workflow/system-prompt.md` if F3 is fixed, `prompt-preamble.md`, `prompt.md` and the `package.json` description.
  - **Outcome.** "Nothing deployed" is written before the merge it describes.

  The rollback text matches the change: one revert restores the backend, packages and guides, and it says it was not rehearsed.
- **Suggestion:** Change the advice to `git pull`, `npm ci`, `npm run clean`, `npm run build`. Say that live AWS keeps working until then. Add the host settings and the profile or key to the clean-up line. Docs-only, so no test can show it.
- **Status:** resolved (a509f04) — a docs-only change, so no test can show it. The Outcome line stays: the deployment skill asks for it before the merge when a change deploys nothing.

## F6: The tests guard one package scope, while the guides promise no network calls [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/no-live-aws.test.ts:33-40, 46-52; README.md, Safety; docs/ARCHITECTURE.md, Safety model
- **Issue:** The import and package checks match only text starting with `@aws-sdk/`. That meets AC-1 and AC-2 as written. A later change that adds the v2 `aws-sdk` package, an `@smithy` client, or a plain `fetch` or `node:https` call to an AWS endpoint would pass every test. `README.md` and `docs/ARCHITECTURE.md` now state "makes no network calls" as the safety boundary, and no test holds that sentence true. design.md decision 5 leaves the general network test to SAF-005 in Stage 1, so this is a known gap, not an oversight.
- **Suggestion:** Either mark this `accepted-risk` citing design.md decision 5 and SAF-005, or extend the package check cheaply: fail when `package-lock.json` holds `node_modules/aws-sdk`, `node_modules/@smithy/` or `node_modules/@aws/`.
- **Status:** accepted-risk — design.md decision 5 leaves the general network test to SAF-005 in Stage 1; AC-1 and AC-2 are met as written.

## F7: The guide tests read every file in the working folder, tracked or not [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/guides.test.ts:13-23, 35-41, 118-135
- **Issue:** `allFiles()` walks the working folder, not the files git tracks, and skips only `node_modules`, `dist`, `.git`, `.aidlc` and `.claude/worktrees`. An untracked note, a saved report or a coverage folder that names a deleted guide or holds a broken link fails `npm test` on one machine and not on CI. The AC-8 case also builds the list and reads every file again for each of the three names. The behaviour under test is correct; the test's input is wider than AC-8 and AC-12 need.
- **Suggestion:** Take the list from `git ls-files` when git is present, falling back to the walk, or accept as is.
- **Status:** accepted-risk — it can only fail a local run, never pass a wrong change, and the message names the file.

## F8: Every hunk traces to a task [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff against tasks.md
- **Issue:** Checked each hunk outside the lifecycle records:
  - **T1:** backend, `config.ts`, `index.ts`, `tools.ts`, `types.ts`, `package.json`, `package-lock.json`, and the removed live cases in three test files plus `window-cache.test.ts`.
  - **T2:** `no-live-aws.test.ts`.
  - **T3:** launcher and `start-server.test.ts`. The two `HOME` guards in `find_node` trace to AC-15 and unattended stop 6.
  - **T4:** `start.sh`.
  - **T5:** the three deleted guides, `README.md`, `docs/ARCHITECTURE.md`, adapter README.
  - **T6:** `workflow/README.md`, preamble, `prompt.md`, both HTML pages.
  - **T7:** `guides.test.ts`.

  The reworded "missing source" sentences in `README.md` trace to design.md, "Missing log files". The record's claims that hold against the diff:
  - **Lock file:** only AWS, Smithy and `bowser` entries leave, and `tslib` becomes an optional development package.
  - **Removed tests:** exactly five live cases and one whole file (AC-14).
  - **Evaluation and evidence:** no file under `evaluation/` or `evidence/` is in the diff (AC-13).
  - **Diagram:** its text alternative and caption changed with it.
- **Suggestion:** None.
- **Status:** open

## F9: AGENTS.md still frames the safety rule around calls to an AWS account [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** AGENTS.md:5, 37
- **Issue:** The project's own rule for developers reads "Keep the investigation tools read-only. Never add a call that changes an AWS account." After this change the rule the spec delta sets is stricter: the tool server makes no network calls and takes no credentials. As written, the rule still permits a read call to AWS, which this change exists to remove. `AGENTS.md` is not in the diff and AC-9 and AC-10 do not name it, so no criterion fails. Otherwise the change follows the rules read: 2-space indentation and camelCase names (style guide); dependencies pinned by the lock file, unused ones removed, and `npm audit` exit 0 at 2bb08a0 (secure-defaults); the changed diagram keeps its `role="img"` label and caption (accessibility). `api-conventions.md` does not apply: no REST API. There is no constitution file, and `lessons-digest.md` has no entries.
- **Suggestion:** Change line 37 to "Never add a network call or a credential to the tool server; it reads local files only", and line 5 to say the project investigates exported AWS logs. Docs-only, so no test can show it.
- **Status:** resolved (a509f04) — a docs-only change, so no test can show it. The introduction stays: the project still investigates AWS incidents.

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** `aidlc compliance list` shows no pack installed (aspice, gdpr, gxp, iso27001, soc2 and sox are all "not installed"), so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
