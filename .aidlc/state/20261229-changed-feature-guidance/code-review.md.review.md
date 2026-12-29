---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (120addb..fda19ef, 19 files)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. Nothing was found.
  - **What the change is.** One guidance page, its test, two knowledge entries and the instance records. No code that runs in the product changes.
  - **Trust boundaries.** The diff touches none. It adds no user input, file path built from input, subprocess, query, network call, authentication, authorization or deserialization.
  - **The test code.** `tools/src/__tests__/guidance.test.ts` reads two fixed repository files. Its two new patterns are fixed text in the file.
  - **Secrets.** None in the page, the test, the knowledge entries or the records. The knowledge entries carry the author's name, as the existing entries do.
  - **Dependencies.** `git diff main...HEAD --stat` is empty for `package.json`, `package-lock.json`, `tools/package.json` and `.github`. `npm audit` on fda19ef exits 0 with 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: The check for AC-4 does not look at step 2 [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/guidance.test.ts:26-35, the `it.each` "covers a feature that changes"
- **Issue:** AC-4 says "Step 2 of the page says to look for text that describes how the feature worked before". The check looks for the sentence anywhere on the page.
  - The page meets the criterion today: the sentence is under "## 2. Read each file in full" (lines 36-37).
  - The test would still pass if the sentence moved to step 1 or step 3, or below the last step. `npm test` on fda19ef exits 0 either way.
  - The check for the opening in AC-1 (lines 37-42) does read one part of the page only, so the file already has the means.
  - AC-2 and AC-3 name no place on the page, so a check of the whole page fits them.
- **Suggestion:** Take the text between the heading "## 2." and the next "## " heading, and expect the AC-4 phrase there. Cite `code-review F2` at the test. Or accept the risk and say so: the page is short and the phrase is checked word for word.
- **Status:** resolved (3674aac)

## F3: No findings — adversarial, beyond F2 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change, 10 commits; `requirements.md` AC-1 to AC-7; `tasks.md` T1
- **Issue:** What was checked:
  - **Check results this rests on** (from the brief).
    - `npm run build` on fda19ef, macOS, Node 24.15.0: exit 0.
    - `npm test` on fda19ef, macOS: exit 0, 58 files, 2220 tests passed.
    - Trial merge of fda19ef with `main` at 402d7f3: no conflict. Build and tests exit 0 on macOS (63 files, 2372 passed) and in arm64 Linux with Node 22.24.0 (2365 passed, 7 skipped).
    - Unconfirmed: Linux on the unmerged branch was not run again in this phase. `test-results.md` records it at 410a170. `git log --stat` shows that the four later commits touch only `.aidlc/state/20261229-changed-feature-guidance/`. The Linux run on the merged tree covers the same page and test.
    - Unconfirmed: x64 Linux was not run. "Build and test" on the pull request settles it, as step 2 of the release plan says.
  - **Criteria, read against the page.**
    - AC-1: the description (line 3) and the opening (lines 7-8) both name the four cases.
    - AC-2: lines 31-32. AC-3: lines 28-29. AC-4: lines 36-37, under step 2.
    - AC-5: the file name and `name` are unchanged, and `.aidlc/guidance/index.yaml` is not in the diff.
    - AC-6: 49 lines. I counted the words of each changed line: 78 more than the 325 before, which gives the 403 that the records state.
    - AC-7: the five instructions are on the page word for word.
  - **Tests.** The file has 13 tests. The three new phrase checks, the opening check and the front matter check fail on the old page, which has none of the new wording. The other eight pass before and after, as fits unchanged behaviour. The pattern of the opening check takes the first paragraph after the title and cannot match inside the front matter.
  - **Claims in the records.**
    - `requirements.md`: the line numbers of the old page are right, and 120addb is the parent of the first branch commit. `retrospective.md` of `20261227-typed-scopes` says at lines 12 and 94 what is quoted. F6, F19, F25 and F26 of `20261227-neutral-tools` say what is quoted.
    - The example on the page, "a search grew from one log to several", agrees with that F6: seven classes from four logs.
    - `code-complete.md` and `test-results.md`: the counts of 13, 5 and 8 tests, 49 lines and 403 words agree with the files. I could not repeat the breakages or the runs against the old page.
    - `deployment-record.md`: `## Outcome` uses the `Nothing deployed — <reason>` form that `.aidlc/skills/aidlc-deployment.md` allows before the merge. "No step needs a person" agrees with `unattended-stops.md`, which has no entry of type `open-question`.
  - **Hunk tracing.** Every hunk traces to T1 or to a lifecycle record.
    - The page: the description, the opening, the two additions to step 1 and the sentence of step 2 trace to AC-1 to AC-4. The new title traces to T1 through `design.md`, component 1. No criterion names it.
    - The test: the new checks and the tags trace to T1. The `$` at the end of the description pattern and the new `describe` title are in `design.md` and `code-complete.md`.
    - The two files under `.aidlc/knowledge/decisions/` record decisions 1 and 2 of `design.md` and agree with them.
    - No option or abstraction that nothing asks for.
  - **`main`.** It moved by 74 files. `git diff HEAD...main --stat` names neither the page, its test nor the index. It does change `adapters/claude-code/prompt.md` and `workflow/system-prompt.md`, which the page names as examples. Both still exist, and the path check passes on the merged tree.
  - **Small points, not defects.**
    - `test-results.md` says the tests were not run on the merged result. That was true when written. The runs in the brief are in no record yet.
    - The release plan does not say that `main` has moved. Step 2 waits for the check on the pull request, which runs the merged tree.
    - Step 2 of the page now says "only if it exists" where it said "only if the feature still exists". The meaning holds.
- **Suggestion:** None.
- **Status:** open

## F4: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** `.aidlc/guidance/` always-read layers, `.aidlc/context/style-guide.md`, `.aidlc/knowledge/decisions/`, `.aidlc/resources/rules/unattended.md`, the page's own rule
- **Issue:** What was checked:
  - **secure-defaults.** See F1.
  - **accessibility and api-conventions.** The change touches no user interface and no endpoint, so neither applies.
  - **lessons-digest.** It holds no entry.
  - **Style guide.** The new test code keeps 2-space indentation, camelCase and ungrouped imports. `git diff main...HEAD --check` reports no whitespace error. The project has no lint command.
  - **Constitution and decision register.** There is neither. Decisions live in `.aidlc/knowledge/decisions/`. The two new ones do not conflict with `guidance-names-real-files` or `guidance-index-entry-test`: the example paths of the page and the index check are unchanged.
  - **The page's own rule, applied to this change.** `requirements.md` lists the texts that describe the page. `git log -S` for the file name, the old description and the old title finds no other live text: only the page, its test, the index, the knowledge entries, `lessons.md` and the records of finished instances and roadmap items.
    - `.aidlc/knowledge/modules/feature-removal-guidance.yaml` describes the three steps and the test. Both remain true.
    - The finished records quote the old wording. They say what was true then, and rightly stay.
  - **Unattended rule.** `unattended-stops.md` has eight entries in the required form. Entries 2 and 8 are interpretations. The autopilot watcher kept entry 2, not a person. Entry 8 has no review mark yet. Both stay inside the roadmap item: AC-4 adds one sentence to the same page, and the project has no blog.
  - **Outside this change, for a person to see.** `CLAUDE.md` lists the on-demand layer `mermaid-diagrams` under "Guidance Layers" and does not list this page. `requirements.md` puts other ways of reaching the page out of scope, so this is no finding.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** compliance packs
- **Issue:** The brief says no pack is installed and carries no compliance check result. There are no controls to apply and no `code-review.md.compliance.md` to write. I ran no compliance command and rely on the brief for this.
- **Suggestion:** None.
- **Status:** open
