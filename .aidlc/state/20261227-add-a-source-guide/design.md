# Design: a guide for adding a log source

**Changed since:** this is the design as it was agreed. Entries 10, 12, 15 and 16 in `unattended-stops.md` say what differs now: the list of shared files, what the test of the example runs, and how `catalog_lookup` finds an event. Five documents link to the guide, and not four.

The change is one guide, one example source that is not part of the server, and two test files. No code of the server changes what it does. "The copy" below always means a temporary copy of the project that a test makes and deletes.

## What exists already

| File | What it does today | Here |
|---|---|---|
| `tools/src/types.ts`, `tools/src/backends/sources.ts`, `catalog/packs.ts` | Register a source | The guide describes them. Only a comment in `sources.ts` changes: it points to the guide |
| `tools/src/normalizer.ts` | The interface that a source implements | Unchanged, also its comments: a test checks every word in it |
| `tools/src/backends/records.ts` (`SourceFormat`), `filter-values.ts` (`CallValues`), `gaps.ts`, `event-values.ts`, `not-shown.ts` | Everything that the returned fields and filters of a source are made of | The guide shows how to use them |
| `tools/src/okta/`, `tools/src/backends/okta-shape.ts`, `docs/ocsf-okta-mapping.md` | The only real source outside AWS | The guide refers to them as the larger example |
| `tools/src/__tests__/ask.ts`, `manifest-evidence.ts`, `imports.ts`, `ocsf/validate.ts` | Ask a server in the same process, write a bundle, read a file, validate an event | The example's own test and the new tests use them |
| `tools/src/__tests__/compiled-server.ts` | Makes a compiled copy of the project, without the test folder | Not used: the example's own test needs the helpers in that folder |
| `tools/src/__tests__/read-only-code.ts` | `problemsIn` finds code that can write or use the network | The new test runs it on the example |
| `tools/src/__tests__/guides.test.ts` | Checks links and wording of the existing guides | Unchanged. No test there checks paths and scripts that a guide names |

There is no guide, and no test that registers a source in a copy. Both are new.

## Measured for this design

On 2027-01-01, in copies outside the repository at `8224060`, after `npm ci`. The source used for it was thrown away. Whoever does the trial must not see it or this file.

- **Without a change:** 4,826 tests pass.
- **With a ninth source registered, and nothing else changed:** 27 tests fail in 8 files. `npm run build` fails too, in `filter-values.test.ts` and `list-sources.test.ts`, because the build also compiles the tests. So the guide has to name these two edits at the registration, not at the end.
- **The example's files in a fixture folder:** the build and all existing tests pass once the folder is left out of `tsconfig.json` and Vitest. Without that, Vitest runs the example's test where its imports lead nowhere, and it fails.
- **A copy without the other tests:** type check and the example's own test together take about 2 seconds.

## The guide

`docs/adding-a-source.md`. Every path in it starts at the root of the repository, and every command runs there. It uses one placeholder in all names: `my-source`, `mySource`, `MY_SOURCE`. Its start says that a path with `my-source` is a file that the reader creates.

