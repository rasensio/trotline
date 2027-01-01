# Adding a source

A source is registered in two places: its name in `SCOPED_SOURCES` in
[types.ts](../tools/src/types.ts), and its entry in [sources.ts](../tools/src/backends/sources.ts). No
tool has to change.

## Tests that fail until you have done something

After that, tests in these three files fail on purpose: each asks for something that you have to update.
No test file has to change.

| Test file | Why it fails | What to do |
|---|---|---|
| `evaluation/__tests__/reference-results.test.ts` | The stored answers of `list_sources` do not have the source | Run `npm run reference:update`. Then look at `git diff evaluation/reference-results`: only the two files `list_sources/all.json` may differ, each by the entry of the new source. The difference has to be approved before the merge |
| `tools/src/__tests__/bundle-manifest-docs.test.ts` | The table of sources in `docs/bundle-manifest.md` does not have the source | Add a row for it to that table |
| `tools/src/__tests__/scope-docs.test.ts` | `README.md` does not name the source | Add its name to "The names in the configuration are" in `README.md` |

If a test in another file fails, it has found a fault in the source, or it depends on the list of sources.
In the second case, correct the test, or add its file to this table.
`tools/src/__tests__/new-source.test.ts` registers a made-up source in a copy and compares the tests that
fail there with this table. It runs only the test files that name the list of sources or import
`sources.ts`. New files under `evidence/` have to be added with `git add` first: the copy takes only those
that git has, because a folder there can be a real case.

**No test asks for this:** a source of AWS also belongs in `GUIDES` in
[guidance.ts](../tools/src/guidance.ts), and in the table of
[the AWS guidance](../workflow/guidance/aws.md). Without that, the agent gets no advice for it.
Once it is in `GUIDES`, `tools/src/__tests__/guidance-for-sources.test.ts` fails until `AWS_SOURCES` in that
test has the name too. After changing `aws.md`, run `npm run reference:update` again.
