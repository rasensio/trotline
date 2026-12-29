---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: Trust boundaries checked, no vulnerability found [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (HEAD 2e2cc88, 11 commits, 59 files)
- **Issue:** Checked against `.aidlc/guidance/secure-defaults.md`. No vulnerability and no secret was found. Trust boundaries the diff touches:
  - **Network download.** `catalog/update.ts` is the only new code that uses the network. It fetches one fixed HTTPS address from `catalog/attack-source.ts`, pinned to the tag `v20.2`, with no credentials. The SHA-256 is compared before `JSON.parse` (`update.ts:50-53`), and `catalog-update.test.ts` shows that "not JSON" with a wrong checksum is refused on the checksum. See F2 for the one gap.
  - **Reach from the server.** `ocsf-isolation.test.ts` lists what `tools/src/index.ts` reaches in `catalog/`: `load.ts`, `lookup.ts`, `types.ts`. `update.ts`, `reduce.ts` and `attack-source.ts` are not among them, and only the script `catalog:update` starts the download (AC-23).
  - **File paths.** The output path is fixed (`catalog/attack.json` under `root`), written to `.tmp` and renamed. `load.ts` reads two fixed file names. No path is built from a tool argument or from the source data.
  - **Tool arguments.** `techniqueId`, `tacticId` and `event` are trimmed, case-folded and used only as `Map` keys or in an equality test. The notes for an unknown ID or tactic do not repeat the input. `catalog-lookup.test.ts` covers `__proto__`, `constructor`, `toString`, a path, a NUL, 10,000 characters and wrong types. No maximum length was added, and `query` repeats the value; both are as on `main`.
  - **Deserialization and source text.** `reduce()` accepts IDs only of the form `T1234` or `T1234.001` and tactics of the form `TA1234`. It requires each official page to start with `https://attack.mitre.org/`, and stores names and descriptions as data. Lookups use `Map`, so a hostile key cannot reach a prototype.
  - **Subprocess, query construction, authentication.** None in production code. The tests spawn `git` with fixed arguments.
  - **Secrets.** None in the diff. The recorded checksums are public values.
  - **Dependencies.** `package.json` gains one script and no package. The brief reports `npm audit` with 0 vulnerabilities.
  - **Not verifiable here.** That `catalog/ATTACK-LICENSE.txt` and `catalog/attack.json` match MITRE's files rests on checksums recorded in `design.md` and on the real download in `test-results.md` at 43f008c. This review ran offline, could not compare them with the upstream, and could not run a script over the generated files.
- **Suggestion:** None.
- **Status:** open

## F2: The download is read into memory without a size limit [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** catalog/update.ts:27-37, `download`
- **Issue:** `Buffer.from(await response.arrayBuffer())` takes whatever the address returns, and the checksum is compared only after the whole body is in memory. The only bound is the five-minute `AbortSignal.timeout`. A wrong or hostile answer of any size is buffered before it is refused. `secure-defaults.md`, "Input Validation": "Enforce maximum length, type, and format constraints on every input field." The effect is limited to a maintainer's machine: the process would fail and the catalog stays as it was.
- **Suggestion:** Refuse a `content-length` above a fixed bound, such as 200 MB, and stop reading the body past it. Say "The download failed: larger than …" with the usual "The catalog was not changed." Or mark accepted-risk, because the command runs by hand and nothing is written.
- **Status:** resolved (08934d6)

## F3: Run from `dist/`, `catalog:update` writes a copy that hides the real catalog [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/update.ts:46-47 and :63-67; catalog/load.ts:17-22
- **Issue:** The guard "Run this from the repository root" only tests that `./catalog` exists. After a build `dist/catalog` exists too, so `cd dist` then `node catalog/update.js` passes the guard and writes `dist/catalog/attack.json`. `readData` tries `join(HERE, name)` first, which is exactly that file, so the server and `catalog:list` then answer from the copy and ignore `catalog/attack.json` until `npm run clean`. During an upgrade the two can differ, and nothing says which one is in use. `npm run catalog:update` always starts at the root, so this needs a direct `node` call. The test "stops outside the repository" covers only a folder without `catalog`.
- **Suggestion:** Make the guard test for something only the root has, such as `catalog/ttc.json` beside `package.json`. Or resolve the output path from `import.meta.url` as `load.ts` does, not from the working folder. Add a test with a `root` that has `catalog/` but no `ttc.json`.
- **Status:** resolved (08934d6)

## F4: Descriptions end mid-sentence, and the markup test misses some forms [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/reduce.ts:41-55; catalog/attack.json:7161 (`T1685.006`); tools/src/__tests__/catalog-data.test.ts:58-64
- **Issue:** Two parts.
  - **Confirmed.** The description of `T1685.006` ends "…categorize logs by their related functions, such as:". The first paragraph introduces a list that the build drops. `design.md`, decision 2, chose the first paragraph because it "is whole"; here it is not. The test of AC-6 checks length and markup only.
  - **Unconfirmed:** at least one `description` line holds a full web address (`http://` or `https://`), and at least one holds text in square brackets. `git diff --stat -G` with these patterns on `catalog/attack.json` matches; a search for `Citation` does not. These may be MITRE's own plain text, or a link form that `LINK` in `reduce.ts:36` does not match, such as an address with a `)` or a blank in it. The test pattern at `catalog-data.test.ts:59` looks for `](`, three tags, backticks and `**`, so it would not see either. `grep -nE '"description": ".*(https?://|\[[^]]*\]|:")' catalog/attack.json` settles it.
