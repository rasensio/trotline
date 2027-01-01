---
artifact: code-review.md
reviewer: aidlc-reviewer
---

# Code review: 20270101-new-source-fails-tests

First pass over `git diff main...HEAD` at a23cb66 (tests, documents and instance records included), read against `requirements.md`, `design.md`, `tasks.md`, the always-read guidance layers, the decision register and the style guide; the reviewer's session reports the model id `claude-fable-5-2`.

Re-review over the whole of `git diff main...HEAD` at 00fefe2, with the fixes read as `git diff a23cb66 e63d90b` and the records read against the code; the reviewer's session reports the model id `claude-fable-5-2`. F1 to F7 are confirmed as fixed in e63d90b and keep their status; F9 to F15 are new.

## F1: The copies take every file of the working folder but a short list, also untracked evidence [minor] [resolved]
- **Lens:** security
- **Severity:** minor
- **Section:** tools/src/__tests__/new-source.test.ts:47-57
- **Issue:** `copyRepository` copies every top-level entry except `.git`, `.claude`, `node_modules`, `dist` and `coverage`, and filters only `.env` files. So each `npm test` puts two copies of everything else in the folder into the system's temporary folder: ignored files such as `*.log`, `.idea/`, `enterprise-attack*.json` and `catalog/*.tmp`, and any untracked bundle of real case data a developer keeps there. A run that is stopped leaves the copies behind, and `test-results.md` and `deployment-record.md` say only that they hold no `.env` file. The folder comes from `mkdtempSync`, so only the same user can read it; that is why this is not higher. The existing `compileCopy` in `tools/src/__tests__/compiled-server.ts:11-21` copies a named list instead. The other trust boundaries in the diff were checked and gave no finding: programs are started with an argument list and no shell, the made-up name is eight hexadecimal characters of a UUID, the diff holds no secret, and no product code, sign-in or dependency changes.
- **Suggestion:** Copy a named list of the folders and files the chosen tests need, as `compileCopy` does, or only the files git tracks. Then correct the sentence about leftover copies in `test-results.md` and `deployment-record.md` to say what they can hold.
- **Status:** resolved (e63d90b). The copies hold what git has and new files that it does not ignore; under `evidence/` only what git has. Shown by hand, because a test would have to put such files into the repository: a planted `debug.log` and `evidence/private-case/` were not copied, and a new file in `tools/src/` was. Both records are corrected.

## F2: The Docker image no longer builds: the new test imports `vitest.config.ts`, which the image does not have [major] [resolved]
- **Lens:** adversarial
- **Severity:** major
- **Section:** tools/src/__tests__/new-source.test.ts:18
- **Issue:** Unconfirmed: no check result covers the image; `docker build --target build .` from the repository root settles it. The file has `import config from "../../../vitest.config.js";`. `tsconfig.json` compiles `tools/src/**/*`, tests included. The `Dockerfile` (lines 8-13) copies only `package.json`, `package-lock.json`, `tsconfig.json`, `tools`, `catalog` and `evaluation` before `npm run build`, and `.dockerignore` keeps `vitest.config.ts` out of the build context. So `tsc` cannot resolve the import there and the build stage fails, which breaks `docker compose run --rm --build tour` and `investigate` from `demo/README.md`. The repository already knows this trap: `tools/src/__tests__/time-limits.test.ts:22-23` loads the configuration by path with the comment "the Docker build compiles this file without the Vitest configuration". No other source file imports it statically. `npm run build` passed on a23cb66 (exit 0) only because the file is there locally, and "Build and test" in `.github/workflows/ci.yml` does not build the image, so the release plan's checks would not notice.
- **Suggestion:** Load the configuration at run time as `time-limits.test.ts` does (`await import(pathToFileURL(join(ROOT, "vitest.config.ts")).href)`), and take the files from the existing `testFiles` in `tools/src/__tests__/time-limits.ts:18`. Add a test that fails on the old code, for example that no file under the `include` of `tsconfig.json` imports a file outside what the `Dockerfile` copies. Build the image once and record the result.
- **Status:** resolved (e63d90b). Confirmed: `docker build --target build .` failed with TS2307 on a23cb66 and passes on e63d90b. `docker-build.test.ts` fails on the code before the fix and names the import.

