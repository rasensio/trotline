# Deployment record: OCSF event types, schema validation and the AWS mapping

OCSF (Open Cybersecurity Schema Framework) is an open, vendor-neutral format for security events.

## Release plan

### What is released

- **Event types:** `tools/src/ocsf/` holds TypeScript types for eight OCSF 1.10.0 event classes. They are generated from a schema copy, and the version is declared once.
- **Schema copy:** `third_party/ocsf/` holds the part of the OCSF schema that the eight classes need, with its Apache 2.0 licence. `NOTICE` attributes it.
- **Validator, for tests only:** it checks an event against the schema copy and names the field that is wrong. The running server loads neither.
- **Mapping document:** `docs/ocsf-aws-mapping.md` gives the OCSF place, or a reason for having none, for every filter and returned field of today's tools. `npm test` fails when the document misses one.
- **Maintainer command:** `npm run ocsf:update` rebuilds the schema copy and the types from a local checkout of the OCSF schema.

The eight tools and their answers do not change, and no real record is converted yet. There is no new runtime dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`. Nobody has to change a setting.

### Steps, in order

1. Open the pull request from `feat/20261227-ocsf-types-and-validation` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy. Nothing in the running server uses the new files, and no data, setting or published artifact needs undoing. The revert has not been rehearsed. Later items will build on these types, so once one has merged, it has to be reverted first.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, `NOTICE` has an OCSF section, and `third_party/ocsf/LICENSE` exists.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS (Node 24) and Linux (Node 22) | done, `test-results.md` |
| Build and tests pass after a trial merge with `main` at `8401823` | done, `test-results.md` |
| Reference results for both sample incidents still match | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | done, 0 vulnerabilities |
| Code review | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- Added: `docs/ocsf-aws-mapping.md` and `third_party/ocsf/README.md`. Updated: `README.md` and `NOTICE`.
- `docs/ARCHITECTURE.md` is unchanged: the parts of the tool and the flow of data between them are the same.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change adds types, test tools and a document; it ships no package, image or service.