| Section | What it holds | How the reader sees that it worked | Criteria |
|---|---|---|---|
| Before you start | Git, Node.js 22, clone, `npm install`, `npm run build`, `npm test`. TypeScript and the own log format are expected. The terms source, bundle, manifest, scope, OCSF, event class, gap, ATT&CK and technique, each in one or two sentences. Where the finished example is | All tests pass | AC-2 |
| Safety rules | The five rules of AC-5 | The reader can name them before writing code | AC-5 |
| 1. Describe the log | List the event types and fields, choose an OCSF class for each type (table of the classes that `evidence_search` covers), and how to get one JSON record per line | A list with a class for each type | AC-1 |
| 2. Write test data | `events.jsonl` with each event type and with lines that cannot be used, and `bundle-manifest.json` beside it, so that the folder is a bundle | Each line except the broken one is valid JSON | AC-1 |
| 3. Write the normalizer | Skeleton of `tools/src/my-source/log.ts`. The four outcomes, `missing`, the time, and the version constant that must be imported and not written | `npm run build` passes | AC-1 |
| 4. Write the returned fields and filters | Skeleton of `tools/src/backends/my-source-shape.ts`, and what each part is for. It is for events of the kind `calls`; for the other kinds it refers to the existing formats | Checked with step 5, because the name of the source is not known before | AC-1 |
| 5. Register the source | The lines for `types.ts` and `sources.ts`, and the edits in the two tests that stop the build | `npm run build` passes, and the server starts with the bundle of step 2 and prints `ready` | AC-1, AC-4 |
| 6. Write the mapping pack | `catalog/packs/my-source.json`, the line in `packs.ts`, how to choose a technique, and that an event may have none | `npm run catalog:list -- --event <event>` names the technique | AC-1 |
| 7. Write the field-mapping document | `docs/ocsf-my-source-mapping.md`: classes, fields, gaps, secrets of other kinds, limits | Every field of the test data has a row | AC-1, AC-5 |
| 8. Write the tests | Skeleton of `tools/src/__tests__/my-source.test.ts`: events are valid, `evidence_search` returns them, `list_sources` counts the unusable lines, `catalog_lookup` gives the technique | `npm test -- tools/src/__tests__/my-source.test.ts` passes | AC-1 |
| 9. Update the shared tests and documents | The table below | `npm run build` and `npm test` pass | AC-4 |
| If something fails | The messages that the trial met, with what to do | | AC-9 |
| What you do not need | A resource snapshot, advice about one vendor, a live connector | | |

`catalog_lookup` is described as it works when the guide is written: it finds an event by its type alone.

### The shared files of step 9

This list comes from the measurement. Implementation compares it again with the example.

| File | What has to change |
|---|---|
| `tools/src/__tests__/filter-values.test.ts`, `tools/src/__tests__/list-sources.test.ts` | Leave the source out by name where `okta` is left out. The second one also has lists of sources to extend. The edits for the build are in step 5 |
| `evaluation/__tests__/before-bundle-manifest.test.ts` | Add the name to `NEW_SOURCES` |
| `tools/src/__tests__/guidance-for-sources.test.ts` | Leave the source out of those of AWS, and expect its entry |
| `tools/src/__tests__/hide-answers.test.ts` | Extend the list of sources, and raise the count for each source by one |
| `tools/src/__tests__/manifest-loading.test.ts` | Add a file of the source |
| `docs/bundle-manifest.md`, checked by `tools/src/__tests__/bundle-manifest-docs.test.ts` | Add a row to the table of sources |
| `README.md`, checked by `tools/src/__tests__/scope-docs.test.ts` | Add the name to the sources that can be accepted |
| Two stored answers of `list_sources` in `evaluation/reference-results/`, checked by `evaluation/__tests__/reference-results.test.ts` | `npm run reference:update`, then read the difference: only one new entry with the state `absent` is right. A maintainer has to approve it |
| `catalog/README.md`, `docs/ARCHITECTURE.md`, `evaluation/README.md` | No test fails. They name each source or pack, so add the new one |

## The example source

**Product.** AcmeDocs is an invented service for sharing documents. Its audit log has one JSON object per line. The source is named `acmeDocs`. The guide does not use this name outside its pointer to the example, so the trial cannot copy from it. It is no door lock either, which is what the person's trial suggests.

What the agent in the trial gets, as `product-description.md` in the instance:

| Field | What it holds |
|---|---|
| `event` | `user.login` or `share_link.create` |
| `at` | Time in UTC, such as `2026-01-15T10:00:00Z` |
| `id` | The ID of the record |
| `user` | The email address of the user who acts |
| `ip`, `agent` | Where the request came from, and the browser |
| `outcome` | `ok` or `denied`, with `why` when it is `denied` |
| `document` | Only for `share_link.create`: the name of the document |

