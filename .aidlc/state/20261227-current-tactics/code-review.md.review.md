---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (merge base 6d6ac18)
- **Issue:** Nothing to report. No code of the server, the catalog or the scorer is in the diff: `catalog/load.ts`, `catalog/lookup.ts`, `tools/src/tools.ts` and `evaluation/score.ts` are unchanged. Trust boundaries, and what was checked:
  - **User input:** none added. `catalog_lookup` takes the same arguments, and `lookUpTactic` (`catalog/lookup.ts:114-127`) still compares the tactic ID with the IDs in `attack.json` only.
  - **Text that reaches the model:** the new values in `catalog/ttc.json` are two fixed tactic objects, equal to those in `catalog/attack.json`. The prompt and the two report formats gain tactic names only. No safeguard loses words: SG-053 in `docs/workflow-safeguards.md` quotes the new sentence and keeps the old one.
  - **File paths:** the new tests read fixed folders under the repository root (`current-tactics.test.ts:32-38`). No path comes from a request.
  - **Deserialization:** JSON read with `JSON.parse` in tests only.
  - **Secrets, authentication, subprocess and query construction:** none in the diff. The hex strings in `evaluation/__tests__/current-names.test.ts:27-33` and `:44` are SHA-256 checksums of repository files, not secrets. I found no secret in the diff.
  - **Dependencies:** `package.json` and the lock file are not in `git diff --stat 6d6ac18 HEAD`. The brief reports `npm audit` with 0 vulnerabilities on 899d862.
- **Suggestion:** None.
- **Status:** open

## F2: The check of the answer keys parses every file in the folder as JSON [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/current-tactics.test.ts:95-96, with `filesIn` at :34-38
- **Issue:** Unconfirmed: no check result shows this; `npm test` with a file `.DS_Store` in `evaluation/answer-keys/` settles it. `KEYS` is every file under `evaluation/answer-keys/`, and `keyIn` passes each to `JSON.parse`. A file that is not an answer key fails the test "has only current techniques" with a JSON syntax error that says nothing about tactics. Examples are the `.DS_Store` that Finder writes on macOS, where this project is developed, or a README added to the folder later. `readdirSync` also sees files that git ignores, so the failure can appear on one machine and not in CI. The other folders that `filesIn` reads are only searched as text, so a stray file there does no harm.
- **Suggestion:** Keep only names that end in `.json` in `KEYS`. The check "are found" already guards against an empty list. A test on a made-up list of names, citing `code-review F2`, can show it.
- **Status:** resolved (8049bd2). Confirmed first: with a `.DS_Store` in the folder, the old test fails with a JSON syntax error and the new one passes. The new test cites `code-review F2` and fails without the filter.

## F3: The README of the sample incident still calls the stage "evasion" in its table of sources [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** evidence/sample-incident/README.md:70
- **Issue:** The row for `cloudtrail-mgmt.jsonl` says "Identity, discovery, persistence, escalation, evasion, model invocation, SSM pivot". Stage 5 at line 36 and the mapping at line 116 of the same file now say Defense Impairment, as AC-12 asks. The word names the same stage: turning off S3 access logging and the `StopLogging` attempt. The test for AC-12 does not see it, because `OLD_NAME` needs both words. No tool reads this file, so only a reader of the README is affected.
- **Suggestion:** Write "impairment of logging" or "turning off logging" in place of "evasion". Or accept the risk: it is a plain word, not a tactic name. Docs only, so no test needs to show it.
- **Status:** resolved (8049bd2). The row says "turning off logs". Docs only, so no test can show it.

