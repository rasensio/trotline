# Deployment record: suggest mapping pack entries from Sigma rules

## Release plan

### What is released

- **A new command, `npm run catalog:suggest`.** It reads Sigma rule files that the user already has, and writes suggested links from AWS CloudTrail events to ATT&CK techniques into a new file. Each link keeps its rule, author and licence. The command lists what it skipped, with the reason.
- **Suggestions have no effect until a person reviewed them.** The catalog leaves out every link from a Sigma rule that is not marked `"reviewed": true`.
- **More checks of the packs in `npm test`.** It fails when a reviewed link has no reason or has lost its rules, when two packs have the same link, and when Sigma content has no licence or no notice in `NOTICE`.
- **One new development package, `yaml` 2.9.1.** Only the new command uses it. The tool server does not load it.

The repository gets no Sigma rules and no links from them. Every lookup answers as before. There is no new version number, published package or image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm ci` for the new package, and run `npm run build`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. **Get the owner's answer about the package `yaml`.** The question is in `design-questions.md`, and ADR-0001 in `.aidlc/decisions/decision-register.md` is Proposed. The pull request can be opened before the answer, but not merged. If the answer is no, the command has to be changed or removed first.
2. **Bring the branch up to date with `main`.** There is one conflict, in the comment at the top of `tools/src/__tests__/mapping-packs.test.ts`. Both sides added criteria to the same list: keep the lines of this branch and add `20261227-current-tactics/AC-13`. Then run `npm test` again.
3. Open the pull request from `feat/20261227-sigma-import` to `main`.
4. Wait for "Build and test" on the pull request. It must pass. It is also the first run of this change on Linux with Node 22.
5. Merge, when step 1 is answered with yes.
6. At the close-out, run `aidlc spec fold 20261227-sigma-import` and commit the result on `main`. It changes two requirements of `technique-catalog` and adds one.

**Step 2 was tried** on 2026-12-29 in a temporary copy, with `main` at `efc2ed3`. After the conflict was resolved this way, the build and all 3,327 tests passed. That copy had the code of this branch at `4267178`.

### Known after the release

- **Many suggestions are poor.** Sigma tags describe what a rule detects, not what a single event means. `catalog/README.md` says how to review them.
- **The mark does not prove a review.** The tests only require a written reason.
- **Only rules for AWS CloudTrail give suggestions,** and only those with exact event names.
- **The check of the notice knows only the Detection Rule License 1.1.** Rules under another licence need a change of the check first.

## Rollback

Revert the merge commit through a pull request, then run `npm ci` and `npm run build`. The command, the checks and the package go away together. If the spec was already folded, revert that commit too.

If somebody added a pack with links from Sigma rules in the meantime, remove it from `catalog/packs.ts` before the revert. The old code does not know the mark, so it would use links that nobody reviewed. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- After `npm ci` and `npm run build` on `main`, `npm run catalog:suggest -- tools/src/__tests__/fixtures/sigma --out <new file>` reads the made-up rules of the tests and writes 4 entries, each with `"reviewed": false`. Delete the file afterwards.
- `npm run catalog:list -- --event cloudtrail:StopLogging` still gives `T1685.002`.

There is nothing else to monitor: the command and the server run only on the user's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests | passed on macOS with Node 24, `test-results.md`; see `code-review.md` for the final code |
| Linux with Node 22 | not run; "Build and test" on the pull request does it |
| Dependencies pinned | done; `yaml` has an exact version, and `package-lock.json` holds the rest |
| Dependency audit | 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Questions to a person | **one open:** the package `yaml`, ADR-0001 |
| Deferred tasks | none |

## Docs

- Updated during implementation: `catalog/README.md`, `README.md` and `docs/ARCHITECTURE.md`.
- Checked in review, no change needed: `docs/product/architecture.html` and `docs/product/manual.html`. Neither describes mapping packs or the catalog commands. The PRD already asks for this import and stays as it is.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
