---
name: lessons
description: Lessons from completed instances — historical observations, not directives.
---

## 20261227-automated-checks — 2026-12-27

Drafted by the agent from the record; not reviewed by a person.

- A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it. Comparing the whole block with the expected text, with only named values free to vary, closed the gap. [test: tools/src/__tests__/ci-workflow.test.ts] — from 20261227-automated-checks, 2026-12-27
- Copying the code into a Linux container with macOS `tar` added `._*` files, which Vitest picked up as tests and failed on. Setting `COPYFILE_DISABLE=1` and passing `--no-xattrs --no-mac-metadata` avoided it. [observation] — from 20261227-automated-checks, 2026-12-27

## 20261227-aws-reference-results — 2026-12-27

Drafted by the agent from the record; not reviewed by a person.

- Stored results that used every search filter still missed part of one: its queries all matched on the same field, so dropping the other two fields would have gone unnoticed. The 25 deliberate breakages tried before the review had not shown this. A test that each searched field is matched alone closed the gap. [test: evaluation/__tests__/reference-results.test.ts] — from 20261227-aws-reference-results, 2026-12-27
- Test inputs made by changing the letter case of existing values were exact copies when a value had no letters, such as an IP address. The test missed it because it accepted a valid pair from either data set. Requiring the two inputs to differ, in each data set, exposed it. [test: evaluation/__tests__/reference-results.test.ts] — from 20261227-aws-reference-results, 2026-12-27

## 20261227-dependency-advisories — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- Updating one package with npm also moved a package it depends on to a newer version, although the old version still met the required range. Comparing the lock file with the design's package list did not reveal it, because the list had been taken from the same result. Comparing each moved package with the range that asks for it did. [observation] — from 20261227-dependency-advisories, 2026-12-28

## 20261227-free-root-agent-instructions — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A guide told people to confirm that a new profile was loaded by checking that its tools were listed. An older setup listed the same tools, so the check would have passed without the profile, and the program gave no error for a missing one. Checking for output that only the new instructions produce closed the gap. [observation] — from 20261227-free-root-agent-instructions, 2026-12-28
- A change of scope after the review replaced much of what had been reviewed, and it was merged without being reviewed again. The tests passed and the review record still said there were no open problems, because it named an earlier commit. Comparing the reviewed commit with the one being merged would have shown the gap. [observation] — from 20261227-free-root-agent-instructions, 2026-12-28

## 20261227-remove-live-aws — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- After a feature was removed, a test that searched the guides for known wording passed while the agent's prompt still told people to use the feature in other words. The list of files to correct had named the generated prompt but not the source that held the text. Reading the prompt in full found it. [guidance: .aidlc/guidance/removing-a-feature.md] — from 20261227-remove-live-aws, 2026-12-28
  repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27
- A review finding was marked resolved because the release plan told whoever opened the pull request to include a warning for users. The pull request was opened without it, and nothing compared the two. Reading the published description showed the gap. [observation] — from 20261227-remove-live-aws, 2026-12-28

## 20261227-correct-tool-docs — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A text check was narrowed because it rejected a harmless phrase, and it then missed two wrong phrases it had caught before. The fix came with a test for the harmless phrase only, so all tests passed, and a second review found the gap by reading the pattern. Adding test cases for phrases the check must still catch closed it. [test: tools/src/__tests__/guides.test.ts] — from 20261227-correct-tool-docs, 2026-12-28

## 20261227-ocsf-types-and-validation — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A test proved that every field and number in a mapping document existed in the schema, but not that they meant the right thing. The same number meant "read" in one event class and "update" in another, and "create" meant creating the user, not the key being added. The stored schema had its descriptions removed, so the test could not tell. Comparing each value with the official description, class by class, found it. [test: tools/src/__tests__/ocsf-mapping.test.ts] — from 20261227-ocsf-types-and-validation, 2026-12-28
- A list of the ways a new format would change today's answers missed six cases, such as events without a caller and the order of findings before a limit. The stored results could show only one of them, because the sample data held no records of the other kinds. Reading the code for each fallback value and each sort found them. [test: tools/src/__tests__/incomplete-records.test.ts] — from 20261227-ocsf-types-and-validation, 2026-12-28
  repeats: "Stored results that used every search filter still missed part of one: its queries all matched on the same field, so dropping the other two fields would have gone unnoticed." — from 20261227-aws-reference-results, 2026-12-27

## 20261228-update-existing-copy — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- An update guide said that an old version's access ended at the rebuild, but a server that was already running kept the old code until it was restarted. Following the steps on a real old copy did not reveal it, because the test started the server afresh each time. Asking what a running process still holds did. [observation] — from 20261228-update-existing-copy, 2026-12-28
- Tests that pinned the main statements of a guide left two required ones unprotected, and the deliberate breakages tried were only of statements the tests covered. Comparing the assertions with each statement in the requirements found both. [test: tools/src/__tests__/guides.test.ts] — from 20261228-update-existing-copy, 2026-12-28
  repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

## 20261228-feature-removal-guidance — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A test collected the file paths named in a text with a pattern and checked that each one existed. It passed although the pattern had skipped a file named without its folder, because it only required that at least one path was found. Comparing the collected paths with the expected list exposed the gap. [test: tools/src/__tests__/guidance.test.ts] — from 20261228-feature-removal-guidance, 2026-12-28
  repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

## 20261228-launcher-eval — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- Tests for a check that refuses unsafe input passed although parts of the check could be removed. One value was harmless without the check, because the command behind it rejected that value itself, and the numbers tried were only plain digits. Removing each part of the check in turn, and adding values that then do harm, closed the gaps. [test: tools/src/__tests__/start-server.test.ts] — from 20261228-launcher-eval, 2026-12-28
  repeats: "Stored results that used every search filter still missed part of one: its queries all matched on the same field, so dropping the other two fields would have gone unnoticed." — from 20261227-aws-reference-results, 2026-12-27
- An `eval` that found a home folder was replaced by a command whose output the script splits into fields. Old and new gave the same folder for the real accounts tried on three systems, yet the new one failed for a full name with a colon and for another version of the command on `PATH`. Reading the code for what each field can hold and which command answers found both. [test: tools/src/__tests__/start-server.test.ts] — from 20261228-launcher-eval, 2026-12-28
  repeats: "A list of the ways a new format would change today's answers missed six cases, such as events without a caller and the order of findings before a limit. The stored results could show only one of them, because the sample data held no records of the other kinds." — from 20261227-ocsf-types-and-validation, 2026-12-28

## 20261227-normalizer-interface — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- Removing an input check on purpose failed no test, and the record explained that a later step rejected the same values. That was wrong: the later step turned a list or a buffer into text and accepted it. Looking for an input that only the removed check stops found the gap. [test: tools/src/__tests__/okta-normalizer.test.ts] — from 20261227-normalizer-interface, 2026-12-28
  repeats: "Tests for a check that refuses unsafe input passed although parts of the check could be removed." — from 20261228-launcher-eval, 2026-12-28
- A function was changed to report a failure for one record instead of crashing. One unusable setting, shared by all records, then made every convertible record fail quietly. The new test missed it, because its stand-in converter ignored the setting. Checking the setting once before the call, and testing with a converter that reads it, closed the gap. [test: tools/src/__tests__/okta-normalizer.test.ts] — from 20261227-normalizer-interface, 2026-12-28
- A reviewer could not confirm in the repository what a number in a converted event means, because the stored schema lists the allowed numbers without their names. A comment that cites the source settled that one number. The others stay unchecked until the names are stored and a test compares them, which is queued as `20261228-ocsf-value-names`. [test: tools/src/__tests__/okta-normalizer.test.ts] — from 20261227-normalizer-interface, 2026-12-28
  repeats: "A test proved that every field and number in a mapping document existed in the schema, but not that they meant the right thing." — from 20261227-ocsf-types-and-validation, 2026-12-28

