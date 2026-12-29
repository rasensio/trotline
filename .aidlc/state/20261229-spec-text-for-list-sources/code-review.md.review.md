---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (HEAD 370eb34, 6 commits, 16 files)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. No vulnerability and no secret was found.
  - **What the diff holds.** Fifteen files under `.aidlc/state/20261229-spec-text-for-list-sources/` and one entry in `.aidlc/knowledge/decisions/`. `git diff main...HEAD` lists nothing under `tools/`, `workflow/`, `adapters/`, `evaluation/`, `bin/`, `.github/`, `package.json` or `package-lock.json`.
  - **Trust boundaries.** None is touched: no user input, file path, subprocess, query, secret, authentication, authorization or deserialization changes. The brief reports `npm audit` with 0 vulnerabilities.
  - **Secrets.** The records hold commit ids, spec revision ids, session ids in the `phase-*.yaml` files, and the repository name. None is a credential.
  - **The text that will be folded.** The three `MODIFIED` blocks make no security claim. The sentence that the adapter "offers the ten `sec_tools` tools and no others" matches `adapters/claude-code/start.sh:84-86` (`--tools ""`, `--strict-mcp-config`, `--allowedTools "mcp__sec_tools__*"`), which `main` does not change.
- **Suggestion:** None.
- **Status:** open

## F2: The delta is true of the tools, at HEAD and with main merged [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** `.aidlc/state/20261229-spec-text-for-list-sources/requirements.md`, `## Spec delta`
- **Issue:** No finding about the text of the delta. What was checked:
  - **AC-1, ten tools.** `tools/src/tools.ts` at HEAD has ten calls of `registerTool` (lines 305 to 612), and `neutral-tools.test.ts:80-84` lists the ten names. `git diff HEAD main -- tools/src/tools.ts` adds no call and removes none. The brief's MCP client lists 10 tools on the merged code, and ten folders of stored results for each bundle.
  - **AC-2, `list_sources`.** Its handler (`tools.ts:313-317`) returns `backend`, `scopes` and `sources` only. `eventsEntry` in `list-sources.ts:42-57` always writes `notParsed`, `unknownKind` and `noUsableTime`. `snapshotEntry` writes only `unknownKind`. `entryOf` gives an absent or failed source no counts. This matches "the counts that apply", "each source that it could read" and "also when they are zero". `main` does not change `list-sources.ts`.
  - **AC-3, the other three.** `get_original`, `inventory_search` and `catalog_lookup` call neither `coverageField` nor `coverageOfEach`, at HEAD and on `main`.
  - **The six search tools.** `coverage` is `{ complete, notParsed, unknownKind, noUsableTime, note }` from `local-bundle.ts:251-255`, so "the three counts" holds. On `main`, `logResult` and `list_findings` still call `coverageField` beside the new `part` block, and `searched` still calls `coverageOfEach`. The brief's second page of `evidence_search` has `coverage` too.
  - **AC-4, nothing else changes.** Each block was read against `.aidlc/specs/agent-instructions.md:14`, `reference-results.md:9` and `evidence-access.md:44`. The only differences are "nine" to "ten" twice, and the exception with its two following sentences. `git diff HEAD main -- .aidlc/specs` shows that `20261227-compact-results` changed none of the three requirements, which agrees with the three matching `Base` revisions in the brief.
  - **AC-5.** No file under `tools/src/`, `workflow/` or `adapters/` is in the diff.
  - **Check results.** `npm run build` on de114ec, exit 0. `npm test` on de114ec, 2368 tests pass, exit 0. Trial merge with 7f76b36: build passes, 2485 tests pass.
  - **Tracing.** `code-complete.md` traces to T1. The other state files are records of their own phases. The decision entry traces to step 7 of the design skill, and `deployment-record.md` to step 1 of the review skill. No hunk is untraced.
  - **Scope.** Naming three tools the roadmap item does not name is logged as an interpretation in `unattended-stops.md` entry 2. It is inside "Each of the three requirements is true of the tools on `main`", and the guides already say the same (`README.md:184-186`, `workflow/README.md:75-77`).
  - **Records.** `deployment-record.md` agrees with the brief on the test counts, the fold and the calls. Its `## Outcome` line is the one the deployment skill gives for a change that deploys nothing. The test that `test-results.md` cites for a failed source exists and checks `expectNoNumber`.
- **Suggestion:** None.
- **Status:** open

## F3: test-results.md and code-complete.md checked the tools before main changed them [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** `.aidlc/state/20261229-spec-text-for-list-sources/test-results.md`, "Results" and "Coverage"; `code-complete.md`, "What was checked"; `design.md`, "Risks", first row
- **Issue:** The calls behind AC-1 to AC-3 ran on ed97a29 and 0b6dd5a, which hold the tools of e17e93f. The spec is folded on `main`, which has since changed five of the six tools that give `coverage`.
  - `git log main` puts the merge of `20261227-compact-results` at 10:16:19 and its close-out at 10:17:09. `test-results.md` was committed at 10:17:13 and does not mention it.
  - `git diff HEAD main -- tools/src/tools.ts` rewrites `logResult` and the handlers of `evidence_search` and `list_findings`.
  - The `ac-coverage` block therefore names checks of code that is not what the folded text will describe.
  - The only record of a check on the merged code is one row of the checklist in `deployment-record.md`. It names no commit of the trial merge and does not say that a second page fetched with a cursor was read.
  - The first risk in `design.md` says "The check counts the tools again on this branch". A count on this branch cannot see a tool that another item adds on `main`.
  - The delta is still true: F2 confirms it from the source of `main` and from the brief. This finding is about the records only.
