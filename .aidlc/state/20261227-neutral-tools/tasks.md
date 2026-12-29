# Tasks

Every task leaves the build and all tests passing, and changes no file under `evidence/`. Each task includes its tests, and updates every place that uses a name it changes: the prompts, the tour, the mapping document, the benchmark and the stored results. Tasks run in order, because most of them change `tools/src/tools.ts`.

- [x] T1: Freeze the answers of all reference queries and the output of the tour from before the change, with a test that runs each query and the tour again and compares (AC-21, AC-23)
- [x] T2: Refuse unknown arguments in every tool (AC-3)
- [x] T3: Return the OCSF level of a finding with the unchanged score beside it, filter and order by level, count the findings of unknown severity that were left out, and document the conversion table (AC-16, AC-17, AC-18, AC-19)
- [x] T4: Replace `query_state` by `inventory_search` with the five neutral types, keep the name of the source on each record, and document the table of types (AC-1, AC-14, AC-15)
- [x] T5: Rename `s3_access_search` to `data_access_search`, and the filters, grouping modes and returned fields of `evidence_search` and `evidence_aggregate`, without aliases (AC-1, AC-3, AC-4)
- [x] T6: Search all seven classes in `evidence_search`, with `classes`, the class and source of each event, the order by moment, and the blocks `searched`, `notSearched` and `coverage` (AC-5, AC-6, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12, AC-13)
- [x] T7: Group all seven classes in `evidence_aggregate`, with the status of each source and the number of events from each one (AC-7, AC-10, AC-11, AC-12, AC-13)
- [x] T8: Take the vendor names out of every title, description and example of the tools, and add the test that finds a planted one in each place (AC-2)
- [x] T9: Say in the prompt that one search by actor covers several logs, bring `README.md`, `docs/ARCHITECTURE.md`, `workflow/README.md` and `docs/product/manual.html` up to date, and test that no prompt names something that is gone (AC-22, AC-28)
- [x] T10: Check the longest answers over all classes against the limits in the prompt, and that secrets are hidden in the new fields, all tools stay read-only and offline, and old bundles and settings still work (AC-24, AC-25, AC-26)
- [x] T11: Add searches over all classes to the benchmark, repeat the measurement with 500,000 events and record it in `docs/ARCHITECTURE.md` (AC-27)
- [x] T12: Describe `evidence_search` and `evidence_aggregate` in the system prompt and the preamble as searches over all classes, as section 7 of the design says, generate the prompt again, and test that each point is there and that no sentence calls either tool a CloudTrail search (AC-28)