- **Suggestion:** Run the search and read each hit. For a description that ends with a colon, either join the list that follows or cut at the last full sentence, and make the test refuse a description that ends in `:`. Extend the test pattern only when a hit is real leftover markup. If the hits are MITRE's own text, mark accepted-risk and name them.
- **Status:** accepted-risk — five descriptions (`T1189`, `T1213.001`, `T1213.002`, `T1677`, `T1685.006`) end with the sentence that introduces a list. The first paragraph is what the design chose, and each answer has the official page with the rest. The other hits of the search are MITRE's own text, such as `argv[0]`, `pastebin[.]com` and `https://api.github.com`, and not leftover markup.

## F5: The AWS descriptions are no longer returned, and no user document says so [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/lookup.ts:14-42, `activeTechnique`; evaluation/reference-results/*/catalog_lookup/event.json; catalog/README.md; deployment-record.md, "What is released"
- **Issue:** For the 53 AWS entries that join an ATT&CK technique, `description` is now MITRE's first paragraph. The text that `ttc.json` holds after "AWS Specific Content" is in no answer any more. For `T1098.001` that includes the limit of two access keys for each user and the lifetime of federation tokens. The stored `event.json` shows the loss. `design.md` decision 7 and `code-complete.md` record it, and AC-24 protects only events, detection and mitigation, so no criterion fails. But `catalog/README.md` says only that `ttc.json` holds "AWS detection and mitigation guidance", and the release plan says "The AWS event links and guidance in `catalog/ttc.json` are unchanged". A reader of either learns nothing of a change that an analyst will see in the answers.
- **Suggestion:** Add one sentence to `catalog/README.md` (the row for an active technique) and to "What is released": the description is the official one, and the longer AWS description stays in `ttc.json` but is not returned until `20261227-mapping-packs`. A docs-only fix needs no test.
- **Status:** resolved (08934d6) — no test: only documents changed.

## F6: "Always with current IDs" is more than the lookup does for AWS-only entries [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/ARCHITECTURE.md, "Request flow", step 5; catalog/lookup.ts:4-5 (file comment); catalog/lookup.ts:50 and :77
- **Issue:** The document says `catalog_lookup` resolves events to techniques "always with current IDs". An AWS-only entry is returned exactly as it is in `ttc.json`. `design.md`, "Risks", says that `T1562.A001` keeps `parentId: "T1562"`, which is a revoked ID, and `ttc.json` holds `T1562.A00x` entries. So an answer by ID or by event can carry a revoked ID as a parent with no `idChanged`. These entries also keep the tactic name of `ttc.json` for `TA0005`, while `attack.json` names it Stealth. Requirements, "Risks", accepts the tactic name and the design accepts the parent; only the sentence in the document claims more than the code does. This review did not read the lines of `ttc.json` and takes the parent from `design.md`.
- **Suggestion:** Change the sentence to what holds: "the `id` of each technique is current; AWS-only entries are returned as they are until the next items". Or mark accepted-risk with a pointer to `20261227-mapping-packs` and `20261227-current-tactics`.
- **Status:** resolved (08934d6) — no test: only a document and a comment changed.

