# Requirements: let a new source be added without failing tests about older changes

Source: `roadmap-item.md`.

Registering one more log source makes 27 tests fail today. Nine of them ask for something the author of the source has to do: name it in two documents, and update the stored answers. The other 18 fail only because they expect exactly today's list of sources. Those 18 will pass, and a document will list what the other nine ask for.

## What happens today

The item was measured before Okta was added (`f2d1347`). Okta has been merged since, so everything was measured again on this branch at `9e0a5c2`, the same as `main`.

**How it was measured.** In a copy of the repository, a made-up source `examplelog` was added after `okta` in `SCOPED_SOURCES` (`tools/src/types.ts:19`) and in `SOURCES` (`tools/src/backends/sources.ts:21-30`). It has no fixed file names and uses the format of `ocsf`. Nothing else was added. Without it, all tests and `npx tsc --noEmit` pass.

**27 tests in 8 files fail:**

| Test file | Failures | Why | After this change |
|---|---|---|---|
| `evaluation/__tests__/before-bundle-manifest.test.ts` | 3 | It leaves out only the sources named in `NEW_SOURCES`: `ocsf` and `okta` (`:31`) | Passes |
| `tools/src/__tests__/list-sources.test.ts` | 7 | It expects exactly two absent sources (`:185`), and a fixed list of sources that are asked about (`:270`) | Passes |
| `tools/src/__tests__/guidance-for-sources.test.ts` | 5 | It takes every source but `ocsf` and `okta` for one of AWS (`:29`), and expects eight entries (`:62`) | Passes |
| `tools/src/__tests__/hide-answers.test.ts` | 2 | It expects eight hidden secrets (`:183`), and a fixed list of sources (`:272`) | Passes |
| `tools/src/__tests__/manifest-loading.test.ts` | 1 | It expects every source but `ocsf` to have a file in its test bundle (`:56`) | Passes |
| `evaluation/__tests__/reference-results.test.ts` | 7 | The two stored answers of `list_sources` lack the source. All seven have this one cause | Fails until the stored answers are updated |
| `tools/src/__tests__/bundle-manifest-docs.test.ts` | 1 | `docs/bundle-manifest.md` does not name the source | Fails until the document names it |
| `tools/src/__tests__/scope-docs.test.ts` | 1 | `README.md` does not name the source | Fails until the document names it |

**The type check fails in two test files:** `filter-values.test.ts:25` and `list-sources.test.ts:133`. Each has a table that leaves out `ocsf` and `okta` by name and must have every other source.

**Two more tests fail later.** Once the stored answers are updated, "is the same as before" in `guidance-for-sources.test.ts:181-193` fails for both bundles: it expects `okta` and `ocsf` to be the last two entries (`:188-189`). The item does not mention this.

**The examples of an unknown source are already right.** Three tests used `okta`. The Okta change gave them the name `noSuchSource` (`bundle-manifest.test.ts:107`, `bundle-manifest-docs.test.ts:87`, `start-server.test.ts:398`).

**Leaving out sources by name was a choice.** `docs/ocsf-okta-mapping.md:329` says: "Each test leaves out a source by its name. So the next source makes them fail again, and somebody looks at them." The item asks for the opposite, so this change replaces that choice.

## User stories

- As someone who adds a source, I want only those tests to fail that name something I have to write or update, so that I do not have to change tests about other features.
- As someone who adds a source, I want a list of these tests with what to do for each, so that I do not have to work it out from the failures.
- As a maintainer, I want the changed tests to find the same faults as before, so that a real change is still noticed.

## Acceptance criteria

"The made-up source" is one registered as under "How it was measured", with a name that is in no file of the repository.

- AC-1: WHILE the made-up source is registered, THE SYSTEM SHALL pass every test in `before-bundle-manifest.test.ts`, without its name in that file.
- AC-2: THE SYSTEM SHALL use a name that no source will have, such as `noSuchSource`, in every test that gives an unknown source as an example.
- AC-3: A document for people who add a source lists each test file that still fails with the made-up source. For each one it says what to do, with the file to change or the command to run. The list has every such file and no other.
- AC-4: WHILE the made-up source is registered and nothing else is changed, THE SYSTEM SHALL fail no test outside `reference-results.test.ts`, `bundle-manifest-docs.test.ts` and `scope-docs.test.ts`.
- AC-5: WHILE the made-up source is registered, THE SYSTEM SHALL pass `npx tsc --noEmit`.
- AC-6: WHEN the steps of the document in AC-3 have been done for the made-up source, THE SYSTEM SHALL pass every test. The steps change only documents and stored answers, and no test file.
- AC-7: No document or comment still says that these tests leave out later sources by name, or that the next source makes them fail. This covers at least `docs/ocsf-okta-mapping.md` ("Design faults"), `evaluation/README.md` (the paragraph about `before-bundle-manifest/answers.json`) and the comments in the changed tests. The table of what Okta had to change stays, as a record.

### Unchanged behaviour

- AC-8: IF an answer about a source from before the manifest changes, or its entry is missing from `list_sources`, THEN THE SYSTEM SHALL fail `before-bundle-manifest.test.ts`. These sources are `cloudTrail`, `findings`, `dns`, `flowLogs`, `s3Access` and `accountState`.
- AC-9: IF the fault that a changed test was written for is put into the code, THEN THE SYSTEM SHALL fail that test, as today. This is shown at least for these faults:
  - `list_sources` leaves out a registered source, or has one twice.
  - A source that a bundle does not have is given as something other than absent.
  - The AWS guidance names a source that is not of AWS, or no longer names one that is.
  - A secret in the reason of one source is not hidden.
  - A file that the manifest lists for a source is not loaded.
- AC-10: The frozen answers, the stored answers, the bundles under `evidence/` and the code of the server are the same as before. Comments in the code may change.

## How the item's criteria are covered

| Item | Here |
|---|---|
| AC-1 | AC-1, AC-8 |
| AC-2 | AC-2. Already true; it stays true |
| AC-3 | AC-3, AC-6, AC-7 |
| "What success looks like" | AC-4, AC-5, AC-6, AC-9 |

## Non-functional requirements

- **Security:** nothing changes in the product, and no check for secrets is removed (AC-9).
- **Data safety:** a test that registers the made-up source does so in a temporary copy, never in the repository's own files, because other tests read them at the same time.
- **Running time:** `npm test` stays within its limit of seven minutes (`tools/run-limit.mjs`). A check that needs a whole second test run is not part of it.
- **Compatibility:** the tests give the same result on macOS and on Linux, where CI runs.
- **Accessibility:** no user interface changes. In the document, each step is text and does not depend on colour or an image.

## Out of scope

- Adding a source, or changing how sources are registered.
- The full guide for adding a source. `20261227-add-a-source-guide` writes it, and can take over the list of AC-3.
- Tests that a real source can fail because of its own code, mapping pack or documents. The made-up source has none of these.
- A source with fixed file names. `tools/src/backends/sources.ts` has them only for bundles without a manifest.
- Documents that name sources but that no test compares with the list, such as `docs/ARCHITECTURE.md`.

## Risks

- **A test could become too loose.** AC-8 and AC-9 require each changed test to be tried with its fault.
- **The list could become out of date** when a later test depends on the list of sources. The design chooses a check that compares the list with the tests that really fail.

No `## Spec delta` section: the change alters tests and documents, not what the system does.

## Open decisions

Nothing open
