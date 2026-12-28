# Deployment record: record reference results for the AWS evidence

## Release plan

### What is released

- 199 stored tool answers in `evaluation/reference-results/`, and the test that compares them with today's answers.
- One new command, `npm run reference:update`, which rewrites the stored answers.
- Two corrections in `docs/ARCHITECTURE.md`, and a "Reference results" section in `evaluation/README.md`.

The tools, the catalog, the evidence and the lock file do not change. There is no new version, package or image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. Once merged, the existing "Build and test" check compares the answers on every pull request and every push to `main`.

### Steps, in order

1. Open the pull request from `feat/20261227-aws-reference-results` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on that pull request. It must pass.
3. Merge before any Stage 1 work that changes `tools/src/`. The stored answers must describe the behaviour from before that work.

## Rollback

Revert the merge commit through a pull request. That removes the stored answers, their test and the command together, and restores the old text of the two documents. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

If later work already relies on the stored answers, reverting removes its protection against unnoticed changes.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- In a clean checkout of `main`, after `npm ci`, `npm run reference:update` leaves `git status` empty.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and all 158 tests pass on macOS, Node 24 | done, `test-results.md`, "After the review" |
| Build and tests pass on Linux, Node 22 | done for 133 tests, `code-complete.md`; the 25 added later are covered by the pull request check |
| Check passes on GitHub | not seen yet; needs the pull request |
| Dependencies pinned | done, by `package-lock.json`, unchanged |
| Dependency audit | two advisories, `vite` (critical) and `hono` (low), both already on `main` and in its roadmap inbox; not fixed here because updating packages is outside this item |
| Deferred tasks | none |

## Docs

- `docs/ARCHITECTURE.md`: the tool count and the flow-log description, corrected during implementation.
- `evaluation/README.md`: what the reference results are and when to rewrite them, added during implementation.
- Known and left alone, as outside the roadmap item: `workflow/README.md:71` says flow logs are not read, and `adapters/kiro-crew/IMPORT.md:230` and `:241` say five tools.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change adds stored test results, a test, a maintainer command and documentation; it ships no package, image or service.
