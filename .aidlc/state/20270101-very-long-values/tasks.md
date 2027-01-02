# Tasks

Every task leaves the build and all tests passing. Run `npm ci` first if this worktree has no `node_modules`.

- [x] T1: In `tools/src/secrets/hide.ts`, split `replace` and export `secretsInJson`; test in `hide-json.test.ts` that its places are those that `hideInJson` hides (AC-8, AC-9)
- [x] T2: Add `tools/src/shorten.ts`, call it in `json` for the events of `list`, take the words for a left-out ID from `leftOutId` in `withListedIds`, and add the rows for `shortened[].field` and `shortened[].length` to the tables in `docs/ocsf-aws-mapping.md`; add `shorten.test.ts` for the limit, the beginning, the list, the scope ID with its status, split characters, and a log that holds the same words (AC-4, AC-5, AC-6, AC-11)
- [x] T3: Add `long-values.test.ts`: one long value in each field of a record of every source and OCSF class, in each search tool, with the fields taken from the answers; all fields at once with a character that takes six; one such event among 40; no text in an event above the limit (AC-1, AC-2, AC-3)
- [x] T4: Test every example of `secret-examples.ts` at positions across the cut, in the left-out part and in a left-out scope ID, with the counts in `hiddenSecrets` and the kinds in `secretsNotShown` (AC-8, AC-9)
- [x] T5: Test that filters, order and groups use the whole value, that `get_original` returns the whole record, and that `evaluation/reference-results/` is unchanged (AC-12, AC-13, AC-14)
- [ ] T6: Add `SHORTENED` to the descriptions of the five search tools and correct `NOT_SHOWN`; extend `compact-results-docs.test.ts` (AC-7)
- [ ] T7: Describe the limit in `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md` and `README.md` as the design says, and check it in `compact-results-docs.test.ts` (AC-10)
