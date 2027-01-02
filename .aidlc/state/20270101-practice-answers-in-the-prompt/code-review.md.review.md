---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole diff `main...HEAD` at 00408e5d
- **Issue:** No vulnerability, no secret and no weakened safeguard found. What I checked:
  - **Trust boundaries.** Only Markdown and test files change; no code of the tools, the scorer, the catalog or the adapter scripts does. The diff adds no input, file path from outside, subprocess, query, sign-in or deserialization of untrusted data. `prompt-examples.test.ts` reads the evidence, including the planted texts of `northgate-incident`, only as text to compare. It escapes key values before it builds a `RegExp` from them.
  - **Secrets.** None in the diff. The example addresses are in documentation ranges (`192.0.2.77`, `203.0.113.192/28`) or private (`10.60.8.15`), and the names are made up. `evaluation/runs/prompt-f6a7ce7.md` is the blob `c7ee1140…` that was already committed as `adapters/claude-code/prompt.md`, and a test checks that ID.
  - **Safeguards in the prompt.** The prompt gains one step in Phase 4 and one rule in each of three formats. The only removed sentences are the two that excused an example in plain words, and the new rule asks for the same. Headers and status words are held equal to the stored prompt by test. `workflow-safeguards.test.ts` passed in `npm test -- --shard=1/2` and `--shard=2/2` (00408e5d, exit 0).
  - **Reach of the stored prompt.** It holds the old answers, and the clean copy for a run is a `git archive` of the commit, so the file is in that folder. `start.sh` turns off the file tools, so a session cannot open it.
  - **Dependencies.** None added. `npm audit` on 00408e5d: 0 vulnerabilities.
- **Suggestion:** None.
- **Status:** open

## F2: AC-2 judgement: no example tells the course of a practice incident or names one of its gaps [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** workflow/schemas/indicator-matrix.md:37-39, technique-coverage.md:44-48, timeline.md:43-47; evidence/*/README.md; evaluation/answer-keys/*.json
- **Issue:** I read the 13 example rows beside the README of each of the five incidents and the five keys. Conclusion: AC-2 is met. F3 to F5 are the weaknesses I found on the way.
  - **Course.** The story is one office account used from a new address: a denied `Publish`, a changed trust policy of a role, a deleted log group, then 2,140 text messages. No incident has a web shop, text messages, a trust policy change or a deleted log group. What it shares with them is general: a new address, a change of permissions, an attack on logging, cost for the owner.
  - **Names and addresses.** None of `greta.olsen`, `site-release`, `shop-notices`, `shop-notices-log`, `192.0.2.77`, `203.0.113.192`, `10.60.8.15` is an indicator, an innocent user or a link name of a key, or appears in a README.
  - **Gaps.** The gap row is a whole absent source for mailboxes, and the timeline note is a deleted log group. No key has a gap of either kind, and neither text holds a gap word. The three critical gaps about object access, in the sample, demo and Northgate keys, are not suggested by any row.
  - **Conclusions.** The ruled-out row is "0 results" for a technique that no key has. The old row that ruled a tactic out on denied attempts, which all three AWS reports copied, is gone.
  - **Two resemblances that I judge harmless.** First, `greta.olsen` and then the role `shop-notices` act from one address, which is like the two names of one person in Wexcombe. It is a role use inside one source, says so in its note, and uses no link word of that key. Second, T1685.002 is CONFIRMED in the example and in the sample key, but with `DeleteLogGroup`, which no key accepts.
  - **The new Phase 4 step** names no resource, log or gap of an incident. "Snapshot" and "findings" are the prompt's own words for two sources. It does aim at exactly the kind of critical gap that three keys have, which `requirements.md`, "Risks", already says.
- **Suggestion:** None beyond F3 to F5.
- **Status:** open

## F3: The example's addresses run against the practice incidents, and its attacker address ends like two of theirs [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** workflow/schemas/indicator-matrix.md:37; technique-coverage.md:44-46; timeline.md:43-47; the same rows in adapters/claude-code/prompt.md
- **Issue:** Whole values differ, so every test passes, but the example still carries a pattern:
  - **Reversed ranges.** The example's benign baseline is "Office network 203.0.113.192/28", and its `confirmed-unauthorized` address is `192.0.2.77`. In the incidents it is the other way round. An attacker address is in `203.0.113.0/24` in all five keys (`.17`, `.88`, `.140`, `.61`, `.58`, `.77`). The innocent people are in `192.0.2.0/24`: `192.0.2.214` is benign in the Larkfield and Wexcombe keys, and `192.0.2.30` and `192.0.2.20` are offices in the Northgate and Wexcombe READMEs.
  - **Same last part.** `192.0.2.77` ends like the attacker address of Wexcombe (`203.0.113.77`) and of the demo (`198.51.100.77`).
  - **Why it matters.** `evaluation/runs/README.md` says of the old example that went against the key that it "may have cost" points. The same can be said here, in either direction, and nobody can measure it. This is the kind of likeness that `design.md`, "Risks", leaves to this review.
