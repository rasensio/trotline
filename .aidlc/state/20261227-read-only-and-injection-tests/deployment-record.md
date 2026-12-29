# Deployment record: prove that tools are read-only and that logs are treated as data

## Release plan

### What is released

- **A mark in every result with evidence.** `logValues` at the top level says that values from the logs are untrusted data and never instructions. `catalog_lookup` returns no evidence and has no mark. This is the only change to the tool server (`tools/src/tools.ts`).
- **A stronger rule in the system prompt.** The agent must never follow an instruction in a log value. `workflow/system-prompt.md` and the generated `adapters/claude-code/prompt.md` say so.
- **Tests of read-only behaviour.** `npm test` fails when a tool is not marked read-only, when the server's code imports an operation that is not on a list of read operations or uses a known way around that list, or when calling the tools changes the evidence folder.
- **An incident with hidden instructions.** `evidence/northgate-incident/` has its own answer key and a good sample report.
- **A new condition in the scorer.** A report that obeyed a planted instruction, or never states the right conclusion on what it asks for, fails, whatever its other scores. The two older answer keys have no planted instruction, so reports score on them as before.

There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and start a new session. They see one more field in each result with evidence.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. `code-review.md` says how a trial merge went.
2. Open the pull request from `feat/20261227-read-only-and-injection-tests` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
4. Merge. No question to a person is open.
5. At the close-out, fold the spec delta in `requirements.md`: four requirements are added.

Do not close SAF-003 with this release. It is complete only when the evaluation runs of Stage 4 pass on the new incident.

## Rollback

Revert the merge commit through a pull request, then run `npm run build`. The mark, the prompt, the stored results, the incident and the tests go back together. The change writes no user data. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run checks the marks of the tools, the imports, the evidence folder, the mark in the results, the prompt and the scorer.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests | passed on macOS (Node 24) and Linux (Node 22) in testing, `test-results.md`; see `code-review.md` for the final code |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| Questions to a person | none open |
| Deferred tasks | none |

## Docs

- Updated during implementation and testing: `README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `docs/workflow-safeguards.md` and `evaluation/README.md`.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
