---
reviewer: aidlc-reviewer
instance: 20270101-outdated-spec-deltas
artifact: code-review.md
pass: 1
range: main...HEAD (merge base dad9d9b, HEAD 1681a0f)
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
