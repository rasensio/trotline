---
artifact: code-review.md
reviewer: aidlc-reviewer
---

## F1: One small rule can use all memory or minutes of processor time, and stops the whole run [major] [resolved]
- **Lens:** security
- **Severity:** major
- **Section:** catalog/sigma-rule.ts:94-104 (`both`), 126-130 (`noneOf`), 211-212 (`isExcluded`), 270-277 (`selectedEvents`)
- **Issue:** Unconfirmed: no check result shows this; I found it by reading, and running `npm run catalog:suggest` on the file below settles it. `MAX_PARTS` limits the number of alternatives, the words of a condition and the events. Nothing limits the list `excluded` of one alternative. `both` copies both lists into a new one for every pair, so the lists grow with each `and`.
  - **Input:** one rule of about 21 KB for AWS CloudTrail. `f0: &a` is a list of 1,000 maps `{eventName: a}`. `f1: *a` to `f99: *a` are 99 aliases, which `maxAliasCount: 100` allows. The condition has 991 words: `N and N … (99 times) and (N or N … 99 times)`, with `N` = `not 1 of f*`.
  - **Result:** each `N` is one alternative with 100,000 excluded items. The chain of `and` gives one alternative with 9.9 million. The last `both` makes 99 alternatives of 10 million each, about 990 million references, or about 7.9 GB. Node ends with "heap out of memory". No list is printed and the other files are not read, which AC-13 asks for.
  - **Time:** `sel and N and N …` with 1,000 named events makes `isExcluded` run 1,000 times over about 20 million items. That is minutes for one rule, and a file of 256 KB can hold several.
  - **Any other error:** `selectedEvents` throws again every error that is not a `Skip`, such as "Invalid array length", so it also ends the command.
  
  AC-15 asks that a file which expands without limit is refused. `code-complete.md` says "The slowest file found now … takes about 2.4 seconds".
- **Suggestion:** Count the excluded items against a limit in `both` and in `several`, and throw `notSupported("its condition is too large")` above it. Remove repeated items from `excluded`. In `suggest.ts`, catch any error for one rule and list the rule as skipped. Add a test with the rule above that expects the skip within a time limit. Correct the sentence in `code-complete.md` in the same commit.
- **Status:** resolved (4267178). The limit is on the work for a whole rule, so it also covers repeated names and patterns. Errors other than a skip are still thrown, so that a fault in the code is not hidden.

## F2: The written pack keeps control and direction characters of a rule as they are [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** catalog/suggest.ts:76-91 (`statedText`, `sourceOf`), 223 (`JSON.stringify`)
- **Issue:** `printClean` removes `\p{Cc}`, `\p{Cf}`, `\p{Zl}` and `\p{Zp}` from the printed lines only. The output file gets `id`, `title`, `author` and `license` through `JSON.stringify`, which escapes only U+0000 to U+001F.
  - **Input:** a rule with `title: "Good rule \u202e…"`, or with U+009B or U+007F in `author`, and a valid event and technique.
  - **Result:** the file holds these characters raw. A person reads exactly this file for the review and then commits it. U+202E reorders the text shown in an editor or a diff. U+009B is a control sequence start for some terminals when the file is shown with `cat`.
  
  The test "do not steer the terminal or choose a path" checks only the printed lines. Its hostile title is in a rule that is skipped, so it never reaches the file.
- **Suggestion:** Skip a rule whose ID, title, author or licence has a character of these classes, with a reason of its own, or write such characters as `\uXXXX`. Add a test that reads the written file.
- **Status:** resolved (4267178)

## F3: Printed lists and the total input have no limit [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** catalog/suggest.ts:137-141; catalog/sigma-rule.ts:57, 168, 188, 192; catalog/sigma-files.ts:137-166
- **Issue:** Unconfirmed: the sizes are estimates by reading; `npm run catalog:suggest` on such files settles them. Secure defaults ask for a maximum length on every input field. `MAX_TEXT` and `MAX_LINKS` limit the output file, but three things stay open.
  - **Tags:** `techniqueTags` accepts any text after `attack.t` and a digit. A file of 256 KB with about 20,000 tags such as `attack.t10`, `attack.t11` and a title of 1,000 characters prints about 20,000 lines of 1 KB each. That is about 20 MB from one file.
  - **Messages:** the reasons "its condition names "…"" and "its condition has "… of"" carry a whole word of the condition, which can be nearly 256 KB long.
  - **All rules in memory:** `readRules` returns every parsed rule of every file before the first is used. The number of files and their total size have no limit. A folder with some hundred files of 256 KB made of many small values can fill the heap. `design.md` says "The command reads one file at a time".
