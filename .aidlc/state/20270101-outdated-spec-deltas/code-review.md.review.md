---
reviewer: aidlc-reviewer
instance: 20270101-outdated-spec-deltas
artifact: code-review.md
pass: 2
range: main...HEAD (merge base dad9d9b, HEAD 72f9d1d)
passes:
  - pass 1: main...HEAD (merge base dad9d9b, HEAD 1681a0f), F1 to F6
  - pass 2: re-review of the whole change, main...HEAD (merge base dad9d9b, HEAD 72f9d1d), F7 to F10
---

# Code review findings: 20270101-outdated-spec-deltas

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/__tests__/spec-deltas.ts, tools/src/__tests__/spec-deltas.test.ts, tools/src/__tests__/fixtures/outdated-spec-delta/
- **Issue:** Checked the diff against `.aidlc/guidance/secure-defaults.md`. Trust boundaries touched:
  - **File paths.** The name of a spec comes from a `requirements.md` and becomes part of a path in `outdatedEntries`. It is used only when it matches `SPEC_NAME`: lower-case letters, digits, single hyphens, at most 64 characters. The tests for `../outside` and for a name of 65 characters both fail when the check is removed, because a readable file is planted at the path that would be reached. Instance names come from the folder listing, and only real directories are read.
  - **User input.** Text of the repository is read with regular expressions. None of them can backtrack without limit on a long line.
  - **Subprocess and query construction.** None. The test of the imports allows only `node:crypto`, `node:fs` and `node:path`.
  - **Deserialization.** None. `instance.yaml` is read with one pattern and no YAML parser.
  - **Secrets.** None in the diff. The stored `instance.yaml` and `requirements.md` were read in full. The three stored specs are the same as at `fbb720f`, where they are already public, and were not read line by line.
  - **Authentication, authorization and network.** Not touched.
  - **Dependencies.** No package file changes. `npm audit` on 1681a0f: exit 0, 0 vulnerabilities.
  
  The tests write only in folders from `mkdtempSync`, and remove them. The failure message prints only text of the repository.
- **Suggestion:** None.
- **Status:** open

## F2: The reader finds no heading in a file with Windows line ends [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/spec-deltas.ts:21-27 (`REQUIREMENT`, `SECTION`, `ENTRY`); .aidlc/state/20270101-outdated-spec-deltas/test-results.md, "Comparison with the parsers of `aidlc`"
- **Issue:** Unconfirmed: this comes from reading the code, and no check result shows it. A test that calls `entriesOf` and `requirementsOf` with `\r\n` text, run with `npm test -- spec-deltas`, settles it.
  - **What the code does.** The text is split at `\n`, so each line keeps its `\r`. The three patterns end in `[ \t]*$` with no `m` flag, and `.` does not match `\r` in JavaScript. So `SECTION`, `ENTRY` and `REQUIREMENT` match no such line.
  - **Effect.** A `requirements.md` with Windows line ends has no entries, and the check passes without a message. A spec with them has no requirements, and every entry for it is reported as "no longer in the spec".
  - **The rest of the reader does accept them.** `revisionOf`, `BASE`, the `LAST_CHANGED` test and the status pattern all ignore the `\r`. The only test of Windows line ends is for `revisionOf`.
  - **The record.** `test-results.md` says the comparison with `aidlc` gave the same result "with Windows line ends". That can only be true if `aidlc` also reads nothing from such a file. The test was not kept, so I could not check this.
  
  Every file in the repository has Unix line ends today, and CI runs on Linux, so this does not happen now.
- **Suggestion:** Add one test that states what `entriesOf` and `requirementsOf` do with `\r\n`, matched to `aidlc` 2.118.0. If `aidlc` reads such files, split at `/\r?\n/`. If it does not, say so in `test-results.md`.
- **Status:** resolved (74a6e33) — `aidlc` 2.118.0 was tried on such files and also finds nothing, so the reader stays as it is; a test and `test-results.md` now say so

## F3: A comment names the wrong change [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/spec-deltas.test.ts:21-22
- **Issue:** The comment says the stored files are "as they were at fbb720f, where main had been merged into the branch of this change". In this file, "this change" reads as `20270101-outdated-spec-deltas`. The merge `fbb720f` was on the branch of `20261227-okta-source`. "Its delta" in the next sentence has the same problem.
- **Suggestion:** Write "into the branch of 20261227-okta-source".
- **Status:** resolved (74a6e33) — no test can show it: only a comment changed