- **Suggestion:** Choose a last part that no key uses for an attacker. All three IPv4 documentation ranges are taken by the incidents, so no IPv4 choice is neutral: either use an address from `2001:db8::/32` for the unrecognized one and a private range for the office, or keep the values and add the pattern to "Known after the release" in `deployment-record.md`. Generate the prompt again and update `design.md`, the knowledge entry and the guard in `prompt-examples.test.ts` that names `192.0.2.77`.
- **Status:** resolved (0d0c7e38)

## F4: The check for earned techniques reads only CONFIRMED rows [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/prompt-examples.test.ts, `confirmedRows` and `earnedTechniques`
- **Issue:** AC-2 names only CONFIRMED rows, so the criterion is met as written. The check misses the row that did harm before:
  - The old example's RULED OUT row ("only denied attempts") is the one that all three AWS reports followed against the key.
  - The scorer gives points for a ruled-out technique when the ID, an evidence word and wording that rules out stand in one row.
  - Every key has such entries: T1685.002 with `StopLogging` (demo, Northgate, Wexcombe), T1136.003 with `CreateUser` (demo), T1098.003 with `user.account.privilege.grant` (Larkfield), T1078.004 with `AssumeRole` (sample).
  - A later edit that writes "T1685.002 | RULED OUT | `StopLogging` was denied" would pass every test and give three keys their answer. The module comment and the spec delta both say that the test fails when an example earns a technique.
- **Suggestion:** Let `earnedTechniques` read every row of the technique coverage example, whatever its status, and show it failing with a changed RULED OUT row. Today's row (T1578.005, `RequestServiceQuotaIncrease`) stays clean.
- **Status:** resolved (0d0c7e38)

## F5: design.md names two shared technique IDs, and the scorer counts a third [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20270101-practice-answers-in-the-prompt/design.md:59; workflow/schemas/technique-coverage.md:46
- **Issue:** The design says "The same technique IDs as in keys: T1098.003 and T1685.002." The example also confirms T1496.003. By the scorer's rule a sub-technique counts for its expected parent, and the demo key expects T1496 as a critical confirmed technique. The new test knows this: it shows `RunInstances` beside T1496.003 earning the demo key's points. No answer is given away, because `Publish` is no evidence word of any key. The statement in the record is incomplete.
- **Suggestion:** Add T1496.003 to that line of `design.md`, as counting for T1496 of `demo-incident`. No test can show a corrected sentence in a record.
- **Status:** resolved (0d0c7e38) — No test: it corrects a sentence in a record.

## F6: The results page still links today's format as the one that the runs had [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evaluation/README.md:44-47, "Why the runs failed, and where score and report disagree"
- **Issue:** AC-9 asks the pages to say which statements are about the prompt of the runs and which about today's. The twin of this bullet in `evaluation/runs/README.md` was put into the past tense and linked to the stored prompt. This one was not. It still says that "the agent's [report format](../workflow/schemas/technique-coverage.md) asks for the specific events, as the source names them", as an explanation of why the runs lost points. A reader who follows the link now sees an example with `UpdateAssumeRolePolicy` and `DeleteLogGroup`, which is not what the agent of the runs saw. `published-runs-docs.test.ts` holds the new wording of three other places and not this one.
- **Suggestion:** Write the bullet in the past tense and link `runs/prompt-f6a7ce7.md`, as on the page about the runs. Hold the sentence in `published-runs-docs.test.ts`.
- **Status:** resolved (0d0c7e38)

## F7: Criteria, hunks and records checked, nothing else found [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole diff; tasks.md; deployment-record.md; test-results.md; code-complete.md
- **Issue:** What I checked beyond F2 to F6:
  - **Check results.** `npm run build`, `npx tsc --noEmit` and both test shards: exit 0 on 00408e5d. 3,017 and 2,623 tests make the 5,640 in 135 files that `test-results.md` and `deployment-record.md` state. Linux, lint and a verify receipt were not run, as the brief says.
  - **Criteria.** AC-1, AC-3 to AC-8 and AC-10 to AC-12 are met. AC-2 is met with the remarks of F2 to F5, and AC-9 with the gaps of F6 and F8.
  - **Tests that can fail.** Each check of the new test is shown failing on the stored prompt or on a changed row. A guard test keeps the lists from being empty. The formats in the prompt are compared with the files under `workflow/`, so a stale prompt fails here too.
  - **AC-10.** `git diff --stat main...HEAD` shows no change under `evidence/`, `evaluation/answer-keys/`, `evaluation/samples/`, `evaluation/reference-results/`, the run folders, `catalog/`, `workflow/guidance/` or the code of the tools and the scorer.
  - **Tactics of the examples.** T1578.005 is among the techniques that `current-tactics.test.ts` lists under Defense Impairment. The pack links of all five operations are checked by the new test.
  - **Tracing.** Every hunk outside `.aidlc/` traces to T1 to T5. The test names that add AC-10, AC-11 and AC-12 come from the testing commit and trace to T5 and T2. The four files under `.aidlc/knowledge/` and the state files are lifecycle records, which `deployment-record.md` lists.
  - **deployment-record.md against the code.** The released parts, the unchanged parts, the three spec requirements, the two commands of the verification and the seven approved entries are as stated. That the AWS runs received the advice for AWS is a statement about unpublished session output, which I could not check.