- **Suggestion:** Skip a tag longer than a technique ID can be, for example 20 characters, and cut the words in the messages to `MAX_TEXT`. Handle each file as it is read, or stop with a clear message above a documented number of files or total size.
- **Status:** resolved (4267178)

## F4: Other security checks, nothing to report [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** catalog/sigma-files.ts, catalog/sigma-rule.ts, catalog/suggest.ts, catalog/load.ts, package.json, package-lock.json
- **Issue:** Trust boundaries that the diff touches, and what was checked without a finding:
  - **File paths:** no text of a rule is used as a path. The only path written is `--out`, from the user. A named path is read as the user gave it.
  - **Symbolic links and special files:** a link inside a folder is listed and not followed (`sigma-files.ts:127`). A pipe or device is refused by `isFile()` before reading (`:89`). The size is compared before and after reading.
  - **Output file:** `lstat` treats a link to nothing as existing, and `openSync(file, "wx")` neither follows a link nor overwrites. The file holds no path of the machine and no date.
  - **Deserialization:** `failsafe` schema, `resolveKnownTags: false`, `mapAsMap: true` and `maxAliasCount: 100`. Every value stays text, and no tag makes an object. The parse, the key check and `toJS` are in one `try`, so deep nesting ends as "not valid YAML".
  - **Prototype keys:** rules are `Map`s, `EXACT` is read with `Object.hasOwn`, and the written objects have fixed keys.
  - **Regular expressions:** all on rule text are anchored and linear. `fits` matches `*` without a regular expression.
  - **Terminal:** every printed line with rule text or a file name goes through `printClean`.
  - **`--rules-url`:** only `https:` or `http:`, no user name, password, query or fragment. It is only written, never requested. The file path is added with `encodeURIComponent` for each part.
  - **Network and subprocess:** none. The command imports `node:fs`, `node:path`, `node:url`, `node:util` and `yaml`, and `tools/src/index.ts` reaches none of its files.
  - **Answers of the server:** `lookup.ts` returns only event names from packs, never `reason`, `sigmaRules` or `reviewed`.
  - **Dependency:** `yaml` 2.9.1 with an exact version, an integrity hash in the lock file and no dependencies of its own. `npm audit` on ae15765 found 0 vulnerabilities. The `Dockerfile` runs `npm prune --omit=dev`.
  - **Secrets and access rights:** none in the diff. I found no secret in it.
- **Suggestion:** None.
- **Status:** open

## F5: Following the README to put a reviewed pack into use makes two tests fail [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** tools/src/__tests__/mapping-packs.test.ts, tests "holds no Sigma rule outside the made-up ones of the tests, and no link from one" and "have the text for NOTICE, which the check accepts"; catalog/README.md, "Reviewing suggestions"
- **Issue:** Unconfirmed: no check result shows this; `npm test` after the steps below settles it. The README tells the user to move the reviewed file to `catalog/packs/aws-sigma.json`, add it to `packs.ts`, add the text to `NOTICE` and run `npm test`. It says the run fails only for a missing reason, a missing licence or a missing notice. Two tests fail for a correct pack.
  - **First test:** it expects that no entry of any pack in `catalog/` has `sigmaRules` or `reviewed`, and that `NOTICE` does not contain "Detection Rule License". Both are false after the steps.
  - **Second test:** it expects `noticeProblems("packs/aws-sigma.json", pack, read("NOTICE"))` to have length 1. With the text in `NOTICE` it has length 0.
  
  AC-24 is about this change only ("This change adds no Sigma rule"). The tests hold it for every later change. This contradicts AC-19, AC-22 and the spec delta, which allow a second pack with links from Sigma rules. The failure message does not say what to do.
