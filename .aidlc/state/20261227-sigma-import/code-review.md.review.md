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
- **Status:** rejected: `.aidlc/resources/rules/decision-register.md` counts a constraint as stated when it is in the constitution, `.aidlc/context/architecture.md` or an Accepted entry. The sentence was only in `catalog/README.md`. The choice is easy to undo, and `requirements.md` and entry 6 of `unattended-stops.md` record it. The rule says: "When unsure, it is not project-wide."

## F10: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** No pack installed. The brief carries no compliance check result, so no control was applied and no `code-review.md.compliance.md` is written.
- **Suggestion:** None.
- **Status:** open
