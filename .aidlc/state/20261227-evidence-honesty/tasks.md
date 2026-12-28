# Tasks

Every task leaves the build and all tests passing. A task that changes answers also updates, in the same commit, the stored results (`npm run reference:update`), the rows of `docs/ocsf-aws-mapping.md` and the tests that hold today's answers. The tasks share files, so none can run at the same time as another.

- [x] T1: Keep the exact text of each record, give it an ID and count unusable records while loading, with the `broken-bundle` fixture (AC-1, AC-2, AC-12, AC-13, AC-19)
- [x] T2: Put the five sources in one table, return `original.id` with every event and add the `get_original` tool with its reference queries (AC-1, AC-2, AC-3, AC-4, AC-21, AC-22, AC-24)
- [ ] T3: Return `not provided by source` and `not readable` with the two lists, using one field table for each answer (AC-5, AC-6, AC-7, AC-18, AC-22)
- [ ] T4: Group records without the value on their own and let the five filters find them (AC-8, AC-9, AC-17, AC-22)
- [ ] T5: Return `coverage` with the three counts from all six log tools, and test an unknown kind with a stand-in normalizer (AC-10, AC-11, AC-12, AC-13, AC-14, AC-22)
- [ ] T6: Write and run the comparison with the stored answers of `80a21ba`, and record the number of files for each kind of difference (AC-15, AC-16, AC-20, AC-24)
- [ ] T7: Describe the ninth tool, the gaps and the counts in the README, the architecture document, the workflow and the Claude Code adapter, and rebuild the prompt (AC-14, AC-23)
- [ ] T8: Measure how much the answers grow and lower the `limit` values in the adapter if needed (AC-23)
