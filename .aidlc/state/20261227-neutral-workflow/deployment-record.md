# Deployment record: an investigation workflow without vendor wording

## Release plan

### What is released

- **A core workflow that names no vendor.** The system prompt, the communication guidelines, the report formats and the preamble of the Claude Code adapter fit any source. `workflow/schemas/ttc-coverage.md` is now `technique-coverage.md`.
- **A coverage report in Phase 1.** The prompt asks the agent to call `list_sources` first, and to report every source and every gap. The final assessment lists these gaps too.
- **AWS advice in a file of its own**, `workflow/guidance/aws.md`. `list_sources` returns it in the new field `guidance`, only when the evidence has an AWS source that is available or failed to load.
- **A list of every safeguard**, `docs/workflow-safeguards.md`, with tests that fail when the words of one are lost.

There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they pull `main`, run `npm run build` and restart the server. Evidence files and settings stay as they are.

People who update will notice these differences:

- **Phase 1 starts with a list of sources and gaps**, also when the agent still has to ask for the scope.
- **The answer of `list_sources` is longer** for AWS evidence, because it has the advice. The nine other tools answer as before.
- **A prompt of your own that names `schemas/ttc-coverage.md`** has to use the new name.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. At the last check in review, `main` was at `161bcd8`. A trial merge had no conflict, and the build and all 2,638 tests passed on the merged code (macOS, Node 24).
2. Open the pull request from `feat/20261227-neutral-workflow` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on GitHub.
4. Merge. No question to a person is open.
5. At the close-out, fold the spec delta in `requirements.md`: four requirements are added and one is modified.

If a later merge fails the test that the generated prompt is up to date, run `adapters/claude-code/compose-prompt.sh` and commit the result.

## Rollback

Revert the merge commit through a pull request, then run `npm run clean` and `npm run build` in each copy and restart the server. That restores the old prompt and the old answer of `list_sources` together. The change writes no data and alters no evidence file, so nothing else needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes. That run includes the checks of vendor names, safeguards, guidance and stored answers.

There is nothing else to monitor: the server runs only on the analyst's own machine.

## Checklist

| Check | State |
|---|---|
| Build and tests on macOS (Node 24) and Linux (Node 22) | passed in testing, `test-results.md`; see `code-review.md` for the final code |
| Docker image | built in testing; `list_sources` returns the guidance in it |
| Dependencies pinned | done, by `package-lock.json`; unchanged here |
| Dependency audit | 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| Check passes on GitHub | not seen yet; needs the pull request |
| A real session with the new prompt | two runs of Phase 1 only, in testing. No run shows Phase 2 or later |
| Whether the agent investigates as well as before | not measured. The published runs of Stage 4 measure it |
| Questions to a person | none open |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated during implementation: `README.md`, `AGENTS.md`, `workflow/README.md`, `docs/ARCHITECTURE.md`, `docs/ocsf-aws-mapping.md`, `docs/product/manual.html` and `adapters/claude-code/README.md`. New: `docs/workflow-safeguards.md`.
- Changed again in review: `docs/workflow-safeguards.md` also lists the safeguards that this change adds, and `workflow/system-prompt.md` and the generated prompt got the corrections of code-review F2 and F4.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change ships no package, image or service; people get it by pulling `main`.