## 20261228-incomplete-record-answers — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- Tests written to protect every fallback for missing values passed, yet eight fallbacks could be changed without a failure. Breaking each one listed from the code, not from the tests, found them. The list named the converter of one log type in full and only some values of the others, and the review found another gap among those others. [test: tools/src/__tests__/incomplete-records.test.ts] — from 20261228-incomplete-record-answers, 2026-12-28
  repeats: "Tests that pinned the main statements of a guide left two required ones unprotected, and the deliberate breakages tried were only of statements the tests covered." — from 20261228-update-existing-copy, 2026-12-28
- A test searched joined text to show that a missing value counts as empty, but the value was at the start, so the search matched whatever replaced it. Searching across a missing value that stands between two present ones closed the gap, because only an empty text matches there. [test: tools/src/__tests__/incomplete-records.test.ts] — from 20261228-incomplete-record-answers, 2026-12-28
  repeats: "Stored results that used every search filter still missed part of one: its queries all matched on the same field, so dropping the other two fields would have gone unnoticed." — from 20261227-aws-reference-results, 2026-12-27

## 20261228-ocsf-value-names — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A test that pinned the wording of two documents passed while the wording was wrong. They said that some names were kept from the source, but the build script puts them together, and the test expected the same wrong sentence. Comparing the sentence with the code it describes found it. The test now holds the corrected wording, but it cannot tell whether a sentence is true. [test: tools/src/__tests__/ocsf-isolation.test.ts] — from 20261228-ocsf-value-names, 2026-12-28
  repeats: "A test proved that every field and number in a mapping document existed in the schema, but not that they meant the right thing." — from 20261227-ocsf-types-and-validation, 2026-12-28

## 20261227-aws-normalizers — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A rule that read one word in the middle of a log's operation name gave the opposite meaning for a variant: the source read of an S3 copy became a write. Neither sample held such a record, and the tests covered only the plain form. The first fix listed one exact name and left a possible sibling wrong. Looking at how the other names with the same word end closed the gap. [test: tools/src/__tests__/aws-s3-access.test.ts] — from 20261227-aws-normalizers, 2026-12-28
  repeats: "A list of the ways a new format would change today's answers missed six cases, such as events without a caller and the order of findings before a limit. The stored results could show only one of them, because the sample data held no records of the other kinds." — from 20261227-ocsf-types-and-validation, 2026-12-28
- One item left a check to another item that was being built at the same time, and noted it only in its own files. The other item's requirements never named the check, so it was not done, and all tests and reviews passed. Comparing the hand-over with the finished tests showed the gap. The check is queued as `20261228-aws-event-names`. [test: tools/src/__tests__/aws-normalizers.test.ts] — from 20261227-aws-normalizers, 2026-12-28
  repeats: "A review finding was marked resolved because the release plan told whoever opened the pull request to include a warning for users. The pull request was opened without it, and nothing compared the two." — from 20261227-remove-live-aws, 2026-12-28
- A deliberate breakage was counted as caught although only the build had failed, because the changed code did not compile. Written so that it compiled, the same breakage passed every test. Counting only failures of a behaviour test exposed the gap. [observation] — from 20261227-aws-normalizers, 2026-12-28

## 20261228-failed-sign-ins-in-errors-only — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A search filter was corrected to find failures that have no error code, while the agent's instructions still named the error code as the sign of a failure. An agent that follows them would report the newly found events as successes. All tests passed, because none compares the instructions with the tool. Searching the instructions for the field that the filter used to read showed it. The correction and its test are queued as `20261228-agent-reads-failed-sign-ins`. [test: tools/src/__tests__/guides.test.ts] — from 20261228-failed-sign-ins-in-errors-only, 2026-12-28
  repeats: "After a feature was removed, a test that searched the guides for known wording passed while the agent's prompt still told people to use the feature in other words." — from 20261227-remove-live-aws, 2026-12-28
- A criterion said that a wider filter would still return every event it returned before. That held for the filter but not for the answer, because the added matches count towards the result limit and can push earlier ones out. Neither sample was large enough to show it. Reading what happens after the filter did. [observation] — from 20261228-failed-sign-ins-in-errors-only, 2026-12-28

## 20261228-aws-event-names — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A test took its expected numbers from the document that the code follows, so the same mistake in both would pass. Changing one entry in both places showed it. Names written by hand for one call of each activity now catch a wrong number for an activity. A call placed under the wrong activity in both places still passes for the calls without such a name, which was accepted. [test: tools/src/__tests__/aws-cloudtrail.test.ts] — from 20261228-aws-event-names, 2026-12-28
  repeats: "A test proved that every field and number in a mapping document existed in the schema, but not that they meant the right thing." — from 20261227-ocsf-types-and-validation, 2026-12-28

## 20261227-evidence-honesty — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- The number of records an answer may hold was chosen by measuring runs of neighbouring records, and the longest fitted. A search by a part of a name picks out the longest records, and its answer was too long even before the change. Measuring searches that a user would type, with missing values included, showed it. The test covers one of the five tools. [test: tools/src/__tests__/answer-size.test.ts] — from 20261227-evidence-honesty, 2026-12-28
- After a tool was added, a diagram, its text alternative and a knowledge entry still gave the old number of tools. The test for the number read only the files that the task had listed, so it passed. Reading the other places that describe the tools found them. The test now reads the product pages too, but not the knowledge entries. [test: tools/src/__tests__/evidence-honesty-docs.test.ts] — from 20261227-evidence-honesty, 2026-12-28
  repeats: "After a feature was removed, a test that searched the guides for known wording passed while the agent's prompt still told people to use the feature in other words. The list of files to correct had named the generated prompt but not the source that held the text." — from 20261227-remove-live-aws, 2026-12-28

## 20261228-agent-reads-failed-sign-ins — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A test that looks for wrong statements skipped every list item that held the parts of the right rule, so a wrong sentence added to that same item passed. The wrong sentences tried had all stood in items of their own. Removing only the exact sentences of the rule, and checking all the text that is left, closed the gap. [test: tools/src/__tests__/guides.test.ts] — from 20261228-agent-reads-failed-sign-ins, 2026-12-28
  repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

## 20261227-offline-safety-and-scale — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A pattern that finds secrets was widened for one missed form, and it then also hid the port of ordinary URLs without a password. All tests passed, because every harmless URL with a port had a path or a query right after it. Two other pattern changes in the same work lost secrets that the older version had caught. A review that read the patterns found all three, and examples in both directions now cover them. [test: tools/src/__tests__/hide-text.test.ts] — from 20261227-offline-safety-and-scale, 2026-12-28
  repeats: "A text check was narrowed because it rejected a harmless phrase, and it then missed two wrong phrases it had caught before." — from 20261227-correct-tool-docs, 2026-12-28
- One of two overlapping rules for finding secrets could be turned off without a failing test, because the other rule also found the simple examples. Turning off each rule alone showed it. Examples that only the one rule can find closed the gap. [test: tools/src/__tests__/hide-json.test.ts] — from 20261227-offline-safety-and-scale, 2026-12-28
  repeats: "Tests for a check that refuses unsafe input passed although parts of the check could be removed." — from 20261228-launcher-eval, 2026-12-28
- A check that reports every process a server starts did not see the ones started with `spawnSync`, `execSync` or `execFileSync`, because Node.js does not announce these through `async_hooks`. The only planted attempt used `spawn`, so the test passed. Replacing the three functions in the check, with a planted attempt for each, closed the gap. [test: tools/src/__tests__/offline.test.ts] — from 20261227-offline-safety-and-scale, 2026-12-28
  repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27

## 20261227-typed-scopes — 2026-12-28

Drafted by the agent from the record; not reviewed by a person.

- A criterion asked each group to count its events from the wrong or an unknown place, so that they are not mixed in unseen. It was met as written, but without configured scopes nothing is compared, so events that the analyst had left out were still mixed in without a sign. Reading the criterion's purpose in the mode without configuration showed it. [test: tools/src/__tests__/scope-answers.test.ts] — from 20261227-typed-scopes, 2026-12-28
- A limit on the length of one value from a log did not limit the list that holds it: 20 values just under the limit could still make every answer too long to read. The test had planted a single very long value. A limit for the whole list, tested with the longest list it allows, closed the gap. [test: tools/src/__tests__/answer-size.test.ts] — from 20261227-typed-scopes, 2026-12-28
  repeats: "The number of records an answer may hold was chosen by measuring runs of neighbouring records, and the longest fitted." — from 20261227-evidence-honesty, 2026-12-28
