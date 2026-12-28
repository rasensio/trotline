# Deployment record: stop the server launcher from running shell code in USER

## Release plan

### What is released

- `bin/sec-tools-server.sh` no longer uses `eval`. When a host starts it without a usable `HOME`, it asks the system's account database for the home folder: `getent` where that command exists, otherwise `id -P` on macOS. The content of `USER` is never executed.
- On Linux, a `USER` value that is not an account name no longer stops the launcher. It warns and starts the server, as it already did on macOS.
- Some values that are not account names, such as a numeric user ID on Linux or `Shared` on macOS, gave a folder before. They now give the warning.
- New launcher tests cover all of this.

There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. People get the change when they update their copy. The launcher is a script, so it needs no rebuild; a server that is already running is not affected until its next start.

### Steps, in order

1. Open the pull request from `feat/20261228-launcher-eval` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on the pull request. It must pass. It runs the `getent` lookup on Linux; the macOS lookup is tested only on the development machine.
3. Merge.

No step needs a person.

## Rollback

Revert the merge commit through a pull request. That brings the `eval` back, so prefer a fix when only one lookup is wrong. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- `bin/sec-tools-server.sh` on `main` contains no `eval`.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Build and tests on macOS (Node 24) | done, `test-results.md` |
| Build and tests on Linux (Node 22, Debian container) | done, `test-results.md` |
| Launcher tests on Alpine Linux | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`; none changed |
| Dependency audit | done, 0 vulnerabilities, `test-results.md` |
| Code review | see `code-review.md` |
| "Build and test" on GitHub | not run; needs the pull request |
| Deferred tasks | none |

## Docs

- No page changed. `README.md`, "Connect to an MCP host", says that the launcher restores `HOME`, and that is still correct. No page in `docs/` describes the launcher.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change is a script and tests in the repository; it ships no package, image or service.