## F3: One list serves as "the sources of AWS" and "the sources of that time", and the document does not say that its AWS step makes a test fail [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/guidance-for-sources.test.ts:29, 49, 192-194; docs/adding-a-source.md:23-25
- **Issue:** `AWS_SOURCES` is compared with `GUIDES` (line 49) and also chooses the entries whose digest "is the same as before" (lines 192-194). Decision 5 of `design.md` keeps these two reasons apart: "A later change to one must not change the other." Somebody who follows the note in `docs/adding-a-source.md` and adds an AWS source to `GUIDES` fails the test on line 49. Adding the name to `AWS_SOURCES` to correct that then changes the old digest for both bundles. The document says "No test asks for this" and, above, "No test file has to change", and does not name this test.
- **Suggestion:** Give the digest test its own list of the six sources of that time. In the document's note, say that `guidance-for-sources.test.ts` then fails until its list of AWS sources has the name.
- **Status:** resolved (e63d90b). The sources that the bundles hold have their own list, used for the digest and for the whole answer. The document names the test. Shown by hand with a made-up source of AWS: only the test of `GUIDES` fails, then only the one that wants a row in `aws.md`, and never the digest. No test in the repository shows it: it would have to add a source to `GUIDES`, which is the product's own list.

## F4: The check of the list does not run four test files that read the registry of sources [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/new-source.test.ts:38-40
- **Issue:** The files are chosen by the words `SCOPED_SOURCES`, `list_sources` or `reference-results`. That gives the 40 files of the design, which I counted again. `block-loading.test.ts`, `coverage.test.ts`, `filter-values.test.ts` and `missing-fields.test.ts` import `SOURCES` from `backends/sources.js`, the second place where a source is registered, and are not among them. They pass with a made-up source today (T5 ran all 120 files once by hand), but a later change in one of them that depends on the registry is not noticed by `npm test`. `code-complete.md` says without this limit that the new test "keeps that list correct".
- **Suggestion:** Add `backends/sources\.js` to the pattern, or say in `code-complete.md` and the document that the check covers only the files that name the list.
- **Status:** resolved (e63d90b). The pattern has `backends/sources.js`, which gives 44 files. `code-complete.md` and the document say what the check covers. No test shows it: the pattern is the choice itself, and a test could only repeat it.

## F5: A program that hangs in the second step is not stopped before the setup's limit, so its output is not shown [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/new-source.test.ts:25-26, 108, 147-153
- **Issue:** The comment says that `PROGRAM_LIMIT_MS` (four minutes) is shorter than the setup's five, "so that a program that hangs is stopped and its output is shown". The setup runs two groups of programs one after the other, each with its own four minutes. When the type check and the steps take more than one minute, a test run that hangs reaches the setup's limit first: the four tests fail with a timeout and no output, and the programs keep running while `afterAll` removes their folder. The `timeout` of `spawn` also signals only `npm`, not the `tsc` and `node` that `npm run reference:update` starts. `tools/run-tests.mjs` stops what is left only at the end of the whole run.
- **Suggestion:** Give the programs one common deadline inside the setup's limit, or stop them from the setup when it ends, and correct the comment.
- **Status:** resolved (e63d90b). All programs share one limit of four minutes, and a stopped one fails the setup with its output. Shown by hand with a step that hangs and a limit of eight seconds: the setup ended after nine seconds and showed the output. No test in the repository shows it: the function is inside the test file, and a test would need a program that hangs in a further copy. To repeat the check, set `PROGRAMS_LIMIT_MS` to 8,000 and `reference:update` in `package.json` to a command that waits 90 seconds, in a copy.