## F4: No other findings — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked, beyond F2 and F3:
  - **Criteria.** AC-1 to AC-8 each have a test in `spec-deltas.test.ts` that fails when the code it covers is removed. AC-7's "no Git history" and the comparison with `aidlc spec show` rest on checks by hand, as T4 says.
  - **Check results.** On 1681a0f: `npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm test` exit 0 with 4,877 of 4,877 tests. Linux was not run. CI on the pull request is the first run, and the records say so.
  - **Test counts in the records.** 36 files are in `.aidlc/specs/archive/`. That gives 44 tests after implementation and 45 after testing, as `code-complete.md` and `test-results.md` say.
  - **The stored example.** `git diff` between each of the five files and its version at `fbb720f` is empty.
  - **Claims in `deployment-record.md`.** All agree with the code: the CI job is named "Build and test" and runs Linux with Node.js 22; no package file or stored answer changes; the knowledge entry exists. `git log -i -G` finds no commit that put "spec delta" or "aidlc spec" into `README.md`, `AGENTS.md`, `CONTRIBUTING.md` or `docs/`, so "none applied" holds.
  - **Tracing.** `spec-deltas.ts` traces to T1 and T2, the tests to T1, T2 and T3, and the stored files to T3. The test for 65 characters was added in testing and traces to AC-3 and the limit in `design.md`. The knowledge entry and the files in `.aidlc/state/` are records of the lifecycle. No hunk is untraced.
  
  I could not run `aidlc` or the tests, so the statement that the reader matches the parsers of `aidlc` on 13,513 inputs is not confirmed here.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Checked against:
  - **`AGENTS.md`.** The tests are in `tools/src/__tests__/` and use Vitest. Indentation is 2 spaces and names are camelCase. No test sets a time limit of its own or compares elapsed time. No credentials or case data are added: the stored files are documents of this project.
  - **Decision register, ADR-0001.** The package `yaml` is not imported. The status is read with one pattern, and the test of the imports would fail on any package.
  - **Style guide.** Imports are ungrouped, as it says.
  - **`secure-defaults.md`.** See F1.
  - **`changing-or-removing-a-feature.md`.** No feature is removed or changed. The new check has an `ADDED` entry for `continuous-checks`, and `aidlc spec fold --dry-run` on 1681a0f exits 0.
  - **`accessibility.md` and `api-conventions.md`.** Not applicable: no user interface and no API.
  - **`lessons-digest.md`.** It has no entries.
  - **Folder listings.** Both skip `.DS_Store`: one takes directories only, the other files ending in `.md`.
  
  There is no `constitution.md`.
- **Suggestion:** None.
- **Status:** open

## F6: No pack installed — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack installed. `aidlc compliance list` shows all six packs as not installed, so no control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** tools/src/__tests__/spec-deltas.ts, tools/src/__tests__/spec-deltas.test.ts, tools/src/__tests__/fixtures/outdated-spec-delta/
- **Issue:** Second pass. The whole change was read again from the merge base, against `.aidlc/guidance/secure-defaults.md`.
  - **What changed since pass 1.** Commit 74a6e33 adds one test and corrects one comment. It adds no import, no file access and no new input. Commit 72f9d1d adds the review record only.
  - **File paths.** Unchanged since pass 1. The two tests that plant a readable file at the path a bad name would reach (`../outside`, 65 characters) are still in place.
  - **Secrets.** This time all five stored files were read in full, the three specs included. They hold no credential, token or key. Each is identical to its version at `fbb720f`: `git diff` between the two blobs is empty for all five.
  - **Subprocess, deserialization, authentication, network.** None, as in F1. The test of the imports still allows only three modules of Node.js.
  - **Dependencies.** No package file is in the diff. `npm audit` on 72f9d1d: exit 0, 0 vulnerabilities.
  - **One detail for F1's statement on backtracking, from reading the patterns, not from a run.** `ENTRY`, `REQUIREMENT` and `BASE` each have a lazy group between two runs of spaces. On a line that holds a character the group cannot pass (a `\r`, or U+2028 in a `Base:` line) after a run of n spaces, the work grows with about the third power of n. It is limited, as F1 says, but several thousand spaces on such a line would make the test reach its time limit. The text comes only from files of the repository, and whoever can write them can change the test itself, so this gives an attacker nothing. It is not a vulnerability and needs no change.
- **Suggestion:** None.
- **Status:** open

