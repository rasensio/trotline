# Deployment record: a tested way to run the checks without a network

## Release plan

### What is released

**`AGENTS.md` has a new section, "Run the checks without a network".** Its code block, for macOS, first tries a connection to an address. Only if the rules refuse it does the block run `npm run build` and `npm test` under the same rules. The section says how to read the result and what the rules do not stop: names can still be looked up, and a local program that passes traffic on, such as a proxy, can still be reached.

Nothing else changes outside `.aidlc/`. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`, for maintainers and agents who have pulled `main`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. When this plan was written, the branch had every commit of `origin/main`.
2. Open the pull request from `feat/20261229-network-block-for-checks` to `main`.
3. Wait for "Build and test" on the pull request. It must pass. It runs on Linux, so it does not run the new code block.
4. Merge, once a person has answered question 1 in `requirements-questions.md`: should the block also stop name lookups? The four rules of the roadmap item were built, and they do not. Autopilot does not merge before the answer.

If the answer is to block lookups too, the last rule and the point about lookups go, AC-1 and AC-5 are amended, and testing and review run again before the merge.

There is no spec change to fold.

## Rollback

Revert the merge commit through a pull request. Only instructions go away: no data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- "Build and test" passes on the merge commit.
- `AGENTS.md` on `main` has the section "Run the checks without a network".

There is nothing else to monitor. The code block checks the rules each time it is used. If it prints `CONNECTED`, the rules no longer work on that version of macOS.

## Checklist

| Check | State when this plan was written |
|---|---|
| The code block as written in `AGENTS.md`, macOS 27.2.1, Node 24.15.0 | `EPERM`, then the build and 4,027 tests in 114 files pass, in `bash` and pasted into `zsh`, on `2d24289` |
| The same with the rules known to be open | `CONNECTED`, and the checks do not start |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| "Build and test" on GitHub | not run; needs the pull request |
| Questions to a person | one open, question 1 |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated: `AGENTS.md`, during implementation. It is the change itself.
- Checked in review, no change needed: `CONTRIBUTING.md`, `README.md` and `docs/` do not say how to run the checks without a network.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is a section of a guide; it ships no package, image or service.