- **Suggestion:** Decide which is meant. Either take the pack entries and `NOTICE` out of the first test and keep only the check for `.yml` files in `catalog/`, and build the second test's notice without the section instead of reading the real `NOTICE`. Or keep the tests and add a step to the README that names both tests and says how to change them. Add a test that runs `packProblems`, `repeatedLinks` and `noticeProblems` on a made-up reviewed pack with the README's text.
- **Status:** resolved (4267178). Following the README with a made-up pack showed two more tests that failed, `catalog-lookup.test.ts` and `before-neutral-names.test.ts`. They are fixed too. The README now names `npm run reference:update`. In a copy, all tests then passed with 106 real links in use.

## F6: A link with `reviewed` and without `sigmaRules` passes every check, so the attribution can be lost unseen [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/check-packs.ts:44-54, 108-109; catalog/load.ts:55-56
- **Issue:** The licence check and `noticeProblems` run only when the entry has the key `sigmaRules`.
  - **Input:** a suggested entry in which a person writes a reason, sets `"reviewed": true` and deletes `sigmaRules`.
  - **Result:** `packProblems` and `noticeProblems` return nothing, `isInUse` is true, and the link is used with no author, licence or notice. AC-23 asks that Sigma content without them fails `npm test`.
  
  `design.md` says "A test cannot see what was removed". This case can be seen: the README table says that `reviewed` comes with `sigmaRules`.
- **Suggestion:** Report "has `reviewed` but no Sigma rule" in `packProblems` when `reviewed` is `true` and `sigmaRules` is missing. Keep `reviewed: false` without `sigmaRules` allowed if the made-up entry `example:MarkedByHand` is wanted. Add the case to "the check of links from Sigma rules".
- **Status:** resolved (4267178)

## F7: `--rules-url` with a file path gives an address that does not exist [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/suggest.ts:89, 181-187; catalog/sigma-files.ts:149; catalog/README.md, row `--rules-url`
- **Issue:** For a named file, `path` is its base name, and the reference is always `<address>/<path>`.
  - **Input:** `npm run catalog:suggest -- rules/a.yml --rules-url https://example.com/rules/a.yml --out o.json`.
  - **Result:** every entry refers to `https://example.com/rules/a.yml/a.yml`.
  
  AC-2 asks for the address of the rule. The README says "the address of the folder that you name", but `<file or folder>` may be a file, and `checkOptions` accepts it. No test uses the option with a file.
- **Suggestion:** Refuse `--rules-url` when the one path is a file, with a message that asks for the folder. Or document that the address is then the folder of the file. Add the case to the test "are refused before a rule is read".
- **Status:** resolved (4267178)

## F8: Three guards of AC-14 and AC-15 have no test [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/suggest.ts:192-209 (`writeNew`); catalog/sigma-files.ts:95
- **Issue:** Unconfirmed: no check result shows this; `npm test` with each change below settles it. By reading, all tests pass with each of these removed.
  - **The flag `wx`:** the tests of an existing file are all stopped earlier by `exists(out)` in `checkOptions`. With `"w"` in place of `"wx"`, a file that appears while the rules are read is overwritten, which AC-14 forbids. The branch for `EEXIST` is never reached in a test.
  - **The second size check:** `tooLarge(bytes.length)` after reading covers a file that grew after `statSync`.
  - **The cleanup:** `rmSync(file, { force: true })` after a failed write.
- **Suggestion:** Export `writeNew`, or test through `suggest` with a `print` function that creates the output file. The lists are printed after the write, so instead create the file from a mocked `readRules`. Expect the message "exists" and the old content. Say in one line why the other two cannot be tested, or mock `node:fs` for them.
- **Status:** resolved (4267178). The flag `wx` has a test. The second size check needs a file that grows between two system calls, and the cleanup needs a disk that fills up. Neither can be made here without replacing `node:fs`.

