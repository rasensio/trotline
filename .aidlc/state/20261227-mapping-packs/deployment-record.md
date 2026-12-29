# Deployment record: move event-to-technique links into mapping packs

## Release plan

### What is released

- **A mapping pack per source.** The 138 links from AWS events to techniques move out of `catalog/ttc.json` into `catalog/packs/aws.json`. Each link has a reason and a reference. A new source needs its own pack and one line in `catalog/packs.ts`.
- **"No mapping" is said out loud.** When no pack links an event, `catalog_lookup` and `npm run catalog:list` answer with `noMapping`. It says that this does not mean harmless. Before, the list was empty and nothing explained it.
- **A label for the 32 techniques that are not in ATT&CK.** They have the field `extension` in every kind of answer.
- **A check of every pack in `npm test`.** It fails when a link names an unknown, revoked or deprecated technique, lacks a part, or is there twice.

The linked events give the same techniques in the same order as before. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and start a new session.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which has moved since the branch started. A trial merge on 2026-12-29 had no conflicts. Run `npm test` again afterwards.
2. Open the pull request from `feat/20261227-mapping-packs` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261227-mapping-packs` and commit the result on `main`. It changes one requirement of `technique-catalog` and adds three.

### Known until the next items

- Only AWS has a pack. Okta follows with `20261227-okta-source`.
- Many ordinary events have no mapping, such as `iam:AttachUserPolicy` in the sample incident. This change adds no AWS links.
- The answer keys still expect `T1562.008` and Defense Evasion until `20261227-current-tactics` is done. The sample reports score as before.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The links return to `catalog/ttc.json`, and the lookup, the stored results and the documents come back with them. If the spec was already folded, revert that commit too. The change writes no user data. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit. It compares every link with the stored copy of the old ones and checks every pack.
- After `npm run build` on `main`, `npm run catalog:list -- --event iam:AttachUserPolicy` says that there is no mapping and that this does not mean harmless.
- `npm run catalog:list -- --event cloudtrail:StopLogging` gives `T1685.002`.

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
- Updated in review: `catalog/README.md`, on how to write the source of a link.
- Checked in review, no change needed: `docs/product/architecture.html` and `docs/product/manual.html`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
