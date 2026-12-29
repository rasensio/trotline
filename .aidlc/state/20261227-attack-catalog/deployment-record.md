# Deployment record: build the technique catalog from official ATT&CK data

## Release plan

### What is released

- **The official techniques.** `catalog/attack.json` holds the 706 active techniques of ATT&CK Enterprise 20.2, its 149 revoked IDs with their replacements and its 12 deprecated IDs.
- **Current IDs in the answers.** `catalog_lookup` and `npm run catalog:list` turn a revoked ID into the current one and say so: `T1562.008` gives `T1685.002`. A deprecated or unknown ID gets a note instead of an empty answer.
- **A short answer for a tactic.** It lists the ID and name of each technique. Before, it returned whole entries.
- **One command to rebuild the catalog,** `npm run catalog:update`. It checks the download against a recorded checksum. Only a maintainer runs it, and the server cannot start it.
- **MITRE's licence** in `catalog/ATTACK-LICENSE.txt`, and a `NOTICE` that names each file with MITRE's material.

The AWS event links and the detection and mitigation guidance in `catalog/ttc.json` are unchanged. One text is no longer in the answers: a technique of ATT&CK now has the official description, and the longer AWS description stays in `ttc.json` only. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and start a new session. They do not need to run `catalog:update`: the built catalog is in the repository.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which has moved since the branch started. A trial merge on 2026-12-29 had no conflicts. Run `npm test` again afterwards.
2. Open the pull request from `feat/20261227-attack-catalog` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261227-attack-catalog` and commit the result on `main`. It adds five requirements to `technique-catalog`.

### Known until the next items

The answer keys still expect `T1562.008` and Defense Evasion, while a lookup now says `T1685.002` and Defense Impairment. A report that uses only the new names can lose points until `20261227-current-tactics` is done. The sample reports score as before.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The old lookup, the stored results and the documents come back together, and `catalog/attack.json` is gone. If the spec was already folded, revert that commit too. The change writes no user data. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit. It checks the numbers in the catalog, every ID, event and tactic, the licence and the stored results.
- After `npm run build` on `main`, `npm run catalog:list -- --id T1562.008` prints `T1685.002` and says that the ID changed.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests | passed on macOS (Node 24) and Linux (Node 22) in testing, `test-results.md`; see `code-review.md` for the final code |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| "Build and test" on GitHub | not seen yet; needs the pull request |
| Questions to a person | none open |
| Deferred tasks | none |

## Docs

- Updated during implementation: `catalog/README.md`, `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `workflow/README.md` and `NOTICE`.
- Updated in review: `docs/product/architecture.html`, whose picture of today still said "85 techniques". After the first review pass also `catalog/README.md`, `docs/ARCHITECTURE.md` and `evaluation/README.md`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
