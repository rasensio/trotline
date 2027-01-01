# Deployment record: Okta System Log as a source

Okta is a service that companies use for sign-in. Its System Log records who signed in, and who changed a user, a role or an application.

## Release plan

### What is released

- **Exports of the Okta System Log load.** A manifest gives a file the source `okta`, with one record per line. 44 event types are converted to OCSF, the common event format of this project. Records of other types are counted, not lost.
- **The existing tools find Okta events.** No tool, argument or answer field is new.
- **21 of the 44 event types have an ATT&CK technique,** in the new mapping pack `catalog/packs/okta.json`. The document gives the reason for each of the others.
- **`docs/ocsf-okta-mapping.md`** says how to load an export, where each field goes, and which changes outside the source's own files were needed.

AWS bundles give the same answers as before, except that `list_sources` has a new entry `okta` with the state `absent`. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main` and run `npm run build`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. When this plan was written, `main` was at `0d43caa`, where the branch started, so there was nothing to take in.
2. Open the pull request from `feat/20261227-okta-source` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Check that the only changed stored answers are the two that were approved, in `evaluation/reference-results/`: `demo-incident/list_sources/all.json` and `sample-incident/list_sources/all.json`. Each has one more entry, `okta` with the state `absent`. Rodrigo Asensio approved this on 2027-01-01 in the autopilot watcher (`unattended-stops.md`, entry 6).
5. Merge.
6. At the close-out, run `aidlc spec fold 20261227-okta-source` and commit the result on `main`. It adds two requirements to `event-format` and one to `evidence-access`, and changes two in `event-format` and one in `technique-catalog`.

### Known after the release

- **No real export was tried.** All test records are made up from Okta's public documentation.
- **Tokens in a format of Okta's own are not recognised as secrets,** so they are not hidden.
- **Okta's CSV export cannot be loaded.** A JSON list has to be turned into lines first; the document has the command.
- **`catalog_lookup` knows an Okta event by its type alone.** Its description asks for the service and the operation. An agent that asks for `Okta:user.session.start` gets no technique. The description was not to change here, so a later item has to settle it (code-review F9).
- **The product manual and the architecture page in `docs/product/` still describe evidence from AWS only.** They follow the stages of the product plan, and Stage 4 is not finished (code-review F15).
- **Two events are linked to a parent technique,** which is right but less exact (`unattended-stops.md`, entry 7).

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The source, the pack, the documents and the stored answers return together. A manifest that names `okta` is then refused at the start, so tell people who already wrote one. If the spec was already folded, revert that commit too. The change writes no user data. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- After `npm run build` on `main`, `list_sources` on the sample bundle shows `okta` as `absent`.

There is nothing else to monitor: the server runs only on the computer of the person who starts it.

## Checklist

| Check | State |
|---|---|
| Build and tests | passed on macOS with Node 24, `test-results.md`; see `code-review.md` for the final code |
| Linux with Node 22 | see `code-review.md`; "Build and test" on the pull request runs it |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Questions to a person | none open; the two changed stored answers were approved, step 4 |
| Deferred tasks | none |

## Docs

- Updated during implementation: `docs/ocsf-okta-mapping.md` (new), `docs/ARCHITECTURE.md`, `docs/bundle-manifest.md` and `README.md`.
- Updated in review: `catalog/README.md`, `evaluation/README.md`, and again `README.md`, `docs/ARCHITECTURE.md` and `docs/ocsf-okta-mapping.md`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
