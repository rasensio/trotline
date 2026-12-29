# Tasks: use the current ATT&CK tactics everywhere

Each task ends with a passing `npm run build` and `npm test`, and one commit. Details are in the named section of `design.md`.

- [ ] T1: Give the 21 AWS entries of the catalog their current tactic, and check them against ATT&CK (AC-4, AC-5, AC-6, AC-13)
- [ ] T2: List the 15 tactics in the prompt and the coverage format, and correct the timeline example (AC-3, AC-16)
- [ ] T3: Use the current tactic and technique ID in the answer keys, the good reports and the sample README, and prove that only names changed (AC-1, AC-2, AC-7, AC-8, AC-9, AC-10, AC-11, AC-12)
- [ ] T4: Check that nothing else changed, and that build and tests pass offline (AC-14, AC-15, AC-17)

## Notes

- **Before T1:** this worktree has no `node_modules`. Run `npm ci` first.
- **T1:** section 1. Change `ttc.json` with a script that is not committed. Extend the checksum test in `mapping-packs.test.ts` and leave its expected checksum alone. Start `current-tactics.test.ts` with the checks of the catalog. Includes `catalog/README.md` and `docs/ARCHITECTURE.md`, and the entry "Technique catalog" in the knowledge graph if it says anything about tactics that is no longer true.
- **T2:** section 2. Run `./adapters/claude-code/compose-prompt.sh` after the edit. Includes the new words of SG-053 in `docs/workflow-safeguards.md`, without which `workflow-safeguards.test.ts` fails, and the checks of the prompt and the formats.
- **T3:** sections 3 and 4. New file `evaluation/__tests__/current-names.test.ts`, with the checksums from section 5. AC-1, AC-2 and AC-12 are complete only here, because their checks cover the keys, the samples and all the documents.
- **T4:** compare with `6d6ac18` as section 5 says. Run `npm run reference:update`, which must change nothing. No commit is needed when nothing is found.
- The tasks run one after another: T1 to T3 all add to `current-tactics.test.ts`.
