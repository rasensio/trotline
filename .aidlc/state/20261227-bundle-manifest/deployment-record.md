# Deployment record: a manifest for bundles, and OCSF files

## Release plan

### What is released

- **A bundle can list its own files.** A `bundle-manifest.json` in the folder names each file, its source and its scope. Files can then have any name, be in subfolders, and be several for one source.
- **Files with OCSF 1.10.0 events load as they are,** whichever product wrote them. All tools that read events or findings find them.
- **Gaps are named.** A listed file that is missing, a file with a fixed name that is not listed, and an OCSF file that is refused are all reported. A wrong manifest, or a path that leads out of the folder, stops the start with a message.
- **The Claude Code start script** accepts a bundle with a manifest and no CloudTrail file.
- **The system prompt has new rules** for these gaps and for scopes that a manifest states.

A bundle without a manifest gives the same answers as before, except that `list_sources` has a new entry `ocsf` with the state `absent`. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main` and run `npm run build`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which has the merged `20261227-neutral-scorer`. A trial merge with `main` at `e36d65a` had no conflict (`code-review.md`). Run `npm run build` and `npm test` again afterwards.
2. Open the pull request from `feat/20261227-bundle-manifest` to `main`.
3. Wait for "Build and test" on the pull request. It must pass.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261227-bundle-manifest` and commit the result on `main`. It adds two requirements to `evidence-access`, changes five there, and changes one in `agent-instructions`.

### Known after the release

- **OCSF events are not checked against the full schema.** A mistake in an export shows as a gap. `docs/bundle-manifest.md` says so.
- **Only OCSF 1.10.0 is accepted.** One event of another version refuses its whole file.
- **No export of a real product was tried.** The OCSF files in the tests are invented.
- **No test shows that a model follows the new rules of the prompt** (SG-190 to SG-195 in `docs/workflow-safeguards.md`).
- **Account IDs that an OCSF event writes as numbers of 16 digits or more are rounded,** so two of them could look like one scope. OCSF defines these IDs as text.
- **A manifest with several hundred files can make the answer of `list_sources` too long for Claude Code.** `test-results.md` has the sizes.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The server, the start script, the prompt and the documents return together. A bundle that has a manifest then loads only its files with fixed names, and the start script refuses it when it has no `cloudtrail-mgmt.jsonl`. The older server does not read the manifest and does not say so, so tell people who already wrote one. If the spec was already folded, revert that commit too. The change writes no user data. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- After `npm run build` on `main`, `./adapters/claude-code/start.sh --bundle tools/src/__tests__/fixtures/mixed-bundle` starts a session, and `list_sources` shows `cloudTrail` with 2 events and `ocsf` with 10.

There is nothing else to monitor: the server runs only on the computer of the person who starts it.

## Checklist

| Check | State |
|---|---|
| Build and tests | passed on macOS with Node 24, `test-results.md`; see `code-review.md` for the final code |
| Linux with Node 22 | passed on the final code, merged with `main`, `code-review.md`; "Build and test" on the pull request repeats it |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Questions to a person | none open |
| Deferred tasks | none |

## Docs

- Updated during implementation: `docs/bundle-manifest.md` (new), `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `docs/workflow-safeguards.md`, `workflow/README.md`, `adapters/claude-code/README.md` and `evaluation/README.md`.
- Checked in review: no other page describes this topic.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
