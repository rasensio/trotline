# Deployment record: normalizer interface, tried on Okta events

A **normalizer** converts the records of one log source into OCSF (Open Cybersecurity Schema Framework), a vendor-neutral format for security events.

## Release plan

### What is released

- **The interface:** `tools/src/normalizer.ts` defines what a normalizer takes and returns, and `normalizeRecord` runs one on a single record. The build compiles it, but the running server does not load it.
- **A trial, as test code only:** made-up Okta sign-in records and a converter for them under `tools/src/__tests__/`. This is not support for Okta.
- **Tests** for both, including one that fails when a known vendor name appears in the interface.
- **Docs:** a section in `docs/ARCHITECTURE.md` and a link to it in `docs/ocsf-aws-mapping.md`.

The eight tools and their answers do not change. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`. Nobody has to change a setting.

### Steps, in order

1. Open the pull request from `feat/20261227-normalizer-interface` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy. Nothing in the running server uses the new files, and no data, setting or published artifact needs undoing. The revert has not been rehearsed. The AWS normalizers item will build on the interface, so once it has merged, it has to be reverted first.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, `tools/src/normalizer.ts` exists.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS (Node 24) and Linux (Node 22) | done on the final code, `code-review.md` |
| Build and tests pass after a trial merge with `main` at `d9b7a64` | done on the final code, `code-review.md` |
| Reference results for both sample incidents still match | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | done, 0 vulnerabilities |
| Code review | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- Updated: `docs/ARCHITECTURE.md` and `docs/ocsf-aws-mapping.md`. The guide to adding a source is a later roadmap item.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change adds an interface that nothing runs yet, tests and docs; it ships no package, image or service.