The description also says that a record does not name its workspace, and that a record can lack any field but `event`. It names no OCSF class and no technique: how to choose them is for the guide to explain.

**Place.** `tools/src/__tests__/fixtures/acme-docs/` holds the files under the paths that they have in a real source:

```text
tools/src/__tests__/fixtures/acme-docs/
  README.md                                   what this is, and that the server does not know it
  tools/src/acme-docs/log.ts                  normalizer
  tools/src/backends/acme-docs-shape.ts       returned fields and filters
  tools/src/__tests__/acme-docs.test.ts       its own test
  tools/src/__tests__/fixtures/acme-docs/     events.jsonl and bundle-manifest.json
  catalog/packs/acme-docs.json                mapping pack
  docs/ocsf-acme-docs-mapping.md              field mapping
```

`tsconfig.json` gets `tools/src/__tests__/fixtures` in `exclude`, and `vitest.config.ts` the same folder in `exclude`, beside Vitest's own defaults. No other fixture is code, so nothing that is checked today is left out. The example is checked in the copy instead.

## The tests

### `tools/src/__tests__/adding-a-source-guide.test.ts`

Reads only files.

- **Paths (AC-6).** Takes every inline code, link and command of the guide. A text that ends like a file name, or that starts with a top-level folder, is a path. It must exist from the root, unless it has `my-source` in it. A bare file name fails, so that every path can be checked. The only one allowed is `bundle-manifest.json`, which is a fixed name.
- **Scripts (AC-6).** Each `npm run <name>` must be in `package.json`, and so must `start` and `test` for `npm start` and `npm test`.
- **The check finds faults (AC-6).** The same functions get a text with a missing file, a missing folder and a missing script, and name each one.
- **Content.** The sections are in the order above (AC-1), headings skip no level, each safety rule is there (AC-5), and `CONTRIBUTING.md`, `README.md`, `catalog/README.md` and `docs/ARCHITECTURE.md` link to the guide (AC-7).

### `tools/src/__tests__/adding-a-source-example.test.ts`

Makes one copy in `beforeAll` and deletes it afterwards:

1. Copy `tools/src` without `*.test.ts` and without fixtures, `catalog`, `third_party`, the two scripts that run tests, and the settings of npm, TypeScript and Vitest. Link `node_modules`.
2. Put the example's files over it.
3. Write the three skeletons of the guide to the paths in their first lines.
4. Register both. The lines come from the guide: once as they are for `mySource`, and once with the names of the example in place of the placeholder. So a wrong line in the guide fails the test.
5. Run `tsc --noEmit` and the tests in the copy at the same time. Both have a time limit.

Then it checks:

- **The type check passes**, for the example and for the guide's skeletons (AC-8, AC-10).
- **The example's own test passes** in the copy (AC-10, AC-11).
- **A second check, which the trial did not write, passes** in the copy. It is `tools/src/__tests__/registered-example.ts`, and gets the ending `.test.ts` only in the copy. It loads the example's bundle and asks through an MCP client: `evidence_search` returns each usable record, the counts in `list_sources` are those of a list written by hand, `catalog_lookup` gives each technique of the pack, and every event passes `validateEvent` (AC-10, AC-11).
- **The example is complete and harmless:** each file above exists, there are two event types and one link, addresses and domains are reserved ones, and `problemsIn` finds nothing in its code (AC-5, AC-8).
- **The real server does not know it:** neither name is in `SCOPED_SOURCES`, `SOURCES` or `PACKS`, and its manifest is refused with the message about the source (AC-13).

## The trial