## F9: The change of "The links of a source are all in one pack" has no entry in the decision register [minor] [rejected]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/decisions/decision-register.md, first paragraph; catalog/README.md:43; tools/src/__tests__/mapping-packs.test.ts, test with the comment "code-review F4"
- **Issue:** The register says that it holds "changes to a stated constraint". This change replaces the sentence "The links of a source are all in one pack" in the README and in the test that held it by "A source has one pack, and can have a second one for its links from Sigma rules". The decision is only in `unattended-stops.md`, entry 6, as an interpretation, and in `requirements.md` under Decisions. The register has only ADR-0001. No other rule is broken: the style guide (2 spaces, camelCase), the pinned version and lock file of secure defaults, and the status Proposed of ADR-0001 are followed. The API and accessibility layers do not apply, because there is no REST API and no user interface. The lessons digest has no entries.
- **Suggestion:** Add a Proposed entry for the second pack of a source, with the options of entry 6, and log its question for the owner. Or state in `code-review.md` why this constraint is below what the register holds. No test can show it: it is a record.
- **Status:** rejected: `.aidlc/resources/rules/decision-register.md` counts a constraint as stated when it is in the constitution, `.aidlc/context/architecture.md` or an Accepted entry. The sentence was in `catalog/README.md`, and "one per source" in `README.md` and `docs/ARCHITECTURE.md`. None of these is one of the three. The choice is easy to undo, and `requirements.md` and entry 6 of `unattended-stops.md` record it. The rule says: "When unsure, it is not project-wide."

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F11: One file of 256 KB can give an output of several hundred MB, and a few such files end the run [major] [resolved]
- **Lens:** security
- **Severity:** major
- **Section:** catalog/suggest.ts:24-27 (`MAX_LINKS`, `MAX_TAGS`, `MAX_TEXT`), 155-157 (the checks for one rule), 122 and 172-174 (`kept`), 234-238 (`jsonOf`), 244-246 (the write)
- **Issue:** Unconfirmed: no check result shows this. I found it by reading, and the sizes are estimates. `npm run catalog:suggest -- <folder with the file below> --out o.json` settles it. The hostile files named in the brief do not include this one.

  Every limit is for one rule. Nothing limits a file or a run. One rule may have 1,000 links, and each link is written with its own copy of the rule's ID, title, author, licence and reference, of up to 1,000 characters each. That is about 5 MB of output for one rule of about 6 KB.
  - **Input:** one file of 256 KB with 45 rules for AWS CloudTrail, separated by `---`. Each rule has a title, ID, author and licence of 1,000 characters, and the titles differ in one character. It has 100 tags of active techniques, such as `attack.t1001`, and `eventSource: x.amazonaws.com` with a list of 10 made-up names in `eventName`. `--rules-url` is not given, so the reference is the ID.
  - **Why no limit applies:** 10 events and 100 techniques are 1,000 links, which is not above `MAX_LINKS`. 100 tags are not above `MAX_TAGS`. No text is above `MAX_TEXT`. The work for the rule is a few dozen, far below `MAX_WORK`.
  - **Result:** 45,000 copies of about 5.1 KB, so a file of about 230 MB. When `id`, `author` and `license` are aliases of the title (`title: &a …`, `id: *a`), a rule is about 2.7 KB, the file holds about 95 rules, and the output is about 480 MB.
  - **Memory:** `kept`, which 4267178 added, holds one text of about 5 KB for each link until the run ends. That is the size of the output once more, beside the JSON text itself.
  - **Several files:** with three such files, 768 KB in total, the JSON text is longer than the longest text that Node allows, about 512 MB. `JSON.stringify` throws "Invalid string length", or Node ends before that with "heap out of memory". No file is written and no list is printed. AC-13 asks that the command goes on with the other files.

  The comment at `:24` says that the limits "keep a hostile rule from filling the disk". `test-results.md`, fault 2, counted 45 MB from one rule as a fault against AC-15. Secure defaults ask for a maximum size on every input.
- **Suggestion:** Count what the run will write, for example the characters of the rule texts for each link, against one documented limit for the whole run, such as 20 MB. Above it, list the rule as skipped with a reason of its own, or stop with a clear message before anything is written. In `kept`, store each distinct rule text once and keep only its number with the link key and the notes. Add a test with a few rules at the limits of one rule that expects a small output file, citing `code-review F11`. Correct the comment at `:24`, and name the limit in `catalog/README.md` under "What is skipped".
- **Status:** resolved (9670dd5). The limit is on the whole file, counted before a rule is added. `kept` still holds each text, but no more than that limit.

