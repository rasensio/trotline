# Deployment record: official names for OCSF numbers

OCSF (Open Cybersecurity Schema Framework) is a vendor-neutral format for security events. "Name" means the official OCSF caption of a number.

## Release plan

### What is released

- **The schema copy:** `third_party/ocsf/schema.json` also holds the official name of each allowed value, class and category, and the name of each type, put together from them as OCSF defines it. The 46 values of `observable.type_id` other than 0 and 99 have none. The file grows from 336 KB to 401 KB.
- **Test code only:** the script that builds the copy reads the names and stops when one is missing, a new helper lists the names in an event, and the Okta trial test compares them with names written by hand.
- **Documents:** `third_party/ocsf/README.md` and `NOTICE` say which names are kept, and that the names of types are put together from them.

The tools and their answers, the generated types and the validator do not change. The running server does not load the schema copy. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`. Nobody has to change a setting.

### Steps, in order

1. Open the pull request from `feat/20261228-ocsf-value-names` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
3. Merge, preferably before `20261227-aws-normalizers`, which can then check its events by name.

No step needs a person.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy. That restores the old schema copy, its documents and the tests together. No data, setting or published artifact needs undoing. The revert has not been rehearsed. If later tests already use the names, they have to be reverted or changed first.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, `third_party/ocsf/schema.json` contains `"names"`.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests pass on macOS (Node 24) and Linux arm64 (Node 22) | done, `test-results.md` |
| A rebuild from the pinned OCSF commit leaves no difference | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | done, 0 vulnerabilities |
| Code review | see `code-review.md` |
| Check passes on GitHub (Linux x64) | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- Updated: `third_party/ocsf/README.md`, which is the page that describes the schema copy, and `NOTICE`. No page in `docs/` applied: `docs/ocsf-aws-mapping.md` links to that README and does not describe what the copy holds.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change adds names to a schema copy that only tests read, test code and documents; it ships no package, image or service.
