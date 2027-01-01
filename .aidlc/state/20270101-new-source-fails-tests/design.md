# Design: let a new source be added without failing tests about older changes

Source: `requirements.md`. Only tests, documents and one comment change.

## Overview

1. **Tests about older changes name the sources they are about.** Today they name the sources to leave out, so every later source counts as a change. (AC-1, AC-4, AC-5, AC-8)
2. **Tests about every source take the list from `SCOPED_SOURCES`** in place of a number or a copy of the list. (AC-4, AC-9)
3. **`docs/adding-a-source.md` lists the three test files that still fail,** with what to do for each. (AC-3, AC-7)
4. **A new test registers a made-up source in a temporary copy** and compares the tests that fail there with that list. It then does the steps and expects every test it runs to pass. (AC-3 to AC-6)

## Existing code this builds on

| Need | Existing code | Use |
|---|---|---|
| The list of sources | `SCOPED_SOURCES` in `tools/src/types.ts` | The tests read it. Not changed |
| The registration | `SOURCES` in `tools/src/backends/sources.ts` | Only its comment at the top gets a link to the document |
| The sources of AWS | `GUIDES` in `tools/src/guidance.ts` names six | A test compares it with a list written by hand |
| Updating the stored answers | `npm run reference:update` | As it is. It is one of the steps |
| A copy of the repository for a test | `compileCopy` in `tools/src/__tests__/compiled-server.ts` | Its pattern: a temporary folder with a link to `node_modules`. The function itself leaves out the tests, so it cannot be used |
| Reading a table of a document | `table` in `bundle-manifest-docs.test.ts` | The same few lines. It is not exported |

No code exists that checks what a new source makes fail. That test is new.

## Changed tests

"The six" are `cloudTrail`, `findings`, `dns`, `flowLogs`, `s3Access` and `accountState`, written by hand in each test that needs them.

| Test file | Change | Criteria |
|---|---|---|
| `evaluation/__tests__/before-bundle-manifest.test.ts` | `SOURCES_THEN` holds the six and replaces `NEW_SOURCES`. Only their entries are compared, in the order of the answer. So a missing, changed or doubled entry of one of them still changes the digest. The test of the README expects the six in its sentence | AC-1, AC-8 |
| `tools/src/__tests__/guidance-for-sources.test.ts` | `AWS_SOURCES` is the six. A new test expects `GUIDES[0].sources` to equal them. In place of eight entries, the names have to equal `SCOPED_SOURCES`. "Is the same as before" compares the entries of the six with the old digest, and expects every other entry to be `absent` | AC-4, AC-6, AC-9 |
| `tools/src/__tests__/list-sources.test.ts` | The table of calls has the six as its type, and every source outside it has to be `absent`. The test of a failed file compares the name and state of every entry, in order, and not only the sorted states. The sources that are asked about are `SCOPED_SOURCES` without the three that the backend does not provide | AC-4, AC-5, AC-9 |
| `tools/src/__tests__/hide-answers.test.ts` | Both lists and both counts come from `SCOPED_SOURCES`. The reason of every source is compared, and not only that of the first | AC-4, AC-9 |
| `tools/src/__tests__/manifest-loading.test.ts` | The available sources have to equal the seven whose files the test lists | AC-4, AC-9 |
| `tools/src/__tests__/filter-values.test.ts` | The type of its table names the five logs and findings of AWS | AC-5 |

**The examples of an unknown source stay (AC-2).** Three tests use `noSuchSource`. `scope-policy.test.ts` and `start-server.test.ts` also refuse `s3` and `all` as settings. These are slips for existing words, not names that a source could get.

## The document (AC-3, AC-7)

`docs/adding-a-source.md` is new and short. `20261227-add-a-source-guide` plans its guide under the same name and can write around the list. It holds:

- One sentence on where a source is registered, with a link to `sources.ts`.
- A table with the headings "Test file", "Why it fails" and "What to do":

| Test file | What to do |
|---|---|
| `evaluation/__tests__/reference-results.test.ts` | Run `npm run reference:update`. In `git diff evaluation/reference-results`, only the two files `list_sources/all.json` may differ, each by the entry of the new source. The difference has to be approved before the merge |
| `tools/src/__tests__/bundle-manifest-docs.test.ts` | Add a row for the source to the table of sources in `docs/bundle-manifest.md` |
| `tools/src/__tests__/scope-docs.test.ts` | Add the name to the list of names in the configuration in `README.md` |

- One sentence: any other test that fails has found a fault in the source, or depends on the list of sources and has to be corrected or added here.
- One note: a source of AWS also belongs in `tools/src/guidance.ts` and `workflow/guidance/aws.md`. No test asks for it (decision 2).

It is linked from `docs/ocsf-okta-mapping.md`, from the list of documents in `README.md` and from the comment in `sources.ts`.

**Text that is corrected (AC-7):**

- `docs/ocsf-okta-mapping.md`, "Design faults": the last two sentences after the table say that the tests no longer leave out sources by name, and link the new document. The table stays.
- `evaluation/README.md`, "Answers from before the bundle manifest": the test compares only the entries of the six sources of that time in `list_sources`.
- The comments beside `NEW_SOURCES` and `AWS_SOURCES`, and the one about later sources in "is the same as before".

## The check of the list (AC-3 to AC-6)

`tools/src/__tests__/new-source.test.ts` is new.

