# Deployment record: a tested way to run the checks without a network

## Release plan

### What is released

**`AGENTS.md` has a new section, "Run the checks without a network".** Its code block, for macOS, first tries a connection to an address. Only if the rules refuse it does the block run `npm run build` and `npm test` under the same rules. The section says how to read the result and what to expect under the rules: looking up a name fails, a local socket file cannot be reached, and a local program that passes traffic on, such as a proxy, still can.

Nothing else changes outside `.aidlc/`. There is no new dependency, version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`, for maintainers and agents who have pulled `main`.

### Steps, in order

Whatever runs this instance does these, not the review session.

1. Bring the branch up to date with `main`. When this plan was written, `origin/main` had 231 commits that the branch does not have, one of them in `AGENTS.md`. A trial merge with `git merge-tree` found no conflict.
2. Run the code block of `AGENTS.md` once more on macOS after that merge, because newer tests have not run under these rules. It must print `EPERM` and exit with 0. If a test fails under the rules, for example because it looks up a name or uses a local socket file, stop: do not open the pull request, and report the test.
3. Open the pull request from `feat/20261229-network-block-for-checks` to `main`.
4. Wait for "Build and test" on the pull request. It must pass. It runs on Linux, so it does not run the new code block.
5. Merge. No question to a person is open: Rodrigo answered question 1 in `requirements-questions.md` on 2027-01-01, and amendment 1 builds the answer.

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
| The code block as written in `AGENTS.md`, macOS 27.2.1, Node 24.15.0 | `EPERM`, then the build and 4,027 tests in 114 files pass, in a file run by `zsh` and by `bash`, and pasted into `zsh`, on `e9143a2`, before the merge with `main` |
| The same with the rules known to be open | `CONNECTED`, and the checks do not start |
| Dependencies | unchanged and pinned by `package-lock.json`; `npm audit` reports 0 vulnerabilities |
| Code review, security included | see `code-review.md` |
| "Build and test" on GitHub | not run; needs the pull request |
| Questions to a person | none open; question 1 is answered |
| Deferred tasks | none in `tasks.md` |

## Docs

- Updated: `AGENTS.md`, during implementation and again for amendment 1. It is the change itself.
- Checked in review, no change needed: `CONTRIBUTING.md`, `README.md` and `docs/` do not say how to run the checks without a network.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is a section of a guide; it ships no package, image or service.