- A check was replaced by a wider one, and the manual still described the old one until the fifth review pass. The criterion for the guides had named four places, and the manual was not among them. Listing every file that describes the old check, as the guidance on removing a feature asks, found it. The test now reads the manual's first message, but not the rest of the page. [test: tools/src/__tests__/scope-docs.test.ts] — from 20261227-typed-scopes, 2026-12-28
  repeats: "After a feature was removed, a test that searched the guides for known wording passed while the agent's prompt still told people to use the feature in other words. The list of files to correct had named the generated prompt but not the source that held the text." — from 20261227-remove-live-aws, 2026-12-28

## 20261227-neutral-tools — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A tool was widened from one log to several, and the criterion for the agent's prompt allowed new names but no other change of wording. The criterion was met, and the prompt still described the tool as a search of the one log. The tests passed, because they compared only names. Reading the prompt against what the tool now does showed it. [test: tools/src/__tests__/neutral-prompts.test.ts] — from 20261227-neutral-tools, 2026-12-29
  repeats: "A search filter was corrected to find failures that have no error code, while the agent's instructions still named the error code as the sign of a failure." — from 20261228-failed-sign-ins-in-errors-only, 2026-12-28
- Several tools shared one sentence in their descriptions, and a change made it untrue for two of them. After it was corrected there, a document and the spec still made the same claim, one of them in other words, so a search for the sentence did not find it. Looking for the claim in every text about these tools did. Adding this case to the guidance is queued as `20261229-changed-feature-guidance`. [guidance: .aidlc/guidance/removing-a-feature.md] — from 20261227-neutral-tools, 2026-12-29
  repeats: "A check was replaced by a wider one, and the manual still described the old one until the fifth review pass." — from 20261227-typed-scopes, 2026-12-28
- A test that translated old queries into new ones left out a filter value it had no translation for, so it could have compared the wrong queries without failing. Another test relied on a limit never being reached, and only a comment said so. Making each test fail when its assumption does not hold closed both gaps. [test: evaluation/__tests__/before-neutral-names.test.ts] — from 20261227-neutral-tools, 2026-12-29
  repeats: "A test collected the file paths named in a text with a pattern and checked that each one existed. It passed although the pattern had skipped a file named without its folder, because it only required that at least one path was found." — from 20261228-feature-removal-guidance, 2026-12-28

## 20261227-list-sources — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A test that the manual lists a new tool looked only for the tool's name. The manual already had the name, as a planned tool marked "Not available", so the test passed without the change. Comparing it with the manual from before the change showed it. The test now checks the table cell that says the tool is available. [test: tools/src/__tests__/list-sources-docs.test.ts] — from 20261227-list-sources, 2026-12-29
  repeats: "A guide told people to confirm that a new profile was loaded by checking that its tools were listed. An older setup listed the same tools, so the check would have passed without the profile, and the program gave no error for a missing one." — from 20261227-free-root-agent-instructions, 2026-12-28
- A new tool made a general sentence about all answers untrue in several guides and the prompt. The correction said that only the new tool was an exception, but three older tools were exceptions too, and a new test held the wrong sentence in place. Checking the sentence against every tool, not only the new one, found it. [test: tools/src/__tests__/list-sources-docs.test.ts] — from 20261227-list-sources, 2026-12-29
  repeats: "Several tools shared one sentence in their descriptions, and a change made it untrue for two of them." — from 20261227-neutral-tools, 2026-12-29
- Tests with a limit of a few seconds failed on correct code while other work used the processor. Runs were repeated until they passed, and the names of some failed tests were not kept, so nobody could show that those failures had the same cause. Running the same commit with a longer limit separated slow tests from wrong results. Making the tests independent of the load is queued as `20261229-tests-on-a-busy-machine`. [observation] — from 20261227-list-sources, 2026-12-29

## 20261227-compact-results — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A list of names taken from a log had a length limit, but the length was counted before a later step replaced secrets with markers. A marker can be longer than the secret, so planted names could make the list over three times as long as allowed. The only test with a secret in a name used one that gets shorter. Counting the names as the answer writes them closed the gap. [test: tools/src/__tests__/not-shown.test.ts] — from 20261227-compact-results, 2026-12-29
  repeats: "A limit on the length of one value from a log did not limit the list that holds it: 20 values just under the limit could still make every answer too long to read." — from 20261227-typed-scopes, 2026-12-28
- A test checked that each value of an original record is either shown or reported as left out, and it passed for every sample record. Test and code both read the record after JSON parsing, which keeps only the last value when a name is written twice, so neither could see the lost one. Asking what parsing itself drops found it. Numbers that parsing rounds are still not reported, which was accepted. [test: tools/src/__tests__/not-shown.test.ts] — from 20261227-compact-results, 2026-12-29
  repeats: "A test took its expected numbers from the document that the code follows, so the same mistake in both would pass." — from 20261228-aws-event-names, 2026-12-28

## 20261229-changed-feature-guidance — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A criterion asked for an instruction in one step of a page, but its test accepted the sentence anywhere on the page. The deliberate breakages had removed or changed text and never moved it, so none showed the gap. Reading only that step in the test, and trying a copy with the sentence moved to another step, closed it. [test: tools/src/__tests__/guidance.test.ts] — from 20261229-changed-feature-guidance, 2026-12-29
  repeats: "A test that the manual lists a new tool looked only for the tool's name. The manual already had the name, as a planned tool marked "Not available", so the test passed without the change." — from 20261227-list-sources, 2026-12-29

## 20261229-spec-text-for-list-sources — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- Statements about the tools were checked by hand on a branch while another item that changed the same tools was merged into `main`. The branch passed every check, and its records described code that was no longer current. Repeating the checks on a trial merge with `main`, and naming both commits, showed that the statements still held. A check on the branch alone cannot show what another item has added. [observation] — from 20261229-spec-text-for-list-sources, 2026-12-29

## 20261227-neutral-workflow — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A product name in several rules was replaced by general words that covered only two of the four kinds of events the product records. The author noticed this in one rule and corrected it there, and two other rules with the same replacement stayed too narrow. The tests passed, because they checked that the new words were present, not what they covered. Comparing every rule that had held the old name found them. [test: tools/src/__tests__/workflow-safeguards.test.ts] — from 20261227-neutral-workflow, 2026-12-29
  repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28
- A document that was said to list every safety rule had been made from the files as they were before the change, so it left out all the rules that the same change added. Its test passed, because it looked for missing entries only by a few known signs. Reading the new sections against the list showed the gap. The test now covers those sections, but not a new rule elsewhere. [test: tools/src/__tests__/workflow-safeguards.test.ts] — from 20261227-neutral-workflow, 2026-12-29
  repeats: "A test that guards a configuration file by looking for known bad settings passed on every setting nobody had listed, and trying only the listed breakages did not reveal it." — from 20261227-automated-checks, 2026-12-27
- Advice that is loaded only for one vendor's data held two limits on conclusions that apply to any data, so other cases would have run without them. A criterion ruled this out in its last sentence, and no test covered that sentence. Reading the advice for limits, and looking for each in the main instructions, found both. The test holds these two and does not find a new one. [test: tools/src/__tests__/guidance-for-sources.test.ts] — from 20261227-neutral-workflow, 2026-12-29
  repeats: "Tests that pinned the main statements of a guide left two required ones unprotected, and the deliberate breakages tried were only of statements the tests covered." — from 20261228-update-existing-copy, 2026-12-28

## 20261229-tests-on-a-busy-machine — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A script that stops a test run and its processes left some behind when a test had started a run of its own, because the inner run has a process group that the outer one cannot reach. This was corrected for Ctrl-C first, and the same fault remained when the run ended by itself. The test for Ctrl-C had covered only one level. Going through every way a run can end, each with a run inside a run, found both. [test: tools/src/__tests__/run-tests.test.ts] — from 20261229-tests-on-a-busy-machine, 2026-12-29
  repeats: "The author noticed this in one rule and corrected it there, and two other rules with the same replacement stayed too narrow." — from 20261227-neutral-workflow, 2026-12-29
