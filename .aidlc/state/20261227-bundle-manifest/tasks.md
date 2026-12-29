# Tasks

Every task leaves the build and all tests passing, includes its tests, and changes no file under `evidence/`. Tasks run in order, because each one needs the one before it.

- [x] T1: Freeze the answers of all ten tools for the three bundles under `evidence/` from before the change, with a test that compares them and leaves out only the entry of `ocsf` in `list_sources` (AC-23)
- [x] T2: Move the reading of records out of `aws-records.ts` into `backends/records.ts`, register the sources in `backends/sources.ts`, and list the filters by kind of event, without changing an answer (AC-23, AC-24)
- [x] T3: Read and check the manifest in `bundle-manifest.ts`: fields, version, source names, scopes, sizes, double entries, and paths that leave the folder, also through links; extend the list of approved read operations (AC-1, AC-4, AC-5)
- [x] T4: Load exactly the files of the manifest in the backend, with several files and subfolders for each source and the snapshot, IDs from the path, a second path check before opening, and `absentFiles` and `notListedFiles` in `list_sources` (AC-2, AC-6, AC-7, AC-18)
- [x] T5: Give records without a scope the one of their file, keep the scope of a record, and name these files in `scopeFromManifest` (AC-8, AC-9, AC-10, AC-11)
- [x] T6: Turn a line of an OCSF file into an event: version, class, time, scope and the type check of each field, with the message for a refused file (AC-12, AC-14, AC-15, AC-16, AC-17)
- [x] T7: Add the source `ocsf` with its tables of fields and shapes to `evidence_search`, `evidence_aggregate`, `get_original`, `list_sources` and `SEC_ACCEPT_UNKNOWN_SCOPE`, report a refused file as `notLoaded` in `coverage`, add the test bundle, and update the two stored results of `list_sources` (AC-3, AC-12, AC-13, AC-14, AC-17, AC-19, AC-23)
- [x] T8: Search OCSF events in `list_findings`, `dns_search`, `network_search` and `data_access_search`, with the source of each record, `searched`, `coverage` and one cursor for several sources (AC-13, AC-24)
- [x] T9: Check for OCSF events that secrets are hidden, the untrusted mark is there, originals are exact and IDs are stable, and that the server stays read-only, offline and without the schema and its validator (AC-18, AC-24, AC-25, AC-26)
- [x] T10: Accept a bundle with a manifest in `adapters/claude-code/start.sh`, and show the message of a wrong manifest before Claude Code starts (AC-20, AC-21)
- [x] T11: Write `docs/bundle-manifest.md` with an example that a test loads, link it from the README, and bring the README, `docs/ARCHITECTURE.md`, the workflow documents and the generated prompt up to date (AC-22)
- [x] T12: Run the benchmark with 500,000 events in the fixed files and in an OCSF file, record both in `docs/ARCHITECTURE.md`, and confirm that no evidence file and no package changed (AC-23, AC-26)