1. **Copy.** It copies the repository into two temporary folders. It takes the files that git has and new ones that it does not ignore, but under `evidence/` only those that git has. It leaves out `.claude` and every `.env` file, and links `node_modules`. (Changed in review, code-review F1.) `.github` and `.aidlc` are needed: two tests read them.
2. **Register.** It adds the made-up source to `types.ts` and `sources.ts` in both copies, with no fixed files and the format of `ocsf`. The name gets a random ending when the test runs, so it is in no file. If the place for it is not found, the test fails.
3. **Steps.** In the second copy it also adds the name to the two documents and runs `npm run reference:update`.
4. **Run.** It runs the chosen test files in both copies at the same time, each with one worker, a low priority and `--cache=false`, so that nothing is written through the link. In the first copy it also runs the type check.
5. **Compare.**

| Copy | Expected |
|---|---|
| Registered only | The files that fail are exactly those of the table in the document. The type check passes |
| Registered, and the steps done | Every chosen test passes. The steps changed only the two documents and the two stored answers |

**Which test files are chosen:** those whose text has `SCOPED_SOURCES`, `list_sources`, `reference-results` or `backends/sources.js`, without the new test itself. That was 44 of them on 2027-01-01, and 40 before code-review F4 added the last one. The test also expects each file of the table to be among them, so a wrong entry cannot be missed.

The programs are started without blocking, and their output is shown when a result is not as expected. The setup gets a limit of five minutes: a test may have a longer limit than the common two minutes, but no shorter one. Both folders are removed at the end.

## Data flow

`SCOPED_SOURCES` → the changed tests. Repository → two temporary copies → results of the inner runs as JSON → compared with the table in `docs/adding-a-source.md`. Nothing is written to the repository.

## What was tried

On 2027-01-01, in copies outside the repository, with draft versions of the changes to the tests:

| Copy | Result |
|---|---|
| Without the made-up source | All tests and the type check pass |
| With `examplelog` registered | Nine tests fail, in exactly the three files of the table. The type check passes |
| The same, with the three steps done | All tests pass. Only the two documents and the two `list_sources/all.json` changed |

Some faults were put into the code without the made-up source, and five of the changed test files were run:

| Fault | Result |
|---|---|
| The AWS guidance no longer names `dns` | 9 tests fail |
| An absent source is given as `empty` | 26 tests fail |
| The reason of `okta` is replaced | 1 test fails |
| The AWS guidance also names `okta` | **None of the five fails.** `okta-source.test.ts` does. So `guidance-for-sources.test.ts` gets the new test of `GUIDES` |

Implementation repeats these and tries the other faults of AC-8 and AC-9.

**Time.** Two inner runs of 35 files, the type check and the update took 18 seconds together and 93 seconds of processor time, on a machine with 12 cores. A whole `npm test` took 21 seconds there, and 100 seconds of processor time. So the new test about doubles the work of `npm test`, which stays far below its limit of seven minutes. Implementation measures it again with the 40 files.

## Decisions

1. **Name what a test is about, not what it leaves out.** Adding each new source to the lists is what happens today. Leaving out every source that needs a manifest would also work now, but would hide a fault in `ocsf` or `okta`.
2. **A new source of AWS is no longer brought up by a failing test.** `guidance-for-sources.test.ts` did that, by taking every unnamed source for one of AWS. It cannot be kept: a test cannot know the vendor of a new source, so it would fail for each one (AC-4). The document says it instead.
3. **The check of the list runs in `npm test`, with the files that name the list of sources.** A whole second run is ruled out by the requirements. A command that somebody has to start would not notice an outdated list. Running every test that loads `types.ts` was tried too: 60 files, with the same three failing.
4. **The document gets the name that the planned guide will have.** A section in `CONTRIBUTING.md` or in the Okta document would have to move later.
5. **Each test keeps its own list of the six.** One shared list would save a few lines. But the reasons differ: the sources of that time, and the sources of AWS. A later change to one must not change the other.

None is project-wide: no dependency or service is added, and one commit undoes them. The only entry of the decision register is about reading YAML, which this does not touch.

## Non-functional requirements

- **Security:** no product code, sign-in, credential, connection or infrastructure changes, so no security confirmation is needed. The copies leave out `.env` files. The programs are started with a list of arguments and no shell.
- **Data safety:** the source is registered only in temporary copies.
- **Compatibility:** only Node.js functions copy and edit files. The list of files comes from `git`, and the programs start through `nice`; macOS and Linux have both. So both give the same result.
- **Accessibility:** the document is text and a table with headings. Nothing depends on colour or an image.

## Risks

| Risk | What limits it |
|---|---|
| A changed test misses a fault that it found before. | Each one is tried with its fault (T5), and four compare more than before. |
| A later test depends on the list of sources without naming it, so the check does not run it. | T5 runs every test in both copies once. After that, the next author would meet it, and the document says what to do then. |
| The extra work disturbs tests that measure time on a busy machine. | One worker and a low priority for each inner run (two workers before code-review F11, which probably made such tests fail). T4 runs `npm test` three times and records the times. |
| Somebody updates the stored answers only to make the test pass. | The document says which difference is allowed, and that it has to be approved. |

## Acceptance criteria

| Criterion | Where |
|---|---|
| AC-1, AC-8 | Changed tests, `before-bundle-manifest.test.ts` |
| AC-2 | Changed tests, the last paragraph |
| AC-3 | The document; the check of the list |
| AC-4, AC-5 | Changed tests; the check of the list, first copy |
| AC-6 | The check of the list, second copy |
| AC-7 | The document, "Text that is corrected" |
| AC-9 | Changed tests; What was tried; T5 |
| AC-10 | T5 compares the files of the branch with `main` |

## Open decisions

Nothing open