## F7: The correction of `architecture.html` traces to no task, and its commit cannot be reverted alone [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** docs/product/architecture.html, line 32 ("85 techniques" to "706 ATT&amp;CK + 32 AWS"); tools/src/__tests__/catalog-data.test.ts:115-119; commit 2e2cc88
- **Issue:** Every other hunk traces to T1 to T5, to the tests of the testing phase, or to the lifecycle records. This hunk and its test trace to no task in `tasks.md`, and AC-21 does not name the page. They trace to `unattended-stops.md`, entry 13, and to step 1 of the review skill, and the change is text only, so it is listed and not a failure. The new text is true: 706 active techniques and 32 AWS-only entries. One thing does not hold. Entry 13 says "To switch, revert the commit that names this entry". That commit is 2e2cc88, "docs(aidlc): release plan", which also adds `deployment-record.md`, entries 12 and 13 themselves, and a line of `code-complete.md`. Reverting it removes the release plan with the page.
- **Suggestion:** In entry 13, say what to revert by file: the one line of `docs/product/architecture.html` and the test "draw the catalog with its present size". The history need not change. Otherwise mark accepted-risk.
- **Status:** resolved (08934d6) — no test: only a record changed.

## F8: Two texts about the catalog were left as they were [minor] [resolved]
- **Lens:** project-rules
- **Severity:** minor
- **Section:** tools/src/index.ts:5-6; evaluation/README.md:200-212
- **Issue:** `.aidlc/guidance/removing-a-feature.md`, step 2: "Read every listed file from start to end… Look for text about how the feature worked before." Requirements list four documents in AC-21 and no full list of files that describe the catalog. Two were missed.
  - **`tools/src/index.ts:5-6`** still says "Read-only investigation tools over … and the public TTC catalog". The same sentence in `tools/src/tools.ts` was changed to "the public technique catalog" in this change.
  - **`evaluation/README.md`** says of `before-neutral-names/` that a test "translates each old query to the names of today and compares", and of `before-compact-results/` that it compares "the same queries". This change leaves `catalog_lookup` `tactic-id` out of the first and `event` and `tactic-id` out of the second (`before-neutral-names.test.ts:105-109`, `before-compact-results.test.ts:49-55`). The reason is only in the tests.
  - **Read and found true or out of scope.** `docs/product/manual.html`, `Dockerfile` and `.dockerignore` (the image gets `attack.json` and the licence with the folder `catalog`), `workflow/guidance/aws.md:81` (kept on purpose, design section 7, and still true), `workflow/schemas/technique-coverage.md`, `evidence/sample-incident/README.md:116` (both name Defense Evasion and `T1562.008`, which belong to `20261227-current-tactics`), and `docs/product/prd.md:36` (a dated description of the baseline).
  - **Not read in full.** `docs/workflow-safeguards.md`, `adapters/claude-code/prompt.md` and `workflow/system-prompt.md`. A search for "TTC catalog" and for "85 techniques" finds nothing in them.
- **Suggestion:** Change the comment in `index.ts`. Add one sentence to each of the two sections of `evaluation/README.md`, naming the catalog queries that are left out and `catalog-lookup.test.ts`, which checks them now. A docs-only fix needs no test.
- **Status:** resolved (08934d6) — no test: only a comment and a document changed.