## F4: Checked: only names changed in the keys and reports, and every hunk traces [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing else to report in this lens. What was checked:
  - **The challenge of the roadmap item, "only technique and tactic names changed".** Confirmed by reading the diff.
    - The three keys change the one item each: tactic and technique ID.
    - The demo key also loses the sentence "Current ATT&CK uses T1685.002; the bundled catalog still uses this ID." and the blank before it.
    - The two good reports change one line each.
    - No IOC, status, `critical` flag, keyword or threshold changed.
    - `sample-incident-weak.md`, `evaluation/score.ts`, `catalog/attack.json`, `catalog/packs/`, the stored reference results and the evidence data are not in `git diff --stat 6d6ac18 HEAD` (AC-14, AC-15).
  - **`catalog/ttc.json` (AC-4, AC-13).** 21 hunks, each replacing one tactic object in its place.
    - Stealth with `TA0005`: `T1070`, `T1070.A001`, `T1078`, `T1078.004`, `T1078.A001`, `T1078.A002`, `T1535`.
    - Defense Impairment with `TA0112`: the other 14.
    - This matches the table in section 1 of `design.md`. `metadata` and all other fields are unchanged.
    - The old name remains only in description text, which AC-2 allows.
  - **Lookups (AC-5, AC-6).** `extensionTechnique` and `lookUpTactic` in `catalog/lookup.ts` return the tactics of `ttc.json` unchanged, so the data change alone gives the new answers. `catalog/list.ts` prints by `lookUpTactic`, so the post-deployment check in `deployment-record.md` is right: `T1562.A001` under Defense Impairment and `T1070.A001` under Stealth.
  - **Prompt and formats (AC-1, AC-3, AC-16).** Both lists have the 15 names of the design, in the same order. "etc." went away. The timeline row has Defense Impairment. `adapters/claude-code/prompt.md` has the same three hunks as its sources. No other word changed in `workflow/`.
  - **Tests that would pass with the change removed.** None found among the new ones.
    - The checksum test of `mapping-packs.test.ts` and the scores of AC-9 pass on the old files by design. `test-results.md` says so.
    - Putting the old tactic back in `mapping-packs.test.ts` cannot hide a wrong new name, because the AC-1 check compares each tactic object with `attack.json`.
    - The 21 tactics are written by hand in the test and also compared with ATT&CK's own tactic for the current technique or parent.
  - **Other places with the old name or the revoked ID.** A search of the tree at HEAD finds "Defense Evasion" outside `.aidlc/` only in six files:
    - `catalog/attack.json` and `catalog/ttc.json`, in descriptions;
    - `catalog/README.md`, in the sentence about the update;
    - `docs/product/prd.md`, which is out of scope;
    - the "Old words" of SG-053 in `docs/workflow-safeguards.md`;
    - the tests.
  - `README.md`, `evaluation/README.md`, `demo/`, the two HTML pages and the READMEs of the other two incidents do not have it. This agrees with "no change needed" in `deployment-record.md`.
  - **Tracing.** Every hunk outside the records traces to a task.
    - T1: `ttc.json`, `catalog/README.md`, `docs/ARCHITECTURE.md`, `mapping-packs.test.ts` and the catalog part of `current-tactics.test.ts`.
    - T2: the three files in `workflow/`, the generated prompt and SG-053.
    - T3: the keys, the reports, the sample README and `current-names.test.ts`.
    - `code-complete.md` names the two differences from the design: the sentence "All other tactics are those of the snapshot" and the search of the sample README.
    - No option, abstraction or code path was added.
  - **Records against the code.**
    - Test counts: 45 tests in `current-tactics.test.ts` and 8 in `current-names.test.ts` are the 53 between 3,110 and 3,163.
    - `unattended-stops.md` entry 9 matches the three task commits 370c51e, e2900a5 and 301566e.
    - Entry 5 matches the added Command and Control.
    - Step 1 of the release plan is right that `main` has one newer commit with lifecycle records only: `git diff --stat 6d6ac18 main` shows three files under `.aidlc/`.
  - **Not verified here.**
    - The 99 points of the old good report with the new key (`deployment-record.md`, "Known after the release"): no check result shows it. It is consistent with `score.ts`, where one missed critical item costs two points of weight in one dimension.
    - The 34 of 93 failures on the old files (`test-results.md`): no check result in the brief shows it.
    - I did not read all 2,115 lines of `docs/workflow-safeguards.md`. That SG-053 is its only place with the old name rests on `requirements.md` and on the passing `workflow-safeguards.test.ts`.
    - No run with a model was made, as the records say.
- **Suggestion:** None.
- **Status:** open

## F5: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** whole change
- **Issue:** Nothing to report. Checked against:
  - **Style guide:** two-space indentation and camelCase in both new test files. Constants are in capitals, as `EXTENSION` and `NO_MAPPING` in the existing code.
  - **`AGENTS.md`:**
    - The new tests are in `tools/src/__tests__/` and `evaluation/__tests__/`.
    - `adapters/claude-code/prompt.md` was regenerated and not edited by hand: its hunks equal those of `workflow/`, and `npm test` exited 0 with the test that fails on a stale prompt.
    - The entry SG-053 changed with the words of the prompt, and the new words are not weaker: two names replace one and one tactic is added.
    - `workflow/guidance/` is unchanged, so `npm run reference:update` was not needed. `test-results.md` records that it changed nothing.
  - **secure-defaults:** see F1.
  - **api-conventions:** it covers REST APIs. The change adds no endpoint and no answer field.
  - **accessibility:** there is no user interface.
  - **lessons-digest:** it has no entries yet.
  - **Constitution and decision register:** `.aidlc/context/constitution.md` does not exist, and I found no decision register. `design.md` says that none of its five decisions goes to one.
  - **Check results:** `npm run build`, `npx tsc --noEmit` and `npm test` (3163 of 3163 in 95 files) exited 0 on 899d862. `git log` shows that HEAD 795a2fd adds the release plan only. Linux with Node 22 was not run. The new tests use `parentPath` of `readdirSync`, which Node 22 has, and `package.json` requires Node 22 or later. Lint and a docs check were not run: the brief says the project has none.
  - **One note on the release plan, not raised as a finding:** step 1 merges `main` after the review. That merge brings three files under `.aidlc/` that are outside this instance's state directory, and no code. If the review record must name the commit that ships, do the merge before `aidlc verify --review`.
- **Suggestion:** None.
- **Status:** open

## F6: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief says so, and `aidlc compliance list`, run in this pass, shows all six available packs as "not installed". No control applies and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