## F12: Fixes of F1, F2 and F3 confirmed [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** catalog/sigma-rule.ts:62-68, 93, 114, 125, 145, 186, 244, 265; catalog/suggest.ts:41, 143-146, 234-238, 250; catalog/sigma-files.ts:48, 141-169; the tests citing `code-review F1`, `F2` and `F3`
- **Issue:** Each fix was read in 4267178 and at HEAD, together with its test. Nothing outside `.aidlc/state/` changed after 4267178.
  - **F1, confirmed.** `spend` counts the work before each copy or comparison: the values of a field, both sides of every pair in `both`, the parts in `either` and `noneOf`, the names for a pattern, and the exclusions for each event. `eventsOfRule` sets the count to 0 for each rule. The finding's rule adds 100,000 exclusions with the first `and`, so it is refused there. The test at `sigma-rule.test.ts:225` builds that rule and the variant with 1,000 events, and expects the skip in under 4 seconds of processor time. The brief says that the file with this test ends with out of memory on the old code, and that both rules now take 0.13 s. The test at `:241` shows that one rule does not use up the limit of the next.
  - **F1, the part that was not done.** Errors other than a skip are still thrown. I accept the reason: by reading, no text of a rule reaches another error inside `selectedEvents`. The levels are limited to 50, and the joins are loops. F11 is an error outside it.
  - **F1, real rules.** The brief gives the same numbers for the public SigmaHQ rules as before the fix, so the limit refuses none of them.
  - **F2, confirmed.** `jsonOf` writes every character of the four classes as `\uXXXX` in the whole text, a character above U+FFFF as two, and keeps only the line breaks of `JSON.stringify`. The test puts U+202E, U+009B, U+007F, U+2028 and U+E0041 into the title of a rule that reaches the file, reads the file, and checks that parsing gives the title back. The brief says that it fails on the old code.
  - **F3, confirmed for the printed text.** A rule with more than 100 techniques is skipped. `shown` cuts titles, technique IDs, words of a condition and parser messages to 200 characters. The tests check the 100 lines, the skip at 101 tags, and lines under 700 characters. By my estimate the printed lists can still be about 20 times the input (100 lines for a rule of 1.6 KB), down from about 80 times. That stays in proportion to the input, so I add no finding.
  - **F3, confirmed for the parsed rules.** `readRules` gives each rule to `use` before the next file is read. The test deletes the second file from inside the callback and expects it as unread. What the run keeps of each rule is still not limited: see F11.
  - **Checked again, nothing new.** The new `statSync` in `checkOptions` reads a path from the user. The command reaches the same six files and five packages. `yaml` is still pinned at 2.9.1, and `npm audit` found 0 vulnerabilities on ef11a5a. I found no secret in the diff.
- **Suggestion:** None.
- **Status:** open

## F13: No findings — adversarial [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** tools/src/__tests__/mapping-packs.test.ts, check-packs.ts:55, sigma-suggest.test.ts, catalog-lookup.test.ts:28, evaluation/__tests__/before-neutral-names.test.ts:20 and 145; catalog/suggest.ts:202, 208; catalog/README.md, "Reviewing suggestions"
- **Issue:** Nothing new in this lens. The fixes of F5 to F8 are confirmed. The build, `npx tsc --noEmit` and the three shards of `npm test` ended with exit 0 on ef11a5a, with 3,273 of 3,273 tests passed.
  - **F5, confirmed.** The first test now checks only that `catalog/` has no `.yml` file. The second builds its notice from an empty text. `vi.mock` of `catalog/packs.js` works in both older tests, because their server runs in the test's own process (`connect` in `evaluation/reference-results.ts`). The copy for the tour gets a `packs.js` with the same export. Step 5 of the README names `npm run reference:update`, which `package.json` has. Entry 18 of `unattended-stops.md` records the change to the older tests.
  - **F5, its test.** The test that cites `code-review F5` also passes on the old code, because the fault was in other tests and not in the code under test. What shows the fix is the run in the brief: the README steps in a copy with 106 real links, then 3,275 tests passed. I accept that.
  - **F6, confirmed.** `packProblems` reports `reviewed: true` without `sigmaRules`, and the test expects that exact message. `reviewed: false` without `sigmaRules` is still allowed, as the fixture entry `example:MarkedByHand` needs. `design.md` now says what the check cannot see.
  - **F7, confirmed.** `checkOptions` refuses `--rules-url` when the one path is a file, the test row expects the message, and the README row says "which is a folder".
  - **F8, confirmed.** `writeNew` is exported, and its test fails with `"w"` in place of `"wx"`. I accept the reasons for the two guards without a test.
  - **Tracing.** Every hunk of 4267178 traces to one of F1 to F8. `kept` gives the same file as the comparison it replaced, and the test "keeps two copies of a rule once" covers it. `code-complete.md` no longer has the sentence about 2.4 seconds.
  - **AC-24.** The diff from `main` has no file under `catalog/packs/`, no change to `NOTICE`, and no change to `catalog/lookup.ts`, `catalog/list.ts` or `tools/src/index.ts`.
  - **Not run.** Linux with Node 22, as the brief says. Two tests limit processor time to 4 seconds and will run there for the first time on the pull request.