- **Suggestion:** Add a short section to `test-results.md`, for example "After `main` moved", with the trial-merge results from the review brief. It should name the commits merged, 2485 tests in 67 files, the 10 tools, the calls on the three bundles including the second page of `evidence_search`, and the fold. Point the checklist row of `deployment-record.md` at it. No test can show this: it corrects a record.
- **Status:** resolved (1db02c1). No test can show it: it corrects a record. `test-results.md` has the new section, with the checks repeated on `0f959d2`.

## F4: main is at 0f959d2, not at 7f76b36 as the release plan says [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** `.aidlc/state/20261229-spec-text-for-list-sources/deployment-record.md`, "Steps, in order", step 1, and "Checklist", second row; `unattended-stops.md`, entry 9
- **Issue:** `git log main` shows 0f959d2, "retrospective for 20261227-compact-results", on top of 7f76b36. It is dated 10:19:11, before the commit of the release plan (370eb34, 10:20:01).
  - The record says "In review, `main` was at `7f76b36`" and reports the trial merge and the fold against that commit. The review brief says the same.
  - `git diff 7f76b36 main --stat` lists two files: `.aidlc/guidance/lessons.md` and `.aidlc/state/20261227-compact-results/retrospective.md`. No code and no spec file changes.
  - So the results of the trial merge still hold for the tools and for the three `Base` revisions, but they are not results for the tip of `main`.
- **Suggestion:** Correct the two places in `deployment-record.md` to say that `main` is at 0f959d2 and that the commit after 7f76b36 changes only a retrospective and the lessons file. Or repeat the trial merge on 0f959d2 and name that. Step 1 of the plan already merges whatever `main` holds. No test can show this: it corrects a record.
- **Status:** resolved (1db02c1). No test can show it: it corrects a record. The trial merge was repeated on `0f959d2`, and the record names it.

## F5: A line range in requirements.md runs past the three tools it names [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** `.aidlc/state/20261229-spec-text-for-list-sources/requirements.md`, "What happens today", last bullet
- **Issue:** The bullet cites `tools/src/tools.ts:438-545` for `get_original`, `inventory_search` and `catalog_lookup`.
  - At e17e93f, `catalog_lookup` ends at line 532.
  - Lines 534 to 545 are `logQueryShape` and the comment of `logResult`, which belong to the tools that do give `coverage`.
  - The statement itself is right. The other references that were read are exact: `tools.ts:306-613`, `neutral-tools.test.ts:80`, `README.md:184-186`, `workflow/README.md:75-77`, and `coverageField` and `coverageOfEach` at lines 41-53.
- **Suggestion:** Write `438-532`. The record is pinned to e17e93f, so the numbers need no update for `main`. This may be left as accepted risk: nothing reads the range but a person.
- **Status:** accepted-risk. The statement is right and only the end of the line range is off by 13 lines. `requirements.md` is a finished artifact, which only an amendment changes.

## F6: The second design decision has no decision entity [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** `.aidlc/state/20261229-spec-text-for-list-sources/design.md`, "Decisions", decision 2; `.aidlc/knowledge/decisions/spec-text-checked-on-a-folded-copy.yaml`
- **Issue:** Step 7 of `.aidlc/skills/aidlc-design.md` says: "Persist every other accepted decision as a `decision` entity". `design.md` records two decisions and says that neither is project-wide. The diff adds an entity for decision 1 only.
  - Decision 2, "Keep the number of tools in the text", with "every tool" rejected, has no entity.
  - It is the decision a later item most needs: the design's own risk table accepts that the number goes stale again when a tool is added.
  - The one entity that exists has `source: agent-inferred` and no tags. The entries of `20261227-compact-results` on `main` that come from a design name it, for example `source: .aidlc/state/20261227-compact-results/design.md` in `cursor-without-key.yaml`.
  - The entity's text agrees with decision 1 and with how this instance worked. The always-read layers, the style guide and the rest of the decisions in `.aidlc/knowledge/decisions/` raise nothing else: the change holds no code and no API.
- **Suggestion:** Add an entity for decision 2 with `aidlc knowledge add --type decision`. It should say that the spec keeps a fixed number of tools, so an item that adds a tool must change the two requirements in its own spec delta. Give both entities `source: .aidlc/state/20261229-spec-text-for-list-sources/design.md`. No test can show this: it adds a knowledge entry.
- **Status:** resolved (1db02c1). No test can show it: it adds a knowledge entry, `spec-keeps-number-of-tools`, and both entries now name `design.md` as their source.

## F7: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows no installed pack, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
