# Tasks: give the AWS links the event names that CloudTrail records

The sections named here are those of `design.md`. Each task ends with `npm run build` and `npm test` passing.

- [x] T1: Bring `origin/main` into this branch with a merge commit, and update the spec delta in `requirements.md` to its new text and revisions (section 6)
- [ ] T2: Compare all 130 names with AWS pages and write `catalog/aws-event-names.md` (section 1) (AC-1)
- [ ] T3: Have a fresh agent open the source of every wrong name, and of at least 20 right ones from different services, and correct the record where a page does not show what it says (AC-1)
- [ ] T4: Correct the names, the two reasons and the description in `catalog/packs/aws.json`, add `corrected-events.ts`, and change `mapping-packs.test.ts`, `catalog-lookup.test.ts`, `catalog-list.test.ts`, `catalog/suggest.ts` and `sigma-suggest.test.ts` with it (sections 2 to 4) (AC-2, AC-4, AC-6, AC-7, AC-8)
- [ ] T5: Add `aws-pack-event-names.test.ts`, which checks the services and names of the pack, and compares the record with the pack and the list (section 4) (AC-1, AC-3, AC-6)
- [ ] T6: Correct `catalog/README.md` and its test, and read the other listed documents and the knowledge entries in full (section 5) (AC-5)
- [ ] T7: Show that the files and stored results named under "What has to stay the same" did not change (section 4) (AC-9)