- **Suggestion:** None.
- **Status:** open

## F14: No findings — project rules [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/resources/rules/decision-register.md; .aidlc/decisions/decision-register.md; .aidlc/context/architecture.md; .aidlc/context/style-guide.md; .aidlc/guidance/secure-defaults.md, lessons-digest.md
- **Issue:** Nothing new in this lens.
  - **F9, the rejection stands.** The rule counts a change to a constraint that is stated "in the constitution, the architecture doc, or an Accepted entry". There is no constitution. `.aidlc/context/architecture.md` says nothing about packs. The register has only ADR-0001, which is Proposed. The choice is a two-way door, and entry 6 of `unattended-stops.md` and `requirements.md` record it.
  - **F9, one detail of its reason is not exact.** The words "one per source" were also in `README.md` and `docs/ARCHITECTURE.md`, and this change edits both. They are documents of the project, not the context document that the rule names, so the judgment does not change.
  - **Other rules.** The code of 4267178 uses 2 spaces and camelCase. The dependency stays pinned, with the lock file. ADR-0001 is still Proposed, with its question open for the owner, as the unattended rule requires. The API and accessibility layers do not apply. The lessons digest has no entries.
  - **Secure defaults.** The rule on a maximum size for every input is the basis of F11, which is filed under security.
- **Suggestion:** None.
- **Status:** open

## F15: No findings — compliance, second pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief says so and carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open

## F16: Fix of F11 confirmed, and F1 to F3 still hold [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** catalog/suggest.ts:24-27 (`MAX_OUTPUT_MB`, `LINK_SIZE`), 49-53 (`jsonOf`), 136 and 172-182 (`size`, `perLink`, `added`); catalog/sigma-rule.ts:82-83 (`EXACT`); catalog/README.md, "What is skipped"; tools/src/__tests__/sigma-suggest.test.ts:285-303; mapping-packs.test.ts:125
- **Issue:** I read 9670dd5 and the code at HEAD, with the test that cites `code-review F11`. After 9670dd5 only files under `.aidlc/state/` changed.
  - **F11, what the fix does.** `addRule` counts what a rule would add before any of its links is kept. Above 20 MB the rule is listed as skipped with a reason of its own, and the next rules are still read. The comment is corrected, the README names the limit, a test holds that sentence against `MAX_OUTPUT_MB`, and `code-complete.md` names the third limit. That is what the finding asked.
  - **F11, the part that was not done.** `kept` still holds one text for each link. Only links of counted rules reach it, so it stays below the limit. I accept that.
  - **The count is an upper limit.** By reading, the file cannot be larger than `size`.
    - `jsonOf(source)` is the function that writes the file, and it is measured with `Buffer.byteLength`. So a hidden character counts with the 6 bytes of its `\uXXXX`, and other text with its UTF-8 bytes.
    - A service and an event name can only be ASCII (`EXACT`), so their length is their bytes.
    - What a link writes beside these is the names of the fields, an active technique ID, the indentation and at most three fixed notes. I count about 600 bytes, below the 1,000 of `LINK_SIZE`.
    - The second copy of the source covers the reference of the entry and the licence in the head of the pack.
    - A link that is already there, or a copy of a rule, is counted and not written. That only makes the count larger. See F18.
  - **The test fails without the fix, by reading.** On the old code its 20 rules give 20,000 copies of about 5.6 KB, a file of about 110 MB, so `toBeLessThanOrEqual` fails. No rule is skipped there, so `toBeGreaterThan(10)` fails too. With the fix the first rule counts about 12.1 MB, the other 19 are skipped, and the rule "Usual" is still written. The brief says that the test was not run on the old code. Its own check shows the old fault with three files: "Invalid string length" and no file before, and 0.25 s, a file of 6.0 MB and 281 skipped rules after.
  - **Real rules.** The brief says that the file for the public SigmaHQ rules is byte for byte the same as before 9670dd5.
  - **F1, F2 and F3 hold.** 9670dd5 does not touch `sigma-rule.ts` or `sigma-files.ts`. It moves `jsonOf` up and lets it take one rule as well; its body is the same. The tests citing F1, F2 and F3 are unchanged, and the brief gives exit 0 for the build, `npx tsc --noEmit` and the three shards of `npm test` on 46314b7, with 3,274 of 3,274 tests passed.
  - **Checked again, nothing new.** The command reaches the same six files and five packages. `yaml` is pinned at 2.9.1, and `npm audit` found 0 vulnerabilities on 46314b7. No text of a rule is used as a path. I found no secret in the diff.
