# Deployment record: read the guidance on changing a feature at the start of each phase

## Release plan

### What is released

- **Guidance index:** the entry of `.aidlc/guidance/removing-a-feature.md` ("the page") in `.aidlc/guidance/index.yaml` loses `on_demand: true`. The always-read rule then tells an agent to read the page when it enters any phase.
- **Test:** `tools/src/__tests__/guidance.test.ts` expects the entry without `on_demand`, and `mermaid-diagrams.md` still with it.
- **Knowledge entries:** `feature-removal-guidance` says that every phase reads the page. `guidance-read-on-entry` is new and records the decision.

The page itself and the tool do not change. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Agents get the new index when their branch has this change from `main`. People who only use the tool have nothing to do.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`.
2. Open the pull request from `feat/20261229-read-change-guidance-early` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It is the first run of this change on Linux with Node 22.
4. Merge. No question to a person is open.

### Known after the release

- **Each phase reads 2,700 bytes more,** also when no feature changes. The roadmap item accepts this.
- **Reading the page does not mean following it.** The review phase still checks the result.

## Rollback

Revert the merge commit through a pull request. The index, the test and the knowledge entries go back together, and the page is on-demand again. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- On `main`, the entry of `removing-a-feature.md` in `.aidlc/guidance/index.yaml` has only `file` and `name`.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests, macOS, Node 24.15 | pass, 3,527 tests, `test-results.md` |
| Linux, Node 22 | not run; "Build and test" on the pull request runs it |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities, `test-results.md` |
| Code review, security included | see `code-review.md` |
| Deferred tasks | none in `tasks.md` |

## Docs

- `docs/`, `README.md` and `AGENTS.md`: none applied. None of them describes the page or says when it is read.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is one line of a guidance index, its test and two knowledge entries; it ships no package, image or service.