## F9: Other project rules checked [info] [open]
- **Lens:** project-rules
- **Severity:** info
- **Section:** whole change
- **Issue:** What was checked beyond F8:
  - **Style guide.** The new TypeScript uses two-space indentation and camelCase.
  - **`api-conventions.md`.** It is about REST APIs. The new answer fields (`idChanged`, `attackVersion`, `guidanceSource`) follow the camelCase of the existing tool answers, and each has a row in `docs/ocsf-aws-mapping.md`, which `ocsf-mapping.test.ts` enforces.
  - **`accessibility.md`.** The only interface change is one text in an SVG of `architecture.html`, with no change of structure.
  - **`lessons-digest.md`.** It has no entries.
  - **Constitution and decision register.** There is no `.aidlc/context/constitution.md`. The three decisions this change adds under `.aidlc/knowledge/decisions/` (two files joined, first paragraph, replacements resolved in the build) agree with the code.
  - **Deployment record against the code.** Its statements hold: the numbers; `T1562.008` gives `T1685.002`; the server cannot start the command; no new dependency; five requirements in the spec delta; `ttc.json`, the answer keys and the samples are not in the diff; only `event.json` and `tactic-id.json` of `catalog_lookup` differ in the stored results. The one omission is F5.
  - **Check results.** Build, typecheck and `npm test` (3,057 of 3,057) exit 0 on 2e2cc88, macOS, Node 24.15. Linux was run at 43f008c only. Since then one test and one line of HTML changed.
- **Suggestion:** None.
- **Status:** open

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief reports that `aidlc compliance list` shows none, so no compliance check was run and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open

## F11: No findings — security [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change, `git diff main...HEAD` (HEAD 86784e2, code of 08934d6, 14 commits, 62 files); catalog/update.ts, `readBody`, `download` and the guard in `updateCatalog`
- **Issue:** Second pass. The whole change was read again from the merge base against `.aidlc/guidance/secure-defaults.md`. No vulnerability and no secret was found, and the boundaries named in F1 are as described there. What changed since the first pass:
  - **F2 confirmed resolved by 08934d6.** `readBody` reads the body in chunks and throws when the total passes `SIZE_LIMIT_MB` (200) megabytes, before the chunk is kept. The throw leaves the `for await` loop, which cancels the stream. The count is of the bytes after decoding, so a compressed answer cannot get round it. The time limit still covers the body, because the same signal is on the request. The error leaves through the existing `catch`, so the message is "The download failed: it is larger than 200 MB. The catalog was not changed." The checksum is still compared before `JSON.parse`.
  - **Its test.** "stops a download that is too large (code-review F2, 20261227-attack-catalog)" in `tools/src/__tests__/catalog-update.test.ts` sends 201 MB and expects that message and an unchanged folder. The brief reports that it fails with `catalog/update.ts` of 2e2cc88 and passes on 08934d6 (`npm test`, exit 0, 3,059 of 3,059).
  - **File paths.** The guard now needs `catalog` and `package.json` under `root`. The output path is still fixed, and no path comes from an argument or from the source data.
  - **Dependencies and secrets.** The fix commit adds no package and no secret. `npm audit` on 08934d6: 0 vulnerabilities.
  - **Not verifiable here.** As in F1: this review ran offline and takes the match with MITRE's files from the recorded checksums. The brief reports that `npm run catalog:update` with the real download, on the new code, exits 0 and writes a file identical to the committed one.
- **Suggestion:** None.
- **Status:** open

