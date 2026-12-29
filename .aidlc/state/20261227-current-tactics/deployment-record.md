# Deployment record: use the current ATT&CK tactics everywhere

## Release plan

### What is released

- **The prompt and the coverage format list the 15 current tactics.** Stealth and Defense Impairment replace Defense Evasion. The prompt also gains Command and Control, which it lacked.
- **21 AWS entries of the catalog have their current tactic.** `catalog_lookup` lists 3 of the AWS-only techniques under Stealth and 3 under Defense Impairment, where it had all 6 under `TA0005`.
- **The three answer keys and the two good sample reports** expect Defense Impairment with `T1685.002`, in place of Defense Evasion with the revoked `T1562.008`.
- **A check in `npm test`.** It fails when the prompt, a report format, an AWS entry of the catalog or an answer key names a tactic that is not current.

No code of the server or the scorer changes. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and start a new session.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`, which has one newer commit with lifecycle records only. A trial merge on 2026-12-29 had no conflicts. Run `npm test` again afterwards.
2. Open the pull request from `feat/20261227-current-tactics` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is also the first run of this change on Linux with Node 22.
4. Merge. No question to a person is open.
5. At the close-out, run `aidlc spec fold 20261227-current-tactics` and commit the result on `main`. It adds one requirement to `technique-catalog` and one to `evaluation`.

### Known after the release

- **A report with the old names loses points.** The old version of the good sample report would get 99 with the new key, and still pass. This is intended.
- **No run with a model was made.** No test shows how an agent uses the longer list of tactics.
- **Other tactics in `ttc.json` are those of its snapshot,** such as Impact for `T1578`. The lookup shows the official tactics for these.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The prompt, the catalog, the keys and the sample reports return together, so they still agree with each other. If the spec was already folded, revert that commit too. The change writes no user data. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- After `npm run build` on `main`, `npm run catalog:list` shows `T1562.A001` under Defense Impairment and `T1070.A001` under Stealth.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests | passed on macOS with Node 24, `test-results.md`; see `code-review.md` for the final code |
| Linux with Node 22 | not run; "Build and test" on the pull request does it |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Questions to a person | none open |
| Deferred tasks | none |

## Docs

- Updated during implementation: `catalog/README.md`, `docs/ARCHITECTURE.md`, `docs/workflow-safeguards.md` and `evidence/sample-incident/README.md`.
- Checked in review, no change needed: `README.md`, `docs/product/architecture.html` and `docs/product/manual.html`. The PRD describes the state before this work and stays as it is.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