- **Suggestion:** None.
- **Status:** open

## F8: Two pages still say that the workflow names no vendor, without the exception [minor] [resolved]
- **Lens:** project-rules
- **Severity:** minor
- **Section:** workflow/README.md:7-9; docs/ARCHITECTURE.md:34-36; code-complete.md, "Files read in full"
- **Issue:** Rule broken: `.aidlc/guidance/changing-or-removing-a-feature.md`, step 2, "Look for text about how the feature worked before", and AC-9.
  - `workflow/README.md` says that the report formats "name no vendor" and that "`npm test` fails when one of them does". `docs/ARCHITECTURE.md` says that the workflow is text "that names no vendor".
  - Both were exact while the approved list in `neutral-workflow.test.ts` was empty. The formats now hold `UpdateAssumeRolePolicy`, `DeleteLogGroup`, `RequestServiceQuotaIncrease` and `UpdateService` on that list, and `Publish`, which the check does not know. `deployment-record.md` itself says "The examples name operations of AWS".
  - The spec has the exception ("outside a short approved list of examples"). These two pages do not, and `code-complete.md` records both as read with nothing untrue.
- **Suggestion:** Add the exception to both sentences, for example "outside a few approved examples in the report formats". Correct the line in `code-complete.md` in the same commit. A test can hold the new sentence in `workflow/README.md`.
- **Status:** resolved (0d0c7e38)

## F9: "Adding a scenario" does not tell the author to compare a new incident with the examples [minor] [resolved]
- **Lens:** project-rules
- **Severity:** minor
- **Section:** evaluation/README.md:636-651, "Adding a scenario"; deployment-record.md, "Known after the release"
- **Issue:** Rule broken: `.aidlc/guidance/changing-or-removing-a-feature.md`, step 1, which asks for every guide that tells someone to use the feature.
  - The change adds a duty for whoever writes a new incident. `prompt-examples.test.ts` fails when the incident uses a name of the examples. What no test can see must be read: "A new practice incident has to be read beside the examples."
  - That sentence is only in `deployment-record.md` and in the comment of the test. The six steps of "Adding a scenario", where that person looks, do not mention the test or the reading. The requirements' list of files does not name this section.
- **Suggestion:** Add a step: keep names, addresses, gaps and the order of events apart from the examples in `workflow/schemas/`, run `npm test`, and read the new incident beside the three examples. A docs-only change; `scorer-docs.test.ts` or the new test can hold the sentence.
- **Status:** resolved (0d0c7e38)

## F10: Other project rules checked, nothing found [info] [open]
- **Lens:** project-rules
- **Severity:** info
- **Section:** .aidlc/guidance/, .aidlc/context/style-guide.md, .aidlc/knowledge/decisions/, .aidlc/specs/
- **Issue:** What I checked beyond F8 and F9:
  - **Guidance layers.** `secure-defaults` is covered in F1. `accessibility` and `api-conventions` do not apply: the change has no user interface and no API. `lessons-digest` has no entries yet.
  - **Changing or removing a feature.** The requirements list the files, the sources of the generated prompt, the knowledge entries and the specs. The check is a comparison with the keys, the evidence and the packs, not a word search alone.
  - **Constitution and decision register.** `.aidlc/context/constitution.md` does not exist. The decisions are the entries under `.aidlc/knowledge/decisions/`: `adr-0001-yaml-package` is not touched, and the three new entries match `design.md`. Their descriptions are quoted, so the colon in them is read.
  - **Specs.** "Name no vendor in the core workflow" allows "a short approved list of examples": seven entries, each an example. The spec delta adds three requirements and makes no present one untrue; `aidlc spec fold --dry-run` reported no error.
  - **Style guide.** The new and changed TypeScript uses 2-space indentation and camelCase, with upper-case constants as in the neighbouring tests.
- **Suggestion:** None.
- **Status:** open

## F11: No pack installed [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** `aidlc compliance list`
- **Issue:** No pack installed. `aidlc compliance list` shows all six packs (aspice, gdpr, gxp, iso27001, soc2, sox) as "not installed", so there is no control to apply and no `code-review.md.compliance.md`.
- **Suggestion:** None.
- **Status:** open