- **Suggestion:** None.
- **Status:** open

## F17: One hostile file can use up the 20 MB, and every real rule after it is then skipped [minor] [accepted-risk]
- **Lens:** security
- **Severity:** minor
- **Section:** catalog/suggest.ts:174-180 (`added`, `size`); catalog/sigma-files.ts:123-124 (the order of the files); catalog/README.md, "What does not fit into the file"
- **Issue:** Unconfirmed: no check result shows this with real rules after the hostile file; I found it by reading, and the sizes are estimates. `npm run catalog:suggest -- <folder below> --out o.json` settles it. The limit is one amount for the whole run, and rules take from it in the order of the file names. One rule may take about 12 MB of it.
  - **Input:** a folder with the 58 public AWS rules and one more file, `0.yml`, which sorts first. Its first rule is the one of the F11 test: 1,000 links and three texts of about 900 characters, counted as about 12.1 MB. Its next rules have the same texts and fewer links, and take the rest down to under 2 KB.
  - **Result:** each real rule needs about 1.7 KB or more for one link, so all 58 are skipped with "the file with the suggestions would be larger than 20 MB". The written file holds only the made-up links. The brief's check shows the same effect among hostile rules: 281 of 282 were skipped.
  - **The advice does not help here.** The README says to run the command again for the skipped rules. A second run on the same folder reads `0.yml` first again and gives the same result. Nothing printed says which rules took the room.

  The command ends normally and names every skipped rule, so the user can see it and remove the file. That is why this is minor.
- **Suggestion:** Limit what one rule may add, for example to 1 MB, with a reason of its own, so that a single rule cannot take most of the file. When rules were skipped for the size, print the files whose rules took the most. Say in the README that files are read in the order of their names, and that the user names the files of the skipped rules in the second run. Or mark this `accepted-risk`: any limit for the whole run can be used up by the input.
- **Status:** accepted-risk: the command ends normally and lists every skipped rule. The user chooses the files and can leave the hostile one out. The 58 public AWS rules need 61 KB of the 20 MB.

## F18: The reason "would be larger than 20 MB" is given at about a third to a half of that size [minor] [accepted-risk]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** catalog/suggest.ts:173-177 (`perLink`, the reason); tools/src/__tests__/sigma-suggest.test.ts:296-297
- **Issue:** `perLink` counts the whole rule twice and adds 1,000 bytes. The file gets the rule once, plus its reference and about 600 bytes at most. Links that are already in a pack and copies of a rule are counted too, and they are not written.
  - **Input and result, from the brief:** three files of 256 KB with 94 rules each. One rule was written, the file has 6.0 MB, and 281 rules are listed with "the file with the suggestions would be larger than 20 MB". With the second rule the file would have about 12 MB.
  - **Usual rules:** a rule of about 350 bytes of texts is counted as about 1.7 KB for a link that writes about 650 bytes. So the reason appears when the file has about 7 to 8 MB.

  The sentence in the README, "It gets at most 20 MB", is true. The printed reason is not: it states what the file would be, and that is wrong by a factor of 2 to 3. The test accepts any file between 1 MB and 20 MB, so it does not show how close the count is.
