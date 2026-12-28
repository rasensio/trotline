# Tasks

Every task leaves the build and all tests passing, and changes no file under `evaluation/reference-results/` or `evidence/`. Each task includes its tests. Tests put invented secrets together from parts.

- [x] T1: Add the list of kinds and `hideInText`, with settings in plain text, decoding, examples for every kind, values that must stay, and near matches of one million characters (AC-1, AC-3, AC-7, AC-8, AC-16, AC-17)
- [x] T2: Add `hideInJson`, with names, pairs, lists, field names, JSON inside strings and deep nesting, and check that the text around a secret stays the same (AC-1, AC-2, AC-3, AC-5, AC-8, AC-16, AC-17)
- [ ] T3: Hide secrets in every answer and error through one way to register a tool, add `hiddenSecrets`, give `account-state.json` a fixed error, and test each place in all sources and tools (AC-2, AC-4, AC-5, AC-6, AC-18, AC-19, AC-20)
- [ ] T4: Keep only the filter values and the bytes of each record, open records when they are returned, and compare the values with today's functions on every bundle (AC-18, AC-19)
- [ ] T5: Read log files in blocks, with tests for a character and a line that fall across two blocks (AC-15, AC-18)
- [ ] T6: Move the compiled server of `start-server.test.ts` to a shared helper, and add the offline check with a planted attempt of each kind (AC-9, AC-10)
- [ ] T7: Add the script that generates and measures the large bundle, `npm run benchmark`, and its small test (AC-11, AC-12, AC-14)
- [ ] T8: Let the scorer accept a marker and the name of a secret without a value, and still find real ones (AC-23)
- [ ] T9: Describe hiding in the README, the architecture document, the mapping document, the tool descriptions, the workflow and the adapter, rebuild the prompt, and test that the documents name every kind (AC-21, AC-22)
- [ ] T10: Run the measurement and record the machine and the results in `docs/ARCHITECTURE.md` (AC-12, AC-13)
