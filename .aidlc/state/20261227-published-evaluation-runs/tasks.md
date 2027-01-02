# Tasks

Tasks run in order, and each ends with a commit. T1 to T4 call no model. The seven paid runs start with T5, and from then until the end of T7 no file that AC-5 names may change.

- [ ] T1: Write `evaluation/runs/setup.json` and `evaluation/runs.ts` (report, record, outcome, personal data, table row), with tests on invented session events (AC-1, AC-3, AC-6, AC-15)
- [ ] T2: Write `evaluation/record-run.ts` with its refusals, its clean environment and its exit codes, and test it with a stand-in for Claude Code (AC-2, AC-5, AC-7, AC-9)
- [ ] T3: Add `--check`, which shows what a session holds without a model call (AC-4)
- [ ] T4: Write `published-runs.test.ts`, the rules in `evaluation/runs/README.md` and the empty table, run the build and all tests, and commit. Then make the clean copy of this commit and run `--check` for the three incidents; correct any finding and repeat before T5 (AC-3, AC-4, AC-12, AC-15)
- [ ] T5: Make the three runs on `sample-incident`, one after the other, and commit each with its table row before the next starts (AC-1, AC-2, AC-6, AC-8, AC-9, AC-11)
- [ ] T6: Make the three runs on `larkfield-incident` in the same way (AC-1, AC-2, AC-6, AC-8, AC-9, AC-11)
- [ ] T7: Make the one run on `northgate-incident` in the same way, and show that the files of AC-5 did not change since the commit of the copy (AC-1, AC-2, AC-5, AC-8, AC-9, AC-11)
- [ ] T8: Read all reports and write for each run where the score and the report disagree (AC-13, AC-17)
- [ ] T9: Write the results chapter of `evaluation/README.md`: how the runs were made, cost, gate, hidden instructions and limits. Expect exactly 3, 3 and 1 counted runs in the test. Add the `open-question` entry when AC-18 asks for it (AC-10, AC-14, AC-16, AC-17, AC-18)
- [ ] T10: Correct the statements that are no longer true, each file read in full, with the tests that hold the old wording (AC-19)
- [ ] T11: Compare the branch with `main` to show what did not change, and run the build and all tests without a network (AC-20, AC-21)