## F8: F2 and F3 confirmed, no new findings — adversarial, re-review [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; commit 74a6e33
- **Issue:** Second pass, over the whole diff `main...HEAD` at 72f9d1d.
  - **F2 is fixed by 74a6e33.** The commit adds the test "finds no requirement and no entry in a file with Windows line ends", under a comment that cites `code-review F2`. It first expects one requirement and one entry with Unix line ends, then none of either with `\r\n`, so it fails when either function starts to read such text. The reader itself did not change, which the suggestion in F2 allows when `aidlc` reads nothing either. The evidence in the brief shows that: `aidlc spec fold --dry-run` 2.118.0 exits 1 with "was written against 12345678, but it is now cb056978" for Unix line ends; with a `\r\n` `requirements.md` it exits 0 with a warning and "has no `## Spec delta` section — nothing to fold"; with a `\r\n` spec it exits 1 with 'technique-catalog has no requirement "Ship the MITRE licence"'. The new bullet in `test-results.md` and the comment of the test say the same. `git ls-files --eol .aidlc/specs .aidlc/state` lists no crlf file, so "No file in the repository has Windows line ends" holds for these folders.
  - **F3 is fixed by 74a6e33.** The comment now reads "merged into the branch of 20261227-okta-source". The message of `fbb720f` names that branch. Its reason for having no test holds: only a comment changed.
  - **Check results on 72f9d1d.** `npm run build` exit 0, `npx tsc --noEmit` exit 0, `npm test` exit 0 with 4,878 of 4,878 tests in 123 files, `aidlc spec fold 20270101-outdated-spec-deltas --dry-run` exit 0. 4,878 is the 4,877 of pass 1 and the test for F2. `spec-deltas.test.ts` now has 46 tests: 10 and one for each of the 36 files in `.aidlc/specs/archive/`. Linux was not run; CI on the pull request is the first run.
  - **Counts in the records.** The table in `test-results.md` (4,877 tests, 45 in the new file) and the checklist in `deployment-record.md` (4,877) give the run of the testing phase. The first is dated, the second is headed "State when this plan was written", and `test-results.md` now says that review added a test. They are not false, but they are not the figures of 72f9d1d.
  - **Statements in the records, checked against Git.** `9870597` is 8 minutes before `fbb720f` (14:41:37 and 14:49:45). The pull request of Okta was merged two hours after `fbb720f` (`19619f7`, 16:49:02). Three commits of `main` have the outdated entry, `19619f7`, `2b7e4c0` and `e2f6365`, until `148050e` at 16:50:39, which is "about two minutes". `.github/workflows/ci.yml:27-31` are the three commands, the job is "Build and test" on Linux with Node.js 22. `de3dad6` exists. Closing an instance adds the line `status: complete`, not indented, as the pattern expects. Dates of 2027-01-02 in the records are UTC; the commits are from the evening of 2027-01-01 local time.
  - **`unattended-stops.md`.** No entry has the type `open-question`, so "No question to a person is open" in the release plan holds by `.aidlc/resources/rules/unattended.md`. Entries 2 and 3 say they were kept by the autopilot watcher, not by a person.
  - **Criteria.** AC-1 to AC-8 were traced again to their tests, as in F4. Each test still fails when the code it covers is removed. The two tests of path names fail without `SPEC_NAME`, because a current file is planted at the path.
  - **Tracing.** Every hunk has a source. `spec-deltas.ts`: T1 and T2. `spec-deltas.test.ts`: T1, T2 and T3, the test for 65 characters to AC-3, and the two hunks of 74a6e33 to F2 and F3. The five stored files: T3. The line added to `test-results.md` in 74a6e33: F2. The knowledge entry and the other files in `.aidlc/state/20270101-outdated-spec-deltas/`: records of the lifecycle. No hunk changes product code.
  - **One limit, by reading, not a finding.** `.gitattributes` sets no line ends. In a checkout that Git converts to `\r\n`, the archive tests and the test of the stored case would fail, because the archive is split at `"\n## Delta as written\n"`. The requirements name only macOS and Linux.
  
  Not confirmed here, because I cannot run `aidlc` or the tests: the 64 requirements against `aidlc spec show`, the 101 archived entries, the 161 commits of `main`, the 47 and 19 instances, the 13,513 inputs, the 4,889 tests of the merged copy, and the 48 KB of the stored files.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change; commit 74a6e33
- **Issue:** Second pass, against the same rules as F5.
  - **`AGENTS.md`.** The test added for F2 is in `tools/src/__tests__/`, uses Vitest, has 2 spaces of indentation and sets no time limit. It compares no elapsed time. Nothing under the product folders changed.
  - **Decision register, ADR-0001.** Still no import of `yaml`. 74a6e33 adds no import at all.
  - **Style guide.** Imports are unchanged and ungrouped.
  - **`secure-defaults.md`.** See F7.
  - **`changing-or-removing-a-feature.md`.** The fix for F2 corrected a statement, so every record was read for another copy of it. Only `test-results.md` speaks of Windows line ends; `requirements.md`, `design.md`, `code-complete.md`, `deployment-record.md`, `roadmap-item.md` and the knowledge entry do not. The `ADDED` entry for `continuous-checks` still applies: the dry run on 72f9d1d exits 0.
  - **`accessibility.md` and `api-conventions.md`.** Not applicable, as before.
  - **`lessons-digest.md`.** It has no entries. The entry in `lessons.md` that queued this work is a historical note and needs no change.
  
  There is no `constitution.md`.
- **Suggestion:** None.
- **Status:** open

## F10: No pack installed — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** none
- **Issue:** No pack installed. `aidlc compliance list`, run again in this pass, shows all six packs as not installed. No control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