## F6: The type of the requirements table is narrowed, which no task or criterion asks for [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/list-sources.test.ts, hunk `@@ -75,7 +75,9 @@` (`TABLE`)
- **Issue:** The design and AC-5 ask for the six sources as the type of the table of calls (`asked`, line 135). The same hunk also changes the type of `TABLE` from `ScopedSource` to `Held`. `TABLE` compiled with a new source before, so nothing needs this. It changes no test result. Every other hunk traces: T1 for `before-bundle-manifest.test.ts` and the second hunk of `evaluation/README.md`; T2 for the five changed tests; T3 for the document, its links and the comment in `sources.ts`; T4 and T5 for `new-source.test.ts`; and the first hunk of `evaluation/README.md` is the review-phase docs update that `deployment-record.md` describes.
- **Suggestion:** Keep it and say so in `code-complete.md` under "Differences from the design", or put `ScopedSource` back for `TABLE`.
- **Status:** resolved (e63d90b). `TABLE` has `ScopedSource` again. No test can show it: only a type changed.

## F7: Two texts still say that two minutes is the one limit for a test and its setup [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** tools/src/__tests__/new-source.test.ts:24, 153; AGENTS.md:22; vitest.config.ts:8
- **Issue:** The setup of the new test has a limit of five minutes. `AGENTS.md` still says "A test may take 2 minutes (`vitest.config.ts`)", and the comment in `vitest.config.ts` calls its value "The one limit for tests and their setup". `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1, asks to check shared text that "may no longer be true for all of them" when a statement about a feature changes. The longer limit itself breaks no rule: `AGENTS.md` forbids only a shorter one, and `time-limits.test.ts` passes (`npm test` on a23cb66, exit 0). The rest of this lens gave no finding: two-space indentation and camelCase names, tests that cite their criteria, no new dependency or service (ADR-0001 is not touched), the document is text and a table with headings, and the API conventions do not apply.
- **Suggestion:** Say in both texts that a test may set a longer limit of its own, and name the new test as the one that does. Because this is a docs-only change, say so on the status line in place of a test.
- **Status:** resolved (e63d90b). `AGENTS.md` and the comment in `vitest.config.ts` say that a longer limit is allowed and name the test. No test can show it: only text changed.

## F8: No findings — compliance [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** The brief reports that `aidlc compliance list` shows no pack installed. No compliance check was run, no control applies, and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open

## F9: No findings — security, re-review [info] [open]
- **Lens:** security
- **Severity:** info
- **Section:** whole change; tools/src/__tests__/new-source.test.ts:49-65, 110-127; tools/src/__tests__/docker-build.test.ts
- **Issue:** The trust boundaries of the whole diff were named again, with the fixes. Subprocess: `git ls-files` is started with `execFileSync` and a fixed argument list, and `tsc`, `npm` and Vitest with `spawn` and an argument list; none goes through a shell, and no argument comes from outside the repository except the made-up name, which is eight hexadecimal characters. File paths: the copied paths come from git's own list, are joined under a folder from `mkdtempSync`, and cannot leave it. `docker-build.test.ts` only reads `Dockerfile`, `tsconfig.json` and source text. The diff holds no secret, and no product code, sign-in, connection or dependency changes (`npm audit` on e63d90b: 0 vulnerabilities). F1 is confirmed in e63d90b: ignored files and new files under `evidence/` no longer reach the copies. What is left is stated in the records and is not a finding: a new file outside `evidence/` that git does not ignore is still copied, whatever it holds, into a folder that only the same user can read.
- **Suggestion:** None.
- **Status:** open

## F10: Since the fix for F1, a new file under `evidence/` that is not yet in git is missing from the copies, and the document does not say so [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/new-source.test.ts:50-58; docs/adding-a-source.md:18-22
- **Issue:** `filesToCopy` takes new files with `git ls-files --others --exclude-standard -- . :!evidence`, so under `evidence/` only files in git's index are copied. Before e63d90b the whole folder was copied. Somebody who adds a source with a sample bundle under `evidence/` and a test that reads it now gets a different result from `npm test` before and after `git add`. Before it, the test passes in the repository and fails in both copies, if it names `list_sources` or the list of sources and so is among the chosen files. `new-source.test.ts` then reports a failing file that is not in the table. The document gives only two causes for that, "a fault in the source, or it depends on the list of sources", and neither is true here. The same holds for a copy made by hand with a new `git init` and nothing added: it has no evidence at all in its inner copies. The comment in the test explains the choice; the document and `test-results.md` ("A copy needs a git repository") do not.
- **Suggestion:** Add one sentence to `docs/adding-a-source.md`: new files under `evidence/` have to be added to git before `npm test`, because the check copies only those. Or name that cause in the message of the failing comparison.
- **Status:** resolved (b484f2e). `docs/adding-a-source.md` says that new files under `evidence/` have to be added with `git add` first, and why. `test-results.md` says it for copies. No test can show it: only text changed.

## F11: The one failing Linux run is not shown to be independent of the new test, and the release plan answers it with a second try [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20270101-new-source-fails-tests/test-results.md:63-75; deployment-record.md:31; tools/src/__tests__/search-growth.ts:22-25
- **Issue:** `npm test` in Docker `node:22-bookworm` at b79ec69 (the code of e63d90b), 12 processors, as root: exit 1. `hide-json.test.ts` failed with "expected 409.895 to be less than or equal to 320" after 0.551 ms for the shorter text. The shorter time was below `LEAST_MS`, so the allowed value was the fixed 64 × 5 ms: in that case the test compares a processor time with a fixed number. The three later full runs passed (exit 0 each), but with 4 processors and not as root. No run without `new-source.test.ts` was made under the conditions of the failing one. So the records cannot say whether the extra work of the new test (two inner runs with two workers each, a type check and a build, beside the outer run) had a part in it. `test-results.md` says honestly that the cause is not proven. `.aidlc/specs/continuous-checks.md`, "Fail for the code, not for the load", asks that `npm test` gives the same result on a busy computer, and the design names this risk ("The extra work disturbs tests that measure time on a busy machine"). The release plan's answer is "run it again once". The branch does not change `hide-json.test.ts` or `search-growth.ts`.
- **Suggestion:** Run `npm test` several times under the conditions of the failing run, with and without `new-source.test.ts`, and record both. If it fails only with the new test, give the inner runs one worker each. If it also fails without it, mark this accepted-risk and name the fixed floor in `search-growth.ts` as the cause, which is outside this change.
- **Status:** resolved (b484f2e). Measured as suggested: with the new test two of five runs failed, without it none of four. So the inner runs now have one worker each and all programs a low priority; eight of eight runs pass under the same conditions, and three of three with four processors. `test-results.md` has the runs, and the plan no longer answers a failure with a second try. No test can show it: the fault appears only in some full runs.

## F12: Three sentences in the records no longer match the code after the fixes [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** .aidlc/state/20270101-new-source-fails-tests/code-complete.md:95; deployment-record.md:37; unattended-stops.md:52
- **Issue:** The three sentences are:
  - **`code-complete.md:95`** still says, under "Differences from the design", "A program in the new test may take four minutes." Since the fix for F5, all programs together have four minutes, as line 105 of the same file says.
  - **`deployment-record.md:37`** ("Rollback") says to "delete `new-source.test.ts` and the sentence about it in `docs/adding-a-source.md`; the other changes work without it".
  - **`unattended-stops.md:52`** (entry 6) says "To switch, delete `new-source.test.ts`".

  Since the fix for F7, `AGENTS.md:25` and the comment in `vitest.config.ts:8-9` also name that test, so the last two sentences would leave two texts that point to a file that is gone. Step 4 of the review skill asks a fix that corrects a claim to correct every copy in the instance's records in the same commit. The other claims of the records were checked against the code and the check results and hold: 44 chosen files (counted again), 121 files and 4,652 tests on e63d90b, the Linux numbers, what the copies hold, and the image result. Every hunk of e63d90b traces to one of F1 to F7, and the hunks before it trace as F6 says.
- **Suggestion:** Correct line 95 of `code-complete.md`. In the rollback and in entry 6, add that the sentence in `AGENTS.md` and the comment in `vitest.config.ts` go back too. This is a change of text only, so say so on the status line in place of a test.
- **Status:** resolved (b484f2e). The three sentences are corrected, and both ways back name every text about the test. No test can show it: only text changed.

## F13: Two knowledge entries still say that the two-minute limit is the only one [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** .aidlc/knowledge/modules/test-run-limits.yaml:6; .aidlc/knowledge/decisions/whole-run-test-limit.yaml:6
- **Issue:** The fix for F7 corrected `AGENTS.md` and the comment in `vitest.config.ts`. `test-run-limits.yaml` still says "One test or setup may take 2 minutes, set only in vitest.config.ts", and `whole-run-test-limit.yaml` says "One test may take 2 minutes, set in vitest.config.ts". The setup of `new-source.test.ts` sets five minutes of its own. `.aidlc/guidance/changing-or-removing-a-feature.md`, section 1, lists "the knowledge entries in `.aidlc/knowledge/`" among the files to check, and says: "When a statement about a feature is corrected, also after a review finding, look for every other file that repeats it." A search of the repository outside the instance records found no third copy. `.aidlc/specs/continuous-checks.md` speaks only of a shorter limit and stays true. The rest of this lens gave no finding on the whole change: two-space indentation and camelCase names in the new and changed files, `docker-build.test.ts` cites its finding, no new dependency (it uses `typescript`, as `time-limits.ts` does; ADR-0001 is not touched), the document is text and a table, and the API conventions do not apply.
- **Suggestion:** Say in `test-run-limits.yaml` that a test may set a longer limit of its own and that `new-source.test.ts` does. `whole-run-test-limit.yaml` records an older decision; correct it in the same way, or leave it and say why on the status line. Only text changes, so no test can show it.
- **Status:** resolved (b484f2e). Both entries allow a longer limit, and the first names the test. No test can show it: only text changed.

## F14: Three resolved minor findings have neither a test that cites them nor a line that says why none can show the fix [minor] [resolved]
- **Lens:** project rules
- **Severity:** minor
- **Section:** this file, status lines of F3, F4 and F5; tools/src/__tests__/new-source.test.ts:110-127
- **Issue:** Step 4 of `.aidlc/skills/aidlc-code-review.md` asks that a fix adds a test citing the finding, or says in one line on its status why no test can show it. F1, F6 and F7 give that line, and F2 has its test. F3 and F5 say only "Shown by hand", and F4 gives neither. I read each fix in e63d90b and it is there: `HELD_SOURCES` for F3, the pattern with 44 files for F4, and the common `stopAt` with the rejected promise for F5. So the three keep their status, and the phase gate asks for the test only for critical and major findings. But the hand check of F5 cannot be repeated from the records, and it is the only one of the three that changes how the test behaves: a program stopped at the limit now fails the setup.
- **Suggestion:** Add to each of the three status lines why no test shows it. For F5, either add a small test of `run` with a program that never ends and a short `stopAt`, or say what such a test would cost.
- **Status:** resolved (bfa155a). The status lines of F3, F4 and F5 say why no test shows the fix. This file is the only one that changed for it.

## F15: No findings — compliance, re-review [info] [open]
- **Lens:** compliance
- **Severity:** info
- **Section:** whole change
- **Issue:** The brief for this pass reports again that `aidlc compliance list` shows no pack installed. No compliance check was run, no control applies, and no `code-review.md.compliance.md` is needed.
- **Suggestion:** None.
- **Status:** open