- **Suggestion:** Count what is written: the bytes of `jsonOf(source)` once, plus the bytes of the reference, plus `LINK_SIZE`. Or keep the count and word the reason as an estimate, for example "the file with the suggestions could be larger than 20 MB". Then let the test expect a file above a stated part of the limit.
- **Status:** accepted-risk: the count is too high on purpose, so that the file never gets larger than the limit. Only the wording of the reason is not exact, and usual rules stay far below it.

## F19: Fixes of F5 to F8 still hold, and 9670dd5 traces to F11 [info] [open]
- **Lens:** adversarial
- **Severity:** info
- **Section:** catalog/suggest.ts; catalog/sigma-rule.ts; catalog/sigma-files.ts; catalog/load.ts; tools/src/__tests__/check-packs.ts, mapping-packs.test.ts, mapping-packs-review.test.ts, sigma-rule.test.ts, sigma-files.test.ts, sigma-suggest.test.ts; catalog/README.md; the records in `.aidlc/state/20261227-sigma-import/`
- **Issue:** I read the whole change again from the merge base. One new finding in this lens is F18.
  - **F5 to F8 hold.** 9670dd5 changes none of their code or tests: the check for `.yml` files, the notice built from an empty text, `vi.mock` of `packs.js` in the two older tests, the message for `reviewed: true` without `sigmaRules`, the refusal of `--rules-url` with a file, and the test of `writeNew` with an existing file. The brief gives exit 0 for all tests on 46314b7.
  - **Tracing.** Every hunk of 9670dd5 traces to F11: the limit and its count, the move of `jsonOf` that the count needs, the export of `MAX_OUTPUT_MB` that two tests need, the README line and the sentence in `code-complete.md`. It adds no option.
  - **Criteria.** AC-12: a rule skipped for the size is in the list of skipped rules and in their number. AC-13: the run goes on after such a rule, and the test shows it with the rule "Usual". AC-17: the count depends only on the rules and their order, so the same input gives the same file. AC-24: the diff has no file under `catalog/packs/` and no change to `NOTICE`.
  - **Rules read again without a finding.** The condition logic of `sigma-rule.ts` against the tables of `design.md`, the order of the skip reasons, the join of two rules in one entry, and `isInUse` against AC-18 and AC-19.
  - **Records.** `deployment-record.md` names the trial merge with `main` at `a8c67e3` and 3,328 tests, as the brief does. The numbers of tests in `code-complete.md` and `test-results.md` are those of their own phases.
  - **Not run.** Linux with Node 22. The F11 test writes a file of about 6 MB to the temporary folder and will run there for the first time on the pull request.
- **Suggestion:** None.
- **Status:** open

## F20: No findings — project rules, third pass [info] [open]
- **Lens:** project rules
- **Severity:** info
- **Section:** .aidlc/guidance/secure-defaults.md, accessibility.md, api-conventions.md, lessons-digest.md; .aidlc/decisions/decision-register.md; .aidlc/context/style-guide.md; .aidlc/context/architecture.md
- **Issue:** Nothing new in this lens.
  - **Secure defaults.** "Enforce maximum length, type, and format constraints on every input field": one file, one rule's work, its texts, tags and links, and now the written file all have a limit. The dependency is pinned, with the lock file.
  - **Style guide.** The code of 9670dd5 uses 2 spaces and camelCase.
  - **Decision register.** The limit of 20 MB is easy to change and binds nothing outside the command, so it needs no entry. ADR-0001 is still Proposed, with its question open for the owner, which the brief names as known.
  - **F9.** The rejection stands, for the reasons in F14.
  - **Other layers.** There is no REST API and no user interface, so the API and accessibility layers do not apply. The lessons digest has no entries. There is no constitution.
  - **The skill's rule on fixes.** 9670dd5 adds a test that cites `code-review F11`, and the claim it corrects is corrected in the comment, the README and `code-complete.md`.
- **Suggestion:** None.
- **Status:** open

## F21: No findings — compliance, third pass [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief says so and carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