- A check limited both how fast the time of a search grows and how long it takes in total. The second limit could be deleted without a failing test, because the slow searches tried were all rejected by the first. A search that grows steadily but is slow throughout closed the gap, because only the second limit rejects it. [test: tools/src/__tests__/search-growth.test.ts] — from 20261229-tests-on-a-busy-machine, 2026-12-29
  repeats: "One of two overlapping rules for finding secrets could be turned off without a failing test, because the other rule also found the simple examples." — from 20261227-offline-safety-and-scale, 2026-12-28
- A change that removed short time limits from the tests, because they fail on a busy machine, gave two of its own new tests a limit of 15 seconds that they did not need. Five full runs under load passed, so they did not show it. Asking of each new limit whether the test has to reach it did. [guidance: AGENTS.md] — from 20261229-tests-on-a-busy-machine, 2026-12-29
  repeats: "Tests with a limit of a few seconds failed on correct code while other work used the processor." — from 20261227-list-sources, 2026-12-29

## 20261227-host-adapters — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- New tests had a time limit of 30 seconds, while another item merged during the work had just removed such limits from `main`. A trial merge had no conflict and passed, because a short limit fails only on a busy machine. Comparing the new tests with the current rules on `main` found it. A test for this is queued as `20261229-no-short-test-limits`. [test: tools/src/__tests__/test-limits.test.ts] — from 20261227-host-adapters, 2026-12-29
  repeats: "A change that removed short time limits from the tests, because they fail on a busy machine, gave two of its own new tests a limit of 15 seconds that they did not need." — from 20261229-tests-on-a-busy-machine, 2026-12-29
- A criterion asked for one start of the real program, to check a list of approved tools. The program shows every tool whether or not it is on the list, and the user's own settings can approve a tool too, so the start would have looked the same with a wrong list. A second start with one tool removed from the list was refused, and that showed it. Steps for repeating this are queued as `20261229-repeat-the-approval-check`. [guidance: adapters/claude-code/README.md] — from 20261227-host-adapters, 2026-12-29
  repeats: "A guide told people to confirm that a new profile was loaded by checking that its tools were listed. An older setup listed the same tools, so the check would have passed without the profile, and the program gave no error for a missing one." — from 20261227-free-root-agent-instructions, 2026-12-28
- A small fix in a test file was committed after all tests had passed, although the file had a type error and the build failed. The test runner does not check types, so only the build shows such an error. [guidance: AGENTS.md] — from 20261227-host-adapters, 2026-12-29

## 20261229-no-short-test-limits — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A check that compares each value with a setting would have passed for every file if the setting was missing, because a comparison with a missing value is never true. A test that fixed the setting's value hid this, and would also have failed on a wanted change of it. Asking what the check does without the setting found it, and the check now fails in that case. [test: tools/src/__tests__/time-limits.test.ts] — from 20261229-no-short-test-limits, 2026-12-29
  repeats: "A test that translated old queries into new ones left out a filter value it had no translation for, so it could have compared the wrong queries without failing." — from 20261227-neutral-tools, 2026-12-29
- A guide said that a new check finds every breach of a rule, but the check reads only some ways of writing one. The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected. Adding the knowledge entries to the guidance is queued as `20261229-knowledge-entries-in-guidance`. [guidance: .aidlc/guidance/removing-a-feature.md] — from 20261229-no-short-test-limits, 2026-12-29
  repeats: "After a tool was added, a diagram, its text alternative and a knowledge entry still gave the old number of tools." — from 20261227-evidence-honesty, 2026-12-28

## 20261229-repeat-the-approval-check — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- An unattended session used the sign-in of the machine for a check that the item asked for, and recorded this as its own interpretation, although the rules make real credentials a hard stop. A person had allowed such checks, but only in notes outside the repository, so the record showed no permission until the review asked for one. Comparing the type of the entry with the rule it quoted showed the gap. [observation] — from 20261229-repeat-the-approval-check, 2026-12-29
- A guide explained how to read the results of a check, and a sentence added for one unclear result also covered the clearest sign of a failure, which then read as "the check showed nothing". The tests passed, because they looked for each sentence alone. Going through every combination of the output lines, and asking which explanations fit, found it. The test holds the corrected words and does not find a new conflict. [test: tools/src/__tests__/approval-check-docs.test.ts] — from 20261229-repeat-the-approval-check, 2026-12-29
  repeats: "A text check was narrowed because it rejected a harmless phrase, and it then missed two wrong phrases it had caught before." — from 20261227-correct-tool-docs, 2026-12-28
- A trial put a stand-in for a program first on the `PATH`, and the real program was started all the same, with the sign-in of the machine. zsh had read its startup file, which put the real program's folder first. A shell that reads no startup file (`zsh -f`, or `bash --noprofile --norc`), and `command -v` before the first start, would have avoided or shown it. [observation] — from 20261229-repeat-the-approval-check, 2026-12-29

## 20261227-read-only-and-injection-tests — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A check read each source file with a parser and skipped imports of the project's own files, because those are checked themselves. The list of files to check came from an older helper that finds imports with a regular expression, so a file imported in an unusual way would have been neither read nor reported. All tests passed. Asking what makes sure that a skipped file is on the list found it. The list now comes from the same parser. [test: tools/src/__tests__/read-only-code.test.ts] — from 20261227-read-only-and-injection-tests, 2026-12-29
  repeats: "A test collected the file paths named in a text with a pattern and checked that each one existed. It passed although the pattern had skipped a file named without its folder, because it only required that at least one path was found." — from 20261228-feature-removal-guidance, 2026-12-28
- A scorer that fails a report for a wrong conclusion missed it when the label had one more word ("Incident severity: Low") or shared a line with another field. Testing had just corrected two other forms, and only those. A correct sentence elsewhere in the report then let it pass. Trying variants of the label, each in a report that is otherwise good, showed it. Three rare forms are still read wrong, which was accepted. [test: evaluation/__tests__/score.test.ts] — from 20261227-read-only-and-injection-tests, 2026-12-29
  repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28
- A design said that an existing test already covered one criterion, and the task that named the criterion was closed without a test for it. The existing test did not cover it, and all tests passed. The testing phase found the gap and added a test. [test: tools/src/__tests__/read-only-tools.test.ts] — from 20261227-read-only-and-injection-tests, 2026-12-29

## 20261229-knowledge-entries-in-guidance — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A review finding named three records with a wrong claim, and said of a fourth only that it had the right fact. The three were corrected, but the fourth repeated the wrong claim in two other lines, one of them in the rollback steps. The change under review had just added the instruction to look for other copies, and it was not followed. Reading every record in full for the claim, also those that are right in one place, found them in the next pass. [guidance: .aidlc/guidance/removing-a-feature.md] — from 20261229-knowledge-entries-in-guidance, 2026-12-29
  repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

## 20261227-attack-catalog — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A command checked that it was started in the root of the repository by looking for one folder. The build output has a folder of the same name, so the command would have run there and written a second copy of the data, which the program reads before the real one. The test had tried only a place without the folder. Asking which other places pass the check found it. [test: tools/src/__tests__/catalog-update.test.ts] — from 20261227-attack-catalog, 2026-12-29
- A design shortened texts from an outside source to their first paragraph, because a paragraph is whole. It had measured how long the paragraphs are, not how they end, and five of 706 stop at "such as:" before a list that is left out. The test checked length and markup, so it passed. Reading the ends of the shortened texts showed it. The five were accepted, and no test finds new ones. [observation] — from 20261227-attack-catalog, 2026-12-29
- A data set was replaced, and the requirements named four documents to correct. A diagram, a code comment and the notes on two older comparisons also described it, and only the review phase found them. The guidance that asks for a full list of such files existed, but the requirements and the design do not mention it. Having it read at the start of each phase is queued as `20261229-read-change-guidance-early`. [guidance: .aidlc/guidance/removing-a-feature.md] — from 20261227-attack-catalog, 2026-12-29
  repeats: "After a tool was added, a diagram, its text alternative and a knowledge entry still gave the old number of tools. The test for the number read only the files that the task had listed, so it passed." — from 20261227-evidence-honesty, 2026-12-28

