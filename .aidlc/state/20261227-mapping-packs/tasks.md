# Tasks: move event-to-technique links into mapping packs

Each task ends with a passing `npm run build` and `npm test`, and one commit. Details are in the named section of `design.md`.

- [x] T1: Write the AWS pack with a reason for each link, and check every pack in the tests (AC-4, AC-6, AC-12, AC-13, AC-14)
- [x] T2: Answer from the packs, and take the links out of `ttc.json` (AC-2, AC-3, AC-5, AC-11, AC-17, AC-18, AC-21)
- [x] T3: Say when an event has no mapping, and label the 32 extensions, in the tool and the command (AC-7, AC-8, AC-9, AC-10, AC-15, AC-19, AC-20)
- [x] T4: Describe the pack format and the new answers in the documents (AC-1, AC-16)

## Notes

- **T1:** sections 1, 2 and 6. New files `catalog/packs/aws.json`, `check-packs.ts`, `mapping-packs.test.ts` and `fixtures/ttc-events.json`, the types of a pack, and the line in `NOTICE`. Make the stored copy from `git show 1cd87c4:catalog/ttc.json`. Make the fields other than `reason` with a script, and write each reason by hand by the rules in section 2. Nothing loads the pack yet.
- **T2:** sections 3 and 4. New file `catalog/packs.ts`. Includes `mapping-packs-source.test.ts` with its made-up pack, the checksum test, the expected events in `catalog-lookup.test.ts`, `vendor-names.ts` and the list in `ocsf-isolation.test.ts`. `list.ts` counts from the loaded links. After this task, `npm run reference:update` must change nothing.
- **T3:** sections 4 and 5. Includes the rows in `docs/ocsf-aws-mapping.md`, the comparison in `before-compact-results.test.ts` and the stored results. Before the commit, check that only `technique-id.json` and `tactic-id.json` of `catalog_lookup` differ.
- **T4:** section 7. The test that the example in `README.md` passes the check belongs here. Do not change the prompt or `workflow/guidance/aws.md`. Update the entry "Technique catalog" in the knowledge graph, which still says that `ttc.json` has the links and is never edited.
