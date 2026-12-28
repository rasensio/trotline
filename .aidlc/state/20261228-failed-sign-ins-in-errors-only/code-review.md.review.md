---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 8aac479
- **Issue:** Nothing to report. Trust boundaries the diff touches: (1) tool input: `errorsOnly` stays `z.boolean().optional()` in `tools/src/tools.ts:47`, and a new test shows that `"true"`, `1`, `null` and an object are refused by both tools without a stack trace or a `node_modules` path; (2) record content, which is untrusted: `matches` in `tools/src/backends/local-bundle.ts:77` now reads only the number `status_id` through `isFailure`. The rule that sets it (`readStatus`, `tools/src/aws/cloudtrail.ts:80-93`) is unchanged: an exact match on the event source and an exact `Failure` among the own values of an object. A new test shows that a look-alike source, a string, `null`, a list, a nested object, `errorMessage` and `requestParameters` do not match. The new tool description is fixed text and holds no record content. No file path, subprocess, query construction, secret, authentication, authorization or deserialization code changes. No secret is in the diff. `package.json`, `package-lock.json` and `evidence/` are unchanged (`git diff --stat main...HEAD -- evidence package.json package-lock.json`: empty), and `npm audit` on 8aac479 reports 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: With `limit`, the added sign-ins can push events with an error code out of the answer [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/backends/local-bundle.ts:124-129 (`searchEvents`); requirements.md AC-7; tools/src/tools.ts:47-52
- **Issue:** AC-7 says that `errorsOnly: true` "SHALL still return every event that has an error code". `searchEvents` filters, keeps time order and then cuts to `limit` (default 100). The failed sign-ins now count towards that limit. In a bundle with a password-guessing burst of 100 or more failed sign-ins before the first refused API call, `evidence_search` with `errorsOnly: true` and no other filter returns only sign-ins, where it returned the refused calls before. The answer carries `count` but no total, so nothing but `count` equal to the limit shows the cut. Only `deployment-record.md` states this ("except where `limit` cuts the list"). `requirements.md`, the tool description and `docs/ocsf-aws-mapping.md` do not, and no test covers it. Neither sample bundle reaches the limit (21 events in `demo-incident`), and `evidence_aggregate` is not affected. The build and all 1004 tests pass on 8aac479 (`npm run build` exit 0, `npm test` exit 0), so this is not a failing check.
- **Suggestion:** Either mark it `accepted-risk`, with the reason that the limit worked this way before and the deployment record states the effect, or add half a sentence to the "Now" cell of the `errorsOnly` row under "Answers changed on purpose after the conversion" saying that the sign-ins count towards `limit`, and correct AC-7 to say "before `limit` is applied".
- **Status:** resolved (156d119). Docs and records only, so no test can show it: the limit itself works as before, and the document and AC-7 now name its effect.

## F3: `errorsOnly` now returns events that the agent's instructions tell it to record as successes [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** workflow/schemas/timeline.md:17; workflow/system-prompt.md:48; adapters/claude-code/prompt.md (all unchanged); requirements.md, "Decisions" and "Out of scope"
- **Issue:** `timeline.md` defines Result as "`success` or `denied` (from `errorCode`)", and the system prompt defines failed calls as "`errorCode` present". After this change, a search for failures returns 16 events in `demo-incident` with `errorCode: null`. An agent that follows the timeline schema writes `success` for a failed sign-in, which reverses the meaning of the evidence. Only the parameter description in `tools/src/tools.ts:47-50` says otherwise. The gap is known and recorded (`requirements.md`, "Decisions"; `unattended-stops.md`, entry 2; `code-complete.md` and `deployment-record.md`, "Known and left as it is"), and it existed before for unfiltered searches. Entry 2 says "To switch, add a roadmap item that corrects the three files"; no such item is in this change, so nothing tracks the correction.
- **Suggestion:** Mark it `accepted-risk`, citing the recorded decision. Leave it to the owner whether a roadmap item for the three files is added, because the review carries no work to a later phase. A fix inside this change would go beyond the roadmap item.
- **Status:** accepted-risk. The roadmap item does not cover the three files (`unattended-stops.md`, entry 2), unfiltered searches had the problem before, and the tool description warns of it. The owner decides about a roadmap item.

## F4: The test of a non-boolean `errorsOnly` cites AC-1, which it does not test, and is not marked as passing on the old code [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/aws-answers.test.ts, test "refuse an `errorsOnly` that is no boolean, without internals (20261228-failed-sign-ins-in-errors-only/AC-1)"
- **Issue:** AC-1 is about which events `errorsOnly: true` keeps. This test checks that the schema refuses a value that is no boolean, which the change did not touch, so the test passes with the change removed. The three sibling tests of unchanged behaviour carry the comment "Passes before and after the change"; this one does not. `test-results.md` lists the same test with no criterion, so the citation in the test name and the record disagree. A reader who counts tests per criterion takes it as coverage of AC-1. The other new tests were checked: the ones for AC-1, AC-2, AC-4, AC-5 and AC-6 assert the new behaviour and, by `test-results.md`, 8 tests failed against the code of `80a21ba`; that run was not repeated in this phase.
- **Suggestion:** Remove the AC-1 citation from the test name, or cite the non-functional security requirement in prose, and add the comment "Passes before and after the change."
- **Status:** resolved (156d119). Only the name and comment of a test changed, so no further test applies.

## F5: A decision record was added although `design.md` says none is; no task covers it [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/knowledge/decisions/errors-only-reads-status.yaml (new file, whole hunk); design.md, "Design decisions", last line
- **Issue:** Every hunk in `tools/`, `docs/` and `evaluation/` traces to a task: the condition, its import, the three test files and the stored result to T1; the description, the comment in `types.ts`, the description test and the split of `ask` into `connect` to T2; the document and `ocsf-mapping.test.ts` to T3. The testing-phase tests trace to AC-2 and AC-7 to AC-10. This file is the one exception. `design.md` says "No decision here is project-wide, so none goes to a decision register", yet the change adds this record under `.aidlc/knowledge/decisions/`, and no task in `tasks.md` names it. Its content is accurate against the code. It names a person as `author` while `source` is `agent-inferred`. It changes no behaviour, and the CLI may have written it at the design transition; the diff does not show which.
- **Suggestion:** Keep the file and correct the sentence in `design.md` to say that the choice to read `status_id` through `isFailure` was recorded in `.aidlc/knowledge/decisions/`, or remove the file if the sentence is right. Either is a records-only commit that no test can show.
- **Status:** resolved (156d119). Records only, so no test can show it: `design.md` now names the decision record.

## F6: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing to report. Checked against `.aidlc/context/style-guide.md`: 2-space indentation and camelCase hold in all changed TypeScript; the snake_case names in the new S3 test are the field names of the log record. Checked against `secure-defaults.md`: input is validated at the boundary, no error shows internals, dependencies stay pinned and audited. `api-conventions.md` (REST) and `accessibility.md` (user interfaces) have nothing to apply to: the change adds no endpoint, no parameter, no returned field and no interface. `lessons-digest.md` has no entries. `.aidlc/context/constitution.md` does not exist; the only decision record in the change is covered in F5. The rule at the head of `tools/src/__tests__/incomplete-records.test.ts` (an answer may change only when `docs/ocsf-aws-mapping.md` lists the difference with its reason, with the test updated in the same change) is kept. The docs and the release plan were checked against the code: `docs/ocsf-aws-mapping.md` no longer says that the filter reads `status_code` or misses failed sign-ins, and its count of 16 is compared with the evidence by a test; in `deployment-record.md`, the one changed stored result, the check name "Build and test" (`.github/workflows/ci.yml`, which also runs on a push to `main`), `npm run clean` and the counts of 21 and 5 all match the code. No other page names `errorsOnly`.
- **Suggestion:** None.
- **Status:** open

## F7: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed: the brief reports that `aidlc compliance list` shows none, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open

## F8: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` at 156d119
- **Issue:** Nothing to report. The whole change was read again from the merge base. The fix commit 156d119 changes one cell of `docs/ocsf-aws-mapping.md`, one sentence each in `requirements.md` and `design.md`, and the name and comment of one test; it touches no trust boundary. The boundaries named in F1 are as they were: `errorsOnly` is still `z.boolean().optional()` (`tools/src/tools.ts:47`), and the filter still reads only the number `status_id` (`tools/src/backends/local-bundle.ts:77`, `tools/src/backends/event-values.ts:109`). `readStatus` (`tools/src/aws/cloudtrail.ts:80-93`) is unchanged and feeds every one of the four CloudTrail classes through `common` in `convertEvent`, also for a record loaded with a stand-in time (`tools/src/backends/aws-records.ts:79`), so no record gets its status from untrusted text by another path. No secret is in the diff. `npm audit` on 156d119 reports 0 vulnerabilities, and `git diff --stat main...HEAD -- evidence package.json package-lock.json` is empty.
- **Suggestion:** None.
- **Status:** open

## F9: Earlier findings checked against 156d119 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** F2 to F5; commit 156d119; whole change
- **Issue:** The three `resolved` findings hold, and the `accepted-risk` one is reasonable. F2: the "Now" cell of the `errorsOnly` row in `docs/ocsf-aws-mapping.md` now says that the sign-ins count towards `limit` in `evidence_search`, and AC-7 says "before `limit` cuts the answer of `evidence_search`"; both match `searchEvents` (`local-bundle.ts:124-129`), and the status line says why no test applies. One copy of the old claim remains: see F10. F4: the test name cites no criterion and carries the comment "Passes before and after the change. It guards the input check, not a criterion.", which agrees with `test-results.md`. F5: `design.md` names `.aidlc/knowledge/decisions/errors-only-reads-status.yaml` and says the project has no decision register, which is true (`.aidlc/decisions/decision-register.md` does not exist). F3: `workflow/system-prompt.md:48` and `workflow/schemas/timeline.md:17` still read failure from `errorCode`, and `git diff --stat main...HEAD -- workflow adapters` is empty; accepting it is reasonable for a `minor` finding, because the gap existed for unfiltered searches, the tool description warns of it, and the deployment record states it for the owner. The rest of the change is as the first pass found it: old filter `status_code` truthy implies `status_id` 2 in `readStatus`, so the new filter only adds events; every hunk outside the instance records traces to T1 to T3 or to a criterion the testing-phase tests cite. Check results on 156d119: `npm run build` exit 0; `npm test` exit 0, 1004 of 1004; in a `node:22` container `npx vitest run --shard=1/2` and `--shard=2/2` both exit 0 (1003 passed, 1 skipped); the reference update script exit 0 with a clean `git status`. That the new tests fail on the old code rests on `test-results.md` (8 of 218 failed against `80a21ba`); that run was not repeated in this phase. Noted and not raised: `demo-incident.test.ts` calls the two backend methods and not the MCP tools, while `test-results.md` and `deployment-record.md` say "both tools"; the handlers pass the query through unchanged (`tools/src/tools.ts:80`, `:109`), and `incomplete-records.test.ts` asks both tools for a failed sign-in.
- **Suggestion:** None.
- **Status:** open

## F10: The roadmap item still says that every earlier event is returned, and nothing records that AC-7 now promises less [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20261228-failed-sign-ins-in-errors-only/roadmap-item.md, acceptance criterion AC-2; requirements.md, AC-7 and "Roadmap criteria"; commit 156d119
- **Issue:** The fix for F2 narrowed AC-7 to "before `limit` cuts the answer of `evidence_search`". The roadmap item in the same state directory still says, in its AC-2, "Every event that `errorsOnly: true` returned before is still returned", and the table "Roadmap criteria" in `requirements.md` maps that criterion to AC-2 and AC-7 without saying that AC-7 is now narrower. Step 4 of the review skill asks a fix that corrects a claim to correct every copy in the instance's records in the same commit. The criterion was changed during review, unattended, to fit the code, and neither `requirements.md`, "Decisions", nor `unattended-stops.md` records that as an interpretation for the owner. `deployment-record.md` does state the effect ("except where `limit` cuts the list"), so the owner sees it before the merge. No behaviour is involved, and no check result bears on it.
- **Suggestion:** A records-only commit that no test can show: add one line under the "Roadmap criteria" table, or an entry in `unattended-stops.md`, saying that AC-7 holds roadmap AC-2 only before `limit` is applied, and why (the limit worked this way before). Leave the text of `roadmap-item.md` as the owner approved it. Or mark this `accepted-risk`, with the reason that the deployment record already states the exception.
- **Status:** resolved (9f71520). Records only, so no test can show it: `requirements.md` and entry 9 in `unattended-stops.md` now say so.

## F11: No findings — project rules, re-review [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change at 156d119
- **Issue:** Nothing to report. Read again: `.aidlc/context/style-guide.md` (2-space indentation and camelCase hold in every changed TypeScript hunk, the fix commit included), `secure-defaults.md`, `accessibility.md` and `api-conventions.md` (nothing to apply: no interface, endpoint, parameter or returned field is added), and `lessons-digest.md` (no entries). `.aidlc/context/constitution.md` and `.aidlc/decisions/decision-register.md` do not exist. Docs against the code at 156d119: in `docs/ocsf-aws-mapping.md` the filter row, "What `status_id` says", the first sentence of "Where results would differ from today", the 11 rows under "Points that the conversion handles" and the new table all match `readStatus`, `isFailure` and `searchEvents`; `ocsf-mapping.test.ts` compares the row count, the heading and the count of 16 with the evidence. By `git log -S errorsOnly` over the Markdown files, no product page other than this one has ever named the filter. Release plan against the code: the one changed stored result matches the diff and the clean reference update on 156d119; "Build and test" is the job name in `.github/workflows/ci.yml` and runs on pull requests and on a push to `main`; `npm run clean` and `npm run build` exist in `package.json`; nothing is published, as the plan says. There is no release blog post, and the project writes none (`unattended-stops.md`, entry 8).
- **Suggestion:** None.
- **Status:** open

## F12: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed: the brief reports that `aidlc compliance list` showed none, so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