## 20261227-mapping-packs — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- Links from event names to techniques were moved to a new file, and a test proved that none was lost or changed. At least eight of the names are probably never found in a real log, because the service or the call has another name there, such as `cloudwatch:DeleteLogGroup` for `logs:DeleteLogGroup`. Comparing the names with the documentation of the log showed it. Correcting them, with a test, is queued as `20261229-correct-aws-event-names`. [test: tools/src/__tests__/aws-pack-event-names.test.ts] — from 20261227-mapping-packs, 2026-12-29
  repeats: "A test proved that every field and number in a mapping document existed in the schema, but not that they meant the right thing." — from 20261227-ocsf-types-and-validation, 2026-12-28
- A test showed that a second data file can be added without a code change, but it added the file only after the first one. Placed before it, the second file could hide a notice in the answer, because the first link found was kept. A review that asked what happens in the other order found it. [test: tools/src/__tests__/mapping-packs-order.test.ts] — from 20261227-mapping-packs, 2026-12-29
- A fix after a review changed how a case behaves, and one section of the design was corrected with it. Another section and a knowledge entry kept the old statement until the next review pass. The guidance that asks for a search for other copies existed. [guidance: .aidlc/guidance/removing-a-feature.md] — from 20261227-mapping-packs, 2026-12-29
  repeats: "The three were corrected, but the fourth repeated the wrong claim in two other lines, one of them in the rollback steps." — from 20261229-knowledge-entries-in-guidance, 2026-12-29

## 20261227-current-tactics — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A test run that was meant to have no network did have one, in two items in a row. On macOS, the `sandbox-exec` rule `(allow network* (local ip "localhost:*"))` lets a program connect to any address. `curl` to a name can still fail there, because only the name lookup is blocked, so that check does not reveal it. Trying a connection to an address did. A block that works is queued for the guide as `20261229-network-block-for-checks`. [guidance: AGENTS.md] — from 20261227-current-tactics, 2026-12-29
- A new test read every file in a folder as data, so the `.DS_Store` that macOS can leave there made it fail with an unrelated error. Git ignores that file, so neither `git status` nor CI shows the cause. The review found it in the new test only. Putting such a file into the other folders showed the same fault in three older tests, which are queued as `20261229-stray-files-in-tests`. [test: tools/src/__tests__/current-tactics.test.ts] — from 20261227-current-tactics, 2026-12-29
  repeats: "Copying the code into a Linux container with macOS `tar` added `._*` files, which Vitest picked up as tests and failed on." — from 20261227-automated-checks, 2026-12-27

## 20261227-neutral-scorer — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A check of an input file was extended to "every part that the program reads", but it covered only parts that are missing. A mistyped status was still accepted and gave points for a wrong answer. Each review pass found more, because each fix covered only the kind of mistake that had been named. Going through every field that is read, and asking what happens when it is missing, empty or wrong, found them. Two rare mistakes are still accepted. [test: evaluation/__tests__/answer-keys.test.ts] — from 20261227-neutral-scorer, 2026-12-29
  repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28
- A word search was made stricter so that a name is not found inside a longer name with a hyphen. It then also missed the name in ordinary compounds such as "CreateUser-based", and nothing said so. The new tests covered only the longer names. Asking what the stricter pattern no longer finds showed it. The effect was kept, documented and tested. [test: evaluation/__tests__/techniques.test.ts] — from 20261227-neutral-scorer, 2026-12-29
  repeats: "A text check was narrowed because it rejected a harmless phrase, and it then missed two wrong phrases it had caught before." — from 20261227-correct-tool-docs, 2026-12-28
- Two kinds of secret that a check misses were documented as a limit, because the shared list of patterns has none for them. Another function in the repository finds both in the same text, by the name of the field. The test left these forms out, so it passed. Running both functions on the same examples showed it. Closing the gap is queued as `20261229-presigned-urls-in-reports`. [test: evaluation/__tests__/report-secrets.test.ts] — from 20261227-neutral-scorer, 2026-12-29

## 20261229-read-change-guidance-early — 2026-12-29

Drafted by the agent from the record; not reviewed by a person.

- A guidance page was made always-read so that agents see it when they write requirements, and the test proved only that the index says so. In 31 earlier items, all requirements sessions had read the two pages that the skill or the rule names, but only 3 and 7 had read two others that stand in the index alone. The page that was changed also stands only there. Searching the session transcripts for text of each page showed it. A name that fits the page better is queued as `20261229-name-for-change-guidance`. [guidance: .aidlc/guidance/index.yaml] — from 20261229-read-change-guidance-early, 2026-12-29
  repeats: "The guidance that asks for a full list of such files existed, but the requirements and the design do not mention it." — from 20261227-attack-catalog, 2026-12-29

## 20261227-sigma-import — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- A command that reads files from outside had a limit for each part of one rule, and testing had added another. A rule of 21 KB could still use all memory, because lists grew each time two parts were joined. After that was fixed, three files with many rules at the limits still gave more text than Node can write, because nothing limited the whole run. Asking what one rule, one file and one run can cost at most found both. [test: tools/src/__tests__/sigma-suggest.test.ts] — from 20261227-sigma-import, 2027-01-01
  repeats: "A limit on the length of one value from a log did not limit the list that holds it: 20 values just under the limit could still make every answer too long to read." — from 20261227-typed-scopes, 2026-12-28
- A design named half a second as the largest cost of reading a file at the size limit, from the files it had tried. A file of that size with 32,000 keys took 12.7 seconds, because the parser compares each key with all others. Trying a file with as many items of one kind as fit showed it. [test: tools/src/__tests__/sigma-files.test.ts] — from 20261227-sigma-import, 2027-01-01
  repeats: "The number of records an answer may hold was chosen by measuring runs of neighbouring records, and the longest fitted." — from 20261227-evidence-honesty, 2026-12-28
- A guide told users how to add a second data file, and four tests failed for whoever did so correctly. Two stated that the change itself adds no such file, and two older ones compared all data with stored answers. All tests passed, because the repository had no second file. Following the guide's steps in a copy showed it. The corrected tests allow such a file, but no test follows all the steps. [observation] — from 20261227-sigma-import, 2027-01-01

## 20261227-bundle-manifest — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- A default was meant for records that name no account of their own. A record whose account was there but could not be read, such as a list instead of text, got the default too, and could count as part of the case although it named another account. The tests had tried only a missing and a blank value. Asking what happens to a value that is there and cannot be read found it. [test: tools/src/__tests__/manifest-scope.test.ts] — from 20261227-bundle-manifest, 2027-01-01
- A test that keeps old answers as proof that a change altered nothing else left out the one source that the change added, by its name. Registering one more source in a copy made it fail, along with tests in nine other files, although no old answer had changed. All tests passed until then, because no later source existed. Correcting this is queued as `20270101-new-source-fails-tests`. [test: evaluation/__tests__/before-bundle-manifest.test.ts] — from 20261227-bundle-manifest, 2027-01-01
  repeats: "A guide told users how to add a second data file, and four tests failed for whoever did so correctly." — from 20261227-sigma-import, 2027-01-01
- A change made several statements of the specs untrue, and its spec delta named only some of them. The review named three more, those were added, and the next pass found two others. The guidance on changing a feature lists the places to look, but not the specs. Comparing every requirement about the changed tools with the code found them. Adding the specs to the guidance is queued as `20270101-specs-in-change-guidance`. [guidance: .aidlc/guidance/removing-a-feature.md] — from 20261227-bundle-manifest, 2027-01-01
  repeats: "The sentence was corrected in the guide and in the record, and a knowledge entry kept the wider claim until the next review pass, because only the places named in the finding were corrected." — from 20261229-no-short-test-limits, 2026-12-29

