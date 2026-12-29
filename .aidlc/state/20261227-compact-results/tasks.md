# Tasks

Every task leaves the build and all tests passing, and changes no file under `evidence/`. Each task includes its tests, and updates every place that uses what it changes, so that nothing is broken in between. Stored results are rewritten only in a task that changes answers, and the difference is reviewed. Tasks run in order, because most of them change `tools/src/tools.ts`.

- [x] T1: Freeze `evaluation/before-compact-results/answers.json` from the results stored at `0110f16` and `2f52fad`, with a test that runs each query with the old default of 100 and compares events, whole answers of the other tools, and both sizes; give the old queries in `before-neutral-names.test.ts` their old default too (AC-12, AC-13, AC-18)
- [x] T2: Add `signInResult` to events from the sign-in service, read it in the prompt and the timeline format in place of `raw`, and test the 16 failed sign-ins, a success, an error code and no result (AC-4, AC-14)
- [x] T3: Replace `raw` in all search results by `notShown`, `notShownMore` and `secretsNotShown`, with the limits for planted names; move the tour and the tests to `get_original`, describe the fields in the tools, the prompt and the mapping document, and test every record of both bundles and `incomplete-bundle` (AC-1, AC-2, AC-3, AC-5, AC-14, AC-15, AC-16, AC-17, AC-19)
- [x] T4: Write each event on one line in the five search tools, and turn on the comparison with both frozen sizes (AC-12, AC-13)
- [ ] T5: Return the number of matches from the backend, add the fingerprint of each source, `paging.ts`, the parameter `cursor` and the block `part`, with stored queries for a next and a last part, and test that the parts hold every match once (AC-6, AC-7, AC-8, AC-9, AC-10, AC-15, AC-16, AC-19)
- [ ] T6: Set the default of `limit` to 40, say that `limit` has no effect in `evidence_aggregate`, and check the longest default answer of each tool on both bundles (AC-11, AC-15)
- [ ] T7: Tell the agent to follow or narrow a cut result and to list what was not read, except in the scope check of Phase 1; remove the table of limits from the preamble, generate the prompt again, and test that `raw` is not named as a returned field (AC-14)
- [ ] T8: Bring `docs/ocsf-aws-mapping.md`, `docs/ARCHITECTURE.md`, `README.md`, `adapters/claude-code/README.md` and `evaluation/README.md` up to date, with the table of changed answers (AC-16)
- [ ] T9: Add second and last parts to the benchmark, repeat the measurement with 500,000 events and record it in `docs/ARCHITECTURE.md` (AC-20)
