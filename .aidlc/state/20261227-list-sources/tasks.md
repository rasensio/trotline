# Tasks

Every task leaves the build and all tests passing, includes its tests, and changes no file under `evidence/`. Tasks run in order, because each one needs the one before it.

- [x] T1: Count at loading how many events of each source lack each field, and compare the counts with the lists of every event that `evidence_search` and `list_findings` return (AC-6)
- [ ] T2: Add `describeSource` to the backend interface, and describe the logs and the findings in the local bundle: absent, failed with a reason without a folder, absent files of a source with several, time range, number of events and unusable counts (AC-4, AC-5, AC-9, AC-10, AC-11, AC-12)
- [ ] T3: Describe the resource snapshot in the local bundle: its types, those it lacks, records of an unknown kind, and the same states (AC-7, AC-9, AC-10, AC-11)
- [ ] T4: Add the tool `list_sources` with its description, states, words for what is not known and scopes of each source; name it in the prompts, the documents and the mapping document, count ten tools where they are counted, generate the prompt again, and add its two stored results without changing the others (AC-1, AC-2, AC-3, AC-8, AC-13, AC-14, AC-15, AC-16, AC-20, AC-21)
- [ ] T5: Check the size of the answer with planted scopes, hidden secrets in scopes and reasons, a backend that fails, and that no connection is opened (AC-11, AC-17, AC-18)
- [ ] T6: Add `list_sources` to the benchmark, measure with 500,000 events, record the result in `docs/ARCHITECTURE.md`, and confirm that no evidence file and no package changed (AC-19, AC-22)