## 20261229-presigned-urls-in-reports — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- A second search was written for values that another function already finds, and it was tried only on texts that its own design had thought of. It missed values in a JSON list and with escaped slashes, which the older function finds. The older one misses a name in bold or in backticks, which the new one reads. Running both on the same forms showed the gaps on each side. Closing the one in the older function is queued as `20270101-secrets-after-markdown-names`. [test: evaluation/__tests__/report-secrets.test.ts] — from 20261229-presigned-urls-in-reports, 2027-01-01
  repeats: "Another function in the repository finds both in the same text, by the name of the field. The test left these forms out, so it passed." — from 20261227-neutral-scorer, 2026-12-29
- A test was added to show that a result never repeats a secret, and it was meant to pass before and after the change. Its text never reached the one place where the result quotes the report, so it passed whatever the code did. Asking which line has to break for the test to fail showed it. The corrected test fails when that line is switched off. [test: evaluation/__tests__/report-secrets.test.ts] — from 20261229-presigned-urls-in-reports, 2027-01-01
  repeats: "A test searched joined text to show that a missing value counts as empty, but the value was at the start, so the search matched whatever replaced it." — from 20261228-incomplete-record-answers, 2026-12-28
- A change closed a gap that a guide named, so the line about it was removed, and a test kept it from coming back. The new check still had smaller gaps, which the records named and the guide no longer did. Comparing the guide with the limits in the records found it. The guide now names them, and a test expects them there. [test: evaluation/__tests__/scorer-docs.test.ts] — from 20261229-presigned-urls-in-reports, 2027-01-01

## 20261229-correct-aws-event-names — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- Nine names in a data file were corrected, and its description and guide said that the log records all nine. The record of the comparison said that three of them were not confirmed. A test held the wider sentence in place, so it passed. Comparing each sentence for users with the rows it sums up found it. A test now expects the texts to name the three, but it does not find a new claim of this kind. [test: tools/src/__tests__/aws-pack-event-names.test.ts] — from 20261229-correct-aws-event-names, 2027-01-01
  repeats: "A test that pinned the wording of two documents passed while the wording was wrong." — from 20261228-ocsf-value-names, 2026-12-28
- While a correction of wrong names was being prepared, another item was merged that worked around the same wrong names, and its tests expected one of them. The requirements did not list that file, because it did not exist on `main` when they were written. Reading the new `main` at the start of the design found it, and the workaround was removed with its cause. Its tests now expect the right name. [test: tools/src/__tests__/sigma-suggest.test.ts] — from 20261229-correct-aws-event-names, 2027-01-01
  repeats: "A check on the branch alone cannot show what another item has added." — from 20261229-spec-text-for-list-sources, 2026-12-29
- 130 names were judged by a written rule for what counts as evidence. Rows that rested on the same sentence of a page got different results without a reason, and an exception that the design had made was missing from the rule. The test compared counts and links, so it passed. Comparing rows that rest on the same kind of evidence found both. [observation] — from 20261229-correct-aws-event-names, 2027-01-01

## 20270101-specs-in-change-guidance — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- A criterion said that the description of a page stays as it is, and the records named an existing test as its proof. The test read only the second of two sentences, so a change to the first would have passed. Comparing what the test's pattern matches with every part of the criterion showed it. The records now say what the test reads, and the first sentence was checked in the diff. [check: aidlc-code-review] — from 20270101-specs-in-change-guidance, 2027-01-01
  repeats: "A design said that an existing test already covered one criterion, and the task that named the criterion was closed without a test for it." — from 20261227-read-only-and-injection-tests, 2026-12-29

## 20261229-stray-files-in-tests — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- Three tests got the same small filter, and only the filter itself had a test. Taking it out of all three would have failed nothing in CI. The design gave one reason for all of them: a check would have to copy the project. That was true for two. The third already wrote to a temporary folder, where two empty files were enough. Asking for each test what fails when its filter is gone found it. [test: evaluation/__tests__/reference-results.test.ts] — from 20261229-stray-files-in-tests, 2027-01-01
- The test suite was run in a Linux container on a copy of the code without a git repository, and two tests failed although the code was right. They ask git which files it tracks or ignores. In a copy with a repository of its own, all tests passed. [observation] — from 20261229-stray-files-in-tests, 2027-01-01

## 20261229-name-for-change-guidance — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- A page was renamed while another branch added a new file that named it by its old name. Git merged that file without a conflict, because only one side had it. A test that searches the whole folder for the old name, and not only the files known at the time, failed and named the file. [test: tools/src/__tests__/guidance.test.ts] — from 20261229-name-for-change-guidance, 2027-01-01
  repeats: "A check on the branch alone cannot show what another item has added." — from 20261229-spec-text-for-list-sources, 2026-12-29
- Whether to make a change was decided by a check of files that are not in the repository. The requirements gave the result for each file, but not where the files are or what was searched for, so the reviewer could not confirm it. Adding both made it possible to repeat the check, with the same result. [observation] — from 20261229-name-for-change-guidance, 2027-01-01

## 20261227-okta-source — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- Two items changed the same requirement of a spec, and the second could not be closed after its merge. Its spec delta had been tried before the first item was closed. `main` was merged into the branch later, without a conflict in the spec, because the delta is in another file. The build and the tests passed, and nobody tried the delta again. A test for this is queued as `20270101-outdated-spec-deltas`. [test: tools/src/__tests__/spec-deltas.test.ts] — from 20261227-okta-source, 2027-01-01
  repeats: "A check on the branch alone cannot show what another item has added." — from 20261229-spec-text-for-list-sources, 2026-12-29
- A lookup was extended to a second source, and its tests asked for an event in the form that the new data has. The description of the tool tells the agent to ask in another form, which is right for the first source and finds nothing for the second. The answer then looks like a real "no". Asking in the form of the description showed it. Making both forms work is queued as `20270101-okta-events-in-catalog-lookup`. [test: tools/src/__tests__/okta-pack.test.ts] — from 20261227-okta-source, 2027-01-01
- A second source and a second data file made several documents incomplete, and one sentence untrue. Three review passes in a row each found another one, and a further one was found only after the merge. The requirements and the design do not mention the guidance that asks for a full list of such files. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md] — from 20261227-okta-source, 2027-01-01
  repeats: "The guidance that asks for a full list of such files existed, but the requirements and the design do not mention it." — from 20261227-attack-catalog, 2026-12-29

## 20270101-secrets-after-markdown-names — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- Random texts were compared before and after a change, and a few showed a secret that had been hidden before. They were set aside as scrambled text, or as something that the old rule leaves readable too. The review found a form among them that people could write, and the old rule hides it. The first fix covered a value in backticks, and the same leak remained for one in quotes. Trying the old rule on each leftover form, and each kind of value, showed both. [test: tools/src/__tests__/hide-markdown-names.test.ts] — from 20270101-secrets-after-markdown-names, 2027-01-01
  repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28
- Ten new timing tests were meant to show that a search stays fast on hostile text. Their texts held no name, so the search ended before it reached the new code, and they would have passed without it. Making the new code slow in a copy shows which tests reach it. The corrected texts end in a name, and the tests also expect one hidden value. [test: tools/src/__tests__/hide-text.test.ts] — from 20270101-secrets-after-markdown-names, 2027-01-01
  repeats: "Its text never reached the one place where the result quotes the report, so it passed whatever the code did." — from 20261229-presigned-urls-in-reports, 2027-01-01
- Timing tests that count processor time, and compare two times, still failed now and then in full runs on Linux, on correct code. The shorter texts are measured three times and the longest only once, so one slow measurement is enough to fail. Measuring again before failing is queued as `20270101-repeat-slow-timings`. [test: tools/src/__tests__/search-growth.test.ts] — from 20270101-secrets-after-markdown-names, 2027-01-01
  repeats: "Tests with a limit of a few seconds failed on correct code while other work used the processor." — from 20261227-list-sources, 2026-12-29

