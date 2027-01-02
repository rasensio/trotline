# Example source: AcmeDocs

AcmeDocs is an invented service for sharing documents. This folder is the finished example for
[Adding a source](../../../../../docs/adding-a-source.md): every file that the guide asks for, under the path
that it has in a real source, seen from this folder.

| File | Step of the guide |
|---|---|
| `tools/src/__tests__/fixtures/acme-docs/events.jsonl`, and `bundle-manifest.json` beside it | 2. Write test data |
| `tools/src/acme-docs/log.ts` | 3. Write the normalizer |
| `tools/src/backends/acme-docs-shape.ts` | 4. Write the returned fields and filters |
| `catalog/packs/acme-docs.json` | 6. Write the mapping pack |
| `docs/ocsf-acme-docs-mapping.md` | 7. Write the field-mapping document |
| `tools/src/__tests__/acme-docs.test.ts` | 8. Write the tests |

**The server does not know this source.** It is not registered, so a manifest that names `acmeDocs` is
refused. `npm test` registers it in a temporary copy of the project, as steps 5 and 6 say, and runs its test
there: see `tools/src/__tests__/adding-a-source-example.test.ts`. The imports lead to the right files only in
that copy, so an editor shows errors here, and `tsconfig.json` and `vitest.config.ts` leave the folder out.

All names, addresses and records are made up. An agent wrote the files with only the guide and a description
of the log.
