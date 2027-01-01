---
artifact: code-review.md
reviewer: aidlc-reviewer
---

# Code review: 20270101-new-source-fails-tests

First pass over `git diff main...HEAD` at a23cb66 (tests, documents and instance records included), read against `requirements.md`, `design.md`, `tasks.md`, the always-read guidance layers, the decision register and the style guide; the reviewer's session reports the model id `claude-fable-5-2`.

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
- **Status:** resolved (e63d90b). The sources that the bundles hold have their own list, used for the digest and for the whole answer. The document names the test. Shown by hand with a made-up source of AWS: only the test of `GUIDES` fails, then only the one that wants a row in `aws.md`, and never the digest.

## F4: The check of the list does not run four test files that read the registry of sources [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/new-source.test.ts:38-40
- **Issue:** The files are chosen by the words `SCOPED_SOURCES`, `list_sources` or `reference-results`. That gives the 40 files of the design, which I counted again. `block-loading.test.ts`, `coverage.test.ts`, `filter-values.test.ts` and `missing-fields.test.ts` import `SOURCES` from `backends/sources.js`, the second place where a source is registered, and are not among them. They pass with a made-up source today (T5 ran all 120 files once by hand), but a later change in one of them that depends on the registry is not noticed by `npm test`. `code-complete.md` says without this limit that the new test "keeps that list correct".
- **Suggestion:** Add `backends/sources\.js` to the pattern, or say in `code-complete.md` and the document that the check covers only the files that name the list.
- **Status:** resolved (e63d90b). The pattern has `backends/sources.js`, which gives 44 files. `code-complete.md` and the document say what the check covers.

## F5: A program that hangs in the second step is not stopped before the setup's limit, so its output is not shown [minor] [resolved]
- **Lens:** adversarial
- **Severity:** minor
- **Section:** tools/src/__tests__/new-source.test.ts:25-26, 108, 147-153
- **Issue:** The comment says that `PROGRAM_LIMIT_MS` (four minutes) is shorter than the setup's five, "so that a program that hangs is stopped and its output is shown". The setup runs two groups of programs one after the other, each with its own four minutes. When the type check and the steps take more than one minute, a test run that hangs reaches the setup's limit first: the four tests fail with a timeout and no output, and the programs keep running while `afterAll` removes their folder. The `timeout` of `spawn` also signals only `npm`, not the `tsc` and `node` that `npm run reference:update` starts. `tools/run-tests.mjs` stops what is left only at the end of the whole run.
- **Suggestion:** Give the programs one common deadline inside the setup's limit, or stop them from the setup when it ends, and correct the comment.
- **Status:** resolved (e63d90b). All programs share one limit of four minutes, and a stopped one fails the setup with its output. Shown by hand with a step that hangs and a limit of eight seconds: the setup ended after nine seconds and showed the output.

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