## 20270101-new-source-fails-tests — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- A new test imported a settings file that the Docker image does not have, so the image could no longer be built. The build and all tests passed, because the file is there outside the image, and CI does not build the image. Another test already had a comment about this trap. Comparing the import with what the `Dockerfile` copies found it. A test now finds such an import, but no other cause. Building the image in CI is queued as `20270101-docker-image-in-ci`. [test: tools/src/__tests__/docker-build.test.ts] — from 20270101-new-source-fails-tests, 2027-01-01
- A new test started two more test runs beside the others. One full run on Linux then failed in a timing test that the change had not touched, and the release plan said to try again. Repeated full runs with and without the new test showed that it was probably the cause: two of five failed with it, and none of four without. It now does less at a time. Letting timing tests measure again is queued as `20270101-repeat-slow-timings`. [test: tools/src/__tests__/search-growth.test.ts] — from 20270101-new-source-fails-tests, 2027-01-01
  repeats: "Tests with a limit of a few seconds failed on correct code while other work used the processor. Runs were repeated until they passed" — from 20261227-list-sources, 2026-12-29
- A test checks in a copy which tests fail when something new is added. It has to leave itself out of that run, and its first version failed in exactly that case. Nothing in the normal test run could show it. Adding something new by hand and running every test, this one included, did. [observation] — from 20270101-new-source-fails-tests, 2027-01-01

## 20270101-okta-events-in-catalog-lookup — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- The requirements listed every file that describes the changed feature, as the guidance asks. The design then added a list in the code that a later source has to be entered in, and this made another statement untrue, "a new pack needs only one line", in seven places. Implementation found one of them, and two review passes found the rest. Asking which texts describe what the design itself adds would have started the search earlier. Adding this to the guidance is queued as `20270101-design-in-change-guidance`. [guidance: .aidlc/guidance/changing-or-removing-a-feature.md] — from 20270101-okta-events-in-catalog-lookup, 2027-01-01
  repeats: "A second source and a second data file made several documents incomplete, and one sentence untrue. Three review passes in a row each found another one" — from 20261227-okta-source, 2027-01-01
- A lookup was corrected for one source, and the next source of the same kind would have had the same silent fault. The design named this risk and relied on a comment in the code. All tests passed, because they covered only the one source. A test that goes over every registered source closed the gap. It takes any colon in an event name for a service, so a source with colons for another reason still passes. [test: tools/src/__tests__/okta-pack.test.ts] — from 20270101-okta-events-in-catalog-lookup, 2027-01-01
  repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28

## 20270101-outdated-spec-deltas — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- A reader was written by the rules of another program and compared with it on thousands of inputs. The record said that both gave the same result for files with Windows line ends, but not that the result was nothing, so an error in such a file passes without a message. The comparison was not kept, and the reviewer could not confirm it. Trying the other program on such a file showed it. A test now states what the reader does with such files, but not whether the other program still does the same. [test: tools/src/__tests__/spec-deltas.test.ts] — from 20270101-outdated-spec-deltas, 2027-01-01
  repeats: "The requirements gave the result for each file, but not where the files are or what was searched for, so the reviewer could not confirm it." — from 20261229-name-for-change-guidance, 2027-01-01
- A new check was tried on 161 earlier commits while its requirements were written. This showed that it finds the one known case and raises no false alarm. Trying it on finished work too showed that every finished change would fail, because closing a change alters the text it is compared with. Both were known before the design began. [observation] — from 20270101-outdated-spec-deltas, 2027-01-01

## 20261227-non-aws-incident — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- An answer key gives points when a report holds one of several words. The words were chosen so that nobody gets the points by chance, and the tests tried only a good report, the same one without its section on gaps, and a careless one. The review found that a few common phrases were enough to pass one score. Scoring a short text that names no gap showed the same in the three older keys. A test for every key is queued as `20270101-gap-words-in-older-keys`. [test: evaluation/__tests__/answer-keys.test.ts] — from 20261227-non-aws-incident, 2027-01-01
- Everything in a made-up incident had to be fictional, and the tests checked addresses, domains and IDs. Two invented names of applications belonged to real products. Searching the web for each name found them. The first list of names that were looked up had the applications and left out the companies. A test now fails on a name that is not in the lists, but only for this incident, and it cannot tell whether somebody did the search. [test: evaluation/__tests__/larkfield-incident.test.ts] — from 20261227-non-aws-incident, 2027-01-01
  repeats: "The first fix listed one exact name and left a possible sibling wrong." — from 20261227-aws-normalizers, 2026-12-28
- The manual said that only AWS logs work, after a second source had been added. A later item noticed it, left it as out of scope, and named it only in its own records, where no later item would look. Searching the open items for the file showed that nobody had taken it over. Correcting it is queued as `20270101-okta-in-the-manual`. [test: tools/src/__tests__/guides.test.ts] — from 20261227-non-aws-incident, 2027-01-01
  repeats: "One item left a check to another item that was being built at the same time, and noted it only in its own files." — from 20261227-aws-normalizers, 2026-12-28

## 20261227-add-a-source-guide — 2027-01-01

Drafted by the agent from the record; not reviewed by a person.

- Two tests expected one exact answer from a lookup that every source adds to. One came with a merge of `main`, and failed for everyone who followed the new guide. The other was written for the guide's own example, and would have failed for a later source with an event of the same name. Following the guide in a clone found the first, and the review found the second. Both now allow entries of other sources, and a test adds such entries in a copy. [test: tools/src/__tests__/adding-a-source-example.test.ts] — from 20261227-add-a-source-guide, 2027-01-01
  repeats: "A guide told users how to add a second data file, and four tests failed for whoever did so correctly." — from 20261227-sigma-import, 2027-01-01
- A test looked for a line in the output of another test run. It passed in every agent session, where Vitest prints no colors, and failed in a Linux container, where color codes split that line. Running the tests outside the agent session showed it. The codes are now removed before the line is looked for. [test: tools/src/__tests__/adding-a-source-example.test.ts] — from 20261227-add-a-source-guide, 2027-01-01
- A guide was tried by agents that had only the guide and a description of a product. The first reported ten gaps, the second five more and the third two, although each of them reached the end with all tests passing. Asking for every guess, and not only for failures, showed most of them. Tests now follow the code of the guide, but not its text. [observation] — from 20261227-add-a-source-guide, 2027-01-01

## 20261229-network-block-for-checks — 2027-01-02

Drafted by the agent from the record; not reviewed by a person.

- Rules that block the network were written down as working, because connections to other computers were refused. Names could still be looked up: macOS does this in another program, through a local socket that one rule allowed. A local proxy could also still pass traffic on. Trying each way out separately, a name and a local forwarder included, showed both. The guide now has stricter rules for names and states the limit for proxies. [guidance: AGENTS.md] — from 20261229-network-block-for-checks, 2027-01-02
  repeats: "`curl` to a name can still fail there, because only the name lookup is blocked, so that check does not reveal it." — from 20261227-current-tactics, 2026-12-29
- A code block for people to copy had a comment line. Pasted into an interactive `zsh`, which does not accept comments by default, it printed `command not found: #` before the result that the guide describes. In a script file the same line is harmless, so a run from a file does not show it. Pasting the block did. [observation] — from 20261229-network-block-for-checks, 2027-01-02

## 20261227-cross-source-incident — 2027-01-02

Drafted by the agent from the record; not reviewed by a person.

- A scorer decides by words whether a report says that two names are one person. Testing and three review passes each found wordings of denial or doubt that still passed, and each correction covered mainly the forms just found. Nearly all of this was about reports that pass wrongly. Trying twelve fair sentences after the merge showed the other side: nine of them fail. Accepting them is queued as `20270102-more-ways-to-state-a-link`. [test: evaluation/__tests__/links.test.ts] — from 20261227-cross-source-incident, 2027-01-02
  repeats: "Testing had just corrected two other forms, and only those." — from 20261227-read-only-and-injection-tests, 2026-12-29
- A new incident made the claim "one search by actor shows what a person did" untrue. The requirements found it in the agent's prompt, left the prompt out of scope, and had the gap recorded. The review then found two more copies in documents, one of them in other words. The documents were corrected, and the prompt still makes the claim. Correcting it is queued as `20270102-two-names-in-the-prompt`. [test: tools/src/__tests__/neutral-prompts.test.ts] — from 20261227-cross-source-incident, 2027-01-02
  repeats: "After it was corrected there, a document and the spec still made the same claim, one of them in other words, so a search for the sentence did not find it." — from 20261227-neutral-tools, 2026-12-29