## F12: No findings — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** whole change; commit 08934d6; findings F3 to F7
- **Issue:** Second pass. Production code, tests, documents and records were read again from the merge base. `catalog/attack.json` was sampled (its head, lines 1960 to 2110 and 7140 to 7360) and one stored `event.json` was read. Nothing new was found. Each earlier finding was checked against 08934d6:
  - **F3 confirmed resolved.** The guard in `updateCatalog` stops unless `root` has both `catalog` and `package.json`. The test "stops in dist, which has a folder catalog too (code-review F3, 20261227-attack-catalog)" removes `package.json`, gives a good source, and expects the error and an unchanged folder. Without the guard the file would be written and the test would fail. The brief reports that it fails with the old `update.ts`, and that `node catalog/update.js` started in `dist/` exits 1 with "This is not the root of the repository" and writes no file. The other tests of the command got a `package.json` in `beforeEach`, which the change needs.
  - **F4, accepted-risk: the reason holds.** The finding is minor, and AC-6 asks for a short description without markup, which the test checks. `T1685.006` was read again at `catalog/attack.json:7161` and ends with a colon as stated; every answer carries `mitreUrl` with the rest. About 40 descriptions were read in the samples and none has leftover markup. Not confirmed here: the count of five, and the list of other hits. This agent has no search tool, so both rest on the author's search.
  - **F5 confirmed resolved.** `catalog/README.md`, row "ID of an active technique", now says that the longer AWS description is not returned. "What is released" in `deployment-record.md` says the same and narrows "unchanged" to the event links and the detection and mitigation guidance. The stored `event.json` agrees. `code-complete.md` already said it. No other copy of the old sentence was found in the instance's records. No test, with the reason on the status.
  - **F6 confirmed resolved.** `docs/ARCHITECTURE.md`, request flow, step 5, no longer says "always with current IDs". It says that a revoked ID is replaced and that an AWS-only technique is returned as it is in `ttc.json`. The file comment of `catalog/lookup.ts` says the same of `parentId`. `README.md`, `workflow/README.md` and the tool description say only that a replaced ID gives the current technique, which holds.
  - **F7 confirmed resolved.** Entry 13 of `unattended-stops.md` now names the line of the page and the test to remove, and warns against reverting the whole commit.
  - **Tracing.** Every hunk of 08934d6 traces to one of F2, F3 and F5 to F8. 86784e2 changes only this file. The rest of the change traces as in the first pass.
  - **Noted, not a finding.** `design.md`, section 1, still describes the earlier guard ("Stop when `root` has no `catalog/` folder") and a download with a time limit only. F2 and F3 in this file record the difference, and `catalog/README.md` describes the command in words that still hold.
- **Suggestion:** None.
- **Status:** open

## F13: No findings — project rules [info] [open]
- **Lens:** project-rules
- **Severity:** info
- **Section:** whole change; tools/src/index.ts:5-6; evaluation/README.md, "Answers from before the neutral names" and "Answers from before the compact results"
- **Issue:** Second pass. Read again: `secure-defaults.md`, `accessibility.md`, `api-conventions.md`, `lessons-digest.md` (no entries), `removing-a-feature.md` and `.aidlc/context/style-guide.md`. There is no `.aidlc/context/constitution.md`. The three decisions and two modules under `.aidlc/knowledge/` still agree with the code. Nothing new was found.
  - **F8 confirmed resolved by 08934d6.** The comment in `tools/src/index.ts` now says "public technique catalog", as `tools/src/tools.ts` does. `evaluation/README.md` names the `catalog_lookup` queries that each frozen comparison leaves out, and both sentences match `isComparable` in `before-neutral-names.test.ts` (`tactic-id`) and in `before-compact-results.test.ts` (`event` and `tactic-id`). No test, with the reason on the status.
  - **Style guide.** The new lines in `catalog/update.ts` and its test use two-space indentation and camelCase.
  - **Deployment record against the code.** Its "Docs" section now lists the three documents changed after the first pass, and its other statements hold as in F9.
  - **Check results, all on 08934d6, macOS, Node 24.15, clean tree.** `npm run build`: exit 0. `npx tsc --noEmit`: exit 0. `npm test`: exit 0, 90 files, 3,059 of 3,059. `npm audit`: 0 vulnerabilities. No lint or docs check exists in the project, and no receipt exists because `verify.command` is not set.
  - **Not run on this commit.** Linux with Node 22 was last run at 43f008c. Since then `readBody` and the two new tests were added; they use `for await` over `response.body`, `ReadableStream` and `Response`. `design.md` names Node.js 22 on macOS and Linux as the target. "Build and test" on the pull request, step 3 of the release plan, shows it.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** Second pass. No pack installed. The brief reports that `aidlc compliance list` shows none, so no compliance check was run and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open
