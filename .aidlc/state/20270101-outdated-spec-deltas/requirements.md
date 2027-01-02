# Requirements: fail the tests when a spec delta is out of date

Source: `roadmap-item.md`.

A change says in its spec delta how it will update the files that state what the system does. When another change updates the same requirement first, that delta is out of date. Today this shows only when the change is closed, after its merge. A new test will report it as soon as `main` is merged into the branch.

## Words used here

- **Instance**: one piece of work, with its folder in `.aidlc/state/`.
- **Spec delta**: the section `## Spec delta` at the end of an instance's `requirements.md`. Each entry adds, modifies or removes one requirement of a spec in `.aidlc/specs/`.
- **Revision**: eight characters calculated from the text of a requirement. An entry that modifies or removes one names, after `Base:`, the revision it was written against.
- **Close**: mark an instance as complete after its merge, and write its delta into the specs.

## What happens today

Checked on this branch at `dad9d9b`, the same as `main`.

- **No test looks at spec deltas.** Nothing in `tools/src/` reads a `Base:` line. CI runs only `npm ci`, the build and `npm test` (`.github/workflows/ci.yml:27-31`), so `aidlc` is not there.
- **The Okta case is as the item says.** At the merge `fbb720f`, `20261227-okta-source` was not complete. Its entry for "Link events to techniques in mapping packs" had the base `86db6de5`, and the spec in the same commit had `22d888eb`. The other instance had been closed eight minutes earlier (`9870597`).
- **The item's way to calculate the revision is right, but not complete.** For all 64 requirements in the specs it gives the revision that `aidlc spec show` prints. `aidlc` (2.118.0) also ignores spaces at the end of a line and repeated blank lines. It finds a requirement by its name without regard to letter case and repeated spaces, and accepts `Base:` in bold.
- **Complete instances must be left out.** On `main`, 47 instances are complete. 19 of them have entries with a base, and every one of these entries differs from the spec, because closing the instance changed the requirement.
- **The comparison would not have raised false alarms.** It was tried on 161 commits of `main`. It reports three, all for the Okta entry: from its merge (`19619f7`) until the delta was rewritten (`148050e`).

## User stories

- As a maintainer who merges several changes on one day, I want the tests to fail when a delta is out of date, so that I can correct it before the merge and not on `main`.
- As an agent that merges `main` into a branch, I want the failure to name the requirement and both revisions, so that I know which entry to write again.

## Acceptance criteria

- AC-1: IF an entry that modifies or removes a requirement, in the spec delta of an instance that is not finished, has a base that differs from the revision of the current text, THEN THE SYSTEM SHALL fail a test in `tools/src/__tests__/spec-deltas.test.ts`. An instance is finished when its `instance.yaml` has the status `complete`, or when its delta is already written into the specs, which a file in `.aidlc/specs/archive/` shows.
- AC-2: WHEN that test fails, THE SYSTEM SHALL name the instance, the spec and the requirement, the base and the current revision, and say that the entry has to be written again against the current text. All entries that are out of date are named in one run.
- AC-3: IF the requirement is no longer in the spec, or the entry has no readable base, THEN THE SYSTEM SHALL fail the same test and say which of the two it is.
- AC-4: WHEN the check reads the specs and the instance `20261227-okta-source` as they were at `fbb720f`, THE SYSTEM SHALL report "Link events to techniques in mapping packs" with `86db6de5` and `22d888eb`, and no other entry.
- AC-5: WHEN the check reads the repository as it is on `main`, THE SYSTEM SHALL pass.
- AC-6: THE SYSTEM SHALL calculate the same revision as `aidlc` for every requirement in `.aidlc/specs/`, and read entries as `aidlc` does: the differences in spaces, blank lines, letter case and bold text named under "What happens today" cause no failure.
- AC-7: The test runs with what `npm ci` installs. It starts no `aidlc` command, and needs no network and no Git history, because CI fetches only the newest commit.
- AC-8: WHILE an instance has no `requirements.md`, no spec delta, or only entries that add a requirement, THE SYSTEM SHALL pass the test for it.

## How the item's criteria are covered

| Item | Here |
|---|---|
| AC-1 | AC-1, AC-3, AC-6, AC-8 |
| AC-2 | AC-2 |
| AC-3 | AC-4, AC-5 |
| AC-4 | AC-7 |
| "What success looks like" | AC-1, AC-2 |

## Non-functional requirements

- **Security:** the product does not change. The test only reads files of the repository, and uses the name of a spec in a path only when it has the form `aidlc` allows: lower-case letters, digits and single hyphens.
- **Data safety:** the test writes nothing in the repository. Examples of faults are in memory or in a temporary folder.
- **Running time:** the check reads about a hundred small files and adds no noticeable time to `npm test`.
- **Compatibility:** the test gives the same result on macOS and on Linux, where CI runs. Files that are not instances, such as `.aidlc/state/.gitignore`, do not disturb it.
- **Accessibility:** no user interface changes. The message is plain text.

## Out of scope

- Changing `aidlc` or autopilot.
- Finding statements in the specs that are untrue.
- Every other reason why `aidlc` can refuse a delta, such as two changes that add a requirement with the same name. The item names only entries with a base.
- Running the tests of a pull request again when `main` changes.

## Risks

- **The test does not find every case.** When `main` changes after the last run of a pull request, nothing runs again. The item accepts this.
- **An outdated delta that reaches `main` fails the tests of other branches too**, until somebody corrects it. In the Okta case this would have lasted about two minutes. The message names the instance (AC-2), so nobody has to search for the cause.
- **`aidlc` could change how it calculates a revision.** The test would then report entries that are right. The design chooses a check that tells this apart from an outdated entry, for example with the revisions recorded in `.aidlc/specs/archive/`.

## Open decisions

Nothing open

## Spec delta

### ADDED continuous-checks: Fail when a spec delta is out of date

`npm test` fails when a piece of work that is not finished plans to modify or remove a requirement of a spec, and the text of that requirement is no longer the one the plan was written against. It names the piece of work, the requirement and both revisions. It also fails when the requirement is gone or the plan names no revision. It needs no `aidlc` command. A pull request is not tested again when `main` changes after its last run, so such a case shows only after the next merge of `main` or on `main` itself.