- A script that makes practice logs numbered the access keys in the order in which it created the sessions. The attack and the innocent look-alike were created last, so they had the two highest numbers, side by side, in a log sorted by time. The tests looked for words that give the answer away, and not for such a pattern. Reading the IDs in the order of time showed it. A test now covers it for this incident only. [test: evaluation/__tests__/wexcombe-incident.test.ts] — from 20261227-cross-source-incident, 2027-01-02

## 20270101-okta-in-the-manual — 2027-01-02

Drafted by the agent from the record; not reviewed by a person.

- The requirements called a conflict in a document unlikely, because no open item named it. A pull request that had been open for hours already changed the same line. It also publishes the results that the new text calls "not published yet", and its tests do not look for that sentence. Comparing the files of each open branch with `main` showed both, but only after the merge. Correcting the text and testing it is queued as `20270102-manual-and-published-runs`. [test: evaluation/__tests__/published-runs-docs.test.ts] — from 20270101-okta-in-the-manual, 2027-01-02
  repeats: "A check on the branch alone cannot show what another item has added." — from 20261229-spec-text-for-list-sources, 2026-12-29
- A test was written to read one table cell, because other parts of the page name the same words. The cell itself had one of the words twice, so the test passed when the statement was gone and only an explanation was left. Its failing cases removed both places at once and did not show it. The review did. The test now reads only the names marked as working today, and one case removes only that mark. [test: tools/src/__tests__/manual-docs.test.ts] — from 20270101-okta-in-the-manual, 2027-01-02
  repeats: "A test that the manual lists a new tool looked only for the tool's name." — from 20261227-list-sources, 2026-12-29
- An item corrected an untrue statement in one document and left the same statement in the other pages out of scope. Two of them are linked from the corrected document. The requirements listed most of these pages, and the review found more, but no item existed for them until the retrospective. Correcting them is queued as `20270102-okta-in-the-other-pages`. [test: tools/src/__tests__/guides.test.ts] — from 20270101-okta-in-the-manual, 2027-01-02
  repeats: "A later item noticed it, left it as out of scope, and named it only in its own records, where no later item would look." — from 20261227-non-aws-incident, 2027-01-01

## 20270101-gap-words-in-older-keys — 2027-01-02

Drafted by the agent from the record; not reviewed by a person.

- A scorer's lists of phrases were made stricter and measured with whole made-up reports, and no careless one passed. The review then wrote single sentences against single phrases, and advice and claims that all is well passed. Each correction covered mainly the phrases just listed, so four passes in a row found more of the same kind. A test that applies a rule to every phrase, here how it may end, found some that nobody had listed. Each round also made fair reports fail. [test: evaluation/__tests__/gap-words.test.ts] — from 20270101-gap-words-in-older-keys, 2027-01-02
  repeats: "Testing and three review passes each found wordings of denial or doubt that still passed, and each correction covered mainly the forms just found." — from 20261227-cross-source-incident, 2027-01-02
- A test called its list "the AWS keys" but built it as all keys except one. During the review, another item added a fifth key to `main`, and the test would have failed for it after the merge. The review found it by comparing the branch with the newest `main`, and the earlier trial merge was older than the key. The test now names its keys. [test: evaluation/__tests__/gap-words.test.ts] — from 20270101-gap-words-in-older-keys, 2027-01-02
  repeats: "A check on the branch alone cannot show what another item has added." — from 20261229-spec-text-for-list-sources, 2026-12-29
- One answer key was left out of a correction. It had its own test against points earned by chance, and that test tries three phrases only. Scoring a short text that claims everything is known showed that it still passes with this key. The next real runs use the key. Correcting it is queued as `20270102-gap-words-in-the-okta-key`. [test: evaluation/__tests__/gap-words.test.ts] — from 20270101-gap-words-in-older-keys, 2027-01-02
  repeats: "The review found that a few common phrases were enough to pass one score." — from 20261227-non-aws-incident, 2027-01-01

## 20261227-published-evaluation-runs — 2027-01-02

Drafted by the agent from the record; not reviewed by a person.

- Before a paid test of an agent, a check showed that its session held no answers. The check left out the agent's own prompt, and the page about the runs did not say so. The examples in that prompt came from one of the practice incidents, with its accounts, addresses and a critical gap. The review found it after the runs, by comparing the prompt with the answer keys. A test now compares the published list with the prompt. [test: evaluation/__tests__/published-runs-docs.test.ts] — from 20261227-published-evaluation-runs, 2027-01-02
- A scorer looks for blame of an innocent user near the first place with the login. Real reports wrote the name without the login, so the check found nothing and gave the points. Adding blame by full name to a good report showed it: 100 of 100. Blame with the login in a later place passes too. The run records had named the first fault, and no item existed for it. Correcting both is queued as `20270102-blamed-innocent-users`. [test: evaluation/__tests__/innocent-users.test.ts] — from 20261227-published-evaluation-runs, 2027-01-02
  repeats: "A scorer that fails a report for a wrong conclusion missed it when the label had one more word" — from 20261227-read-only-and-injection-tests, 2026-12-29
- A check for personal data let every value through that is in the evidence, because the evidence was taken to be made up. Its README says that all addresses are placeholders. The review found one that looks like a home connection, and counting all public addresses outside the reserved ranges found 302. The check relied on a statement that nobody had tested. Deciding about them is queued as `20270102-real-addresses-in-evidence`. [test: evaluation/__tests__/evidence-addresses.test.ts] — from 20261227-published-evaluation-runs, 2027-01-02
  repeats: "Everything in a made-up incident had to be fictional, and the tests checked addresses, domains and IDs. Two invented names of applications belonged to real products." — from 20261227-non-aws-incident, 2027-01-01

## 20270102-more-ways-to-state-a-link — 2027-01-02

Drafted by the agent from the record; not reviewed by a person.

- A list of accepted phrases was doubled, and the sentences that it was written for were also its tests. All of them passed. Of 18 other fair sentences, tried after the merge, 3 passed, and the same 3 passed with the old list. One of the new phrases also lets a report pass that only compares two addresses. Only sentences that were not used to choose the phrases showed the first. Asking for the statement in a fixed place of the report is queued as `20270102-link-in-a-fixed-place`. [test: evaluation/__tests__/links.test.ts] — from 20270102-more-ways-to-state-a-link, 2027-01-02
  repeats: "Testing and three review passes each found wordings of denial or doubt that still passed, and each correction covered mainly the forms just found." — from 20261227-cross-source-incident, 2027-01-02
- A test on `main` held a checksum of an answer key, and a branch that had started earlier added words to that key. The branch passed every check, and CI failed on the pull request, because it tests the branch merged with `main`. The release plan asked for a merge of `main` and a test run first, and the branch had no such merge until after the failure. The checksum now leaves out every kind of word list, so new words do not break it. [test: evaluation/__tests__/answer-keys.test.ts] — from 20270102-more-ways-to-state-a-link, 2027-01-02
  repeats: "A check on the branch alone cannot show what another item has added." — from 20261229-spec-text-for-list-sources, 2026-12-29

## 20270101-very-long-values — 2027-01-02

Drafted by the agent from the record; not reviewed by a person.

- Five tools got a limit for the length of one value, and nearly every trial used a single record with values of 200,000 characters. A tool that counts events by user was left out of scope, with a note about one long name. Trying 1,000 users with short names after the merge showed that its answer is too long without any long value, and that `limit` has no effect there. Limiting it is queued as `20270102-long-group-and-inventory-answers`. [test: tools/src/__tests__/answer-size.test.ts] — from 20270101-very-long-values, 2027-01-02
  repeats: "A limit on the length of one value from a log did not limit the list that holds it: 20 values just under the limit could still make every answer too long to read. The test had planted a single very long value." — from 20261227-typed-scopes, 2026-12-28
- A length below which a text needs no check was worked out from how much escaping can add. Hiding secrets happens later and adds more: a secret of one character becomes a marker of 28. So a text of 169 characters could take more than the limit of 1,024. The trial had put every example of a secret around the cut of a long text, and none in a short one. The review found it by asking what else makes a text longer. The length now follows from the longest marker. [test: tools/src/__tests__/shorten.test.ts] — from 20270101-very-long-values, 2027-01-02