1. The guide is written first, without an example of its own. The person or session that writes it does not write the example.
2. A new agent gets a copy of the project outside the repository, with the packages installed and without `.aidlc/` and `.git/`. Its instructions: follow `docs/adding-a-source.md` for the product in `product-description.md`, open another file only when the guide sends you there, and report every place where you were stuck, guessed or looked elsewhere, and every file that you opened. The copy of the guide leaves out the pointer to the finished example, which does not exist yet.
3. Each report goes into `trial-record.md` in the instance, and each gap is fixed in the guide.
4. Another new agent repeats it with the corrected guide and a fresh copy. This ends when a round reports no gap, after three rounds at most. After the third, each remaining gap is fixed, and a new agent does only the steps concerned.
5. The files of the last complete round become the example. An edit by hand afterwards is listed in `trial-record.md` with its reason.
6. The same copy shows the list of step 9: with the source registered and nothing else done, the failing files must be those of the table. With all edits, `npm run build` and `npm test` pass in it (AC-4).

The edits of step 9 stay in the copy. Nothing under `evaluation/` changes in the repository.

## How data moves

Nothing new runs in the server. In the copy, a record of the example takes the way of every source: a line of `events.jsonl`, `normalizeRecord`, `acme-docs-shape.ts`, the answer of a tool. So no diagram is drawn.

## Decisions

1. **The example keeps the paths of a real source below one fixture folder.**
   *Why:* its files are exactly what a reader writes, with the same imports, and can be compared one to one.
   *Not chosen:* files with changed imports that compile in place, because then the example differs from what the guide tells people to write. Files ending in `.txt`, because editors and reviewers do not read them as code.
2. **The test takes the registration lines and skeletons from the guide.**
   *Why:* a second list in the test could stay right while the guide becomes wrong.
   *Not chosen:* a stored difference file, which fails whenever a neighbouring line changes.
3. **The guide has skeletons with a placeholder, and not the code of the example.**
   *Why:* the trial would otherwise only copy, and would find few gaps. The finished example is linked for comparison.
4. **The copy holds no other tests.**
   *Why:* they would fail for a new source, as the guide says, and would take 15 seconds or more. Whether the list of these tests is complete is compared once (AC-4), as the requirements say. `20270101-new-source-fails-tests` changes it.

None of these binds the whole project, so none goes to the decision register. The one entry there, about the package `yaml`, is not touched.

## Other requirements

- **Security:** no sign-in, credential, connection or stored data is added, so no security confirmation is needed. The tests start only programs of this project, with fixed arguments and without a shell. The copy is in a new temporary folder.
- **Accessibility:** headings in order, link texts that say where they lead, tables with a header row, and no picture.
- **Performance:** about 2 seconds for the copy. The real number goes into `test-results.md`.
- **Without a network:** the tests need only the installed packages. `npm install` is the one command of the guide that uses the network.

## Risks

| Risk | What is done |
|---|---|
| The skeletons are so complete that the trial finds no gap in the explanation | The product has things that the skeleton does not: two classes, a reason for a refusal, and a document. Guesses have to be reported too |
| The folder left out of the build hides an error in the example | The copy type-checks it in every `npm test` |
| A later change to `SourceFormat` or `CallValues` breaks the guide | The type check of the skeletons fails |
| The example is taken for a real product | Its README, its description and the guide say that it is invented |
| The agent opens files that the guide does not name, and does not say so | The record lists the files that it opened, and its copy has neither this design nor the instance |

## Acceptance criteria

| Criterion | Where |
|---|---|
| AC-1, AC-2 | The guide, `adding-a-source-guide.test.ts` |
| AC-3 | Each command is run in a fresh clone in the testing phase |
| AC-4 | The shared files of step 9, the trial, point 6 |
| AC-5 | Safety rules in the guide, both tests |
| AC-6, AC-7 | `adding-a-source-guide.test.ts` |
| AC-8, AC-10, AC-11, AC-13 | `adding-a-source-example.test.ts` |
| AC-9 | The trial, `trial-record.md` |
| AC-12 | Entry 5 in `unattended-stops.md`. Its steps are compared with the finished guide |
| AC-14 | The whole suite, and a comparison with `main` |

## Open decisions

The trial by a person is asked in `requirements-questions.md`, question 1, and logged as entry 5 in `unattended-stops.md`. The pull request waits for it. This design follows option A and adds no question.

Nothing open
