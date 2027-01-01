# Test results: Okta System Log as a source

All tests pass: 4,221 in 117 files, and the build passes. No fault was found in the product code.

## Test plan

Each criterion of `requirements.md` was traced to a test or to a check by hand. The tests written during implementation are:

| Test file in `tools/src/__tests__/` | What it tests |
|---|---|
| `okta-normalizer.test.ts` | One expected event for each of the 44 event types, written by hand, validated against the OCSF schema. Who acted against what was changed. Records that are unusable or hostile. |
| `okta-source.test.ts` | The source through an MCP client: filters, groups, counts against lines, scope, hidden secrets, the untrusted mark, exact originals, stable IDs |
| `okta-mapping.test.ts` | The document against the code, the test records and the schema |
| `okta-pack.test.ts` | The required links, the unlinked types and the answers of `catalog_lookup` |
| `okta-fixtures.test.ts` | Test data is fictional: addresses, domains, IDs and no secret |

## Added in this phase

AC-5 says that an expected field which is absent, null, blank or of the wrong type is listed as missing. The tests checked this for absent fields. For the other kinds they mostly checked only that the event stays valid.

`okta-normalizer.test.ts` now has 15 cases. Each one removes an expected field in five ways (absent, null, blank, a number, an object) and asserts that the field is listed and that the event is valid. All pass on the code as it was. With a fault put into the code for a while (blank text counts as supplied), 14 of the 15 fail.

## Results

| Check | Result |
|---|---|
| `npm run build` | Passes |
| `npm test` | 4,221 passed, 0 failed |
| The same two with no network except this computer's own (`sandbox-exec`, macOS) | 4,221 passed, 0 failed |
| `npm audit` | 0 vulnerabilities. No package was added or changed. |
| `git diff 0d43caa` over the paths that must not change (`evidence/`, packages, tools, answer fields, OCSF types, `Normalizer`, prompts, frozen answers) | Empty |
| Files changed outside `.aidlc/`, against the list of design faults | The 14 files listed then, the files of Okta and the three registrations. The review added `catalog/README.md` and `evaluation/README.md` to both (code-review F5, F14) |

With all network use denied, including this computer's own, one test failed: `offline.test.ts`, "reports an attempt over tcp server". It opens a server itself to check that the attempt is reported, so the block stops the test's own setup.

## Coverage notes

AC-1 to AC-17, AC-19 and AC-20 have tests. The others were checked by hand:

```ac-coverage
AC-18: checked by hand, `git diff 0d43caa` is empty for the tools, list-sources, the normalizer interface, the OCSF types, guidance, workflow and adapters
AC-21: shown during implementation by putting each fault into a copy, see the table in code-complete.md; not repeated here
AC-22: build and tests pass with no network (see Results), package.json and package-lock.json are unchanged, the tools are unchanged
```

**Security tests.** The suite has negative tests for the untrusted input: invalid and deeply nested JSON, values of the wrong type, very long text, planted instructions and secrets, and reasons that never quote a record. The change adds no credential, sign-in or user role, and no file path that a record can choose.

**Living system diagram.** Not changed here: the template has a deployment phase.

## Not tested

- **A real export.** All records are made up from Okta's published description.
- **Linux.** Only macOS was used. "Build and test" on the pull request will show it.

## Answered since

The two changed stored answers of `list_sources` needed a person's approval before the merge. Rodrigo Asensio gave it on 2027-01-01 in the autopilot watcher (`unattended-stops.md`, entry 6).
