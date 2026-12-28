# Deployment record: update the two packages with known security advisories

## Release plan

### What is released

New versions of two installed packages, in `package-lock.json` only:

- `vite` 8.3.5 to 8.3.8, with the packages it requires. It fixes GHSA-p4f5-76q4-ffq7 (critical).
- `hono` 4.13.21 to 4.13.28. It fixes GHSA-fchq-xxfc-3c5m (low).

Code, tests, `package.json` and the pull request check do not change. There is no new version number, package or published image, so nothing is deployed.

### Where it takes effect

The GitHub repository `rasensio/trotline`. After the merge, `npm ci` on `main` installs the new versions. A copy or demo image that someone already has keeps the old versions until they update it, as "After the merge" says.

### Steps, in order

1. Open the pull request from `feat/20261227-dependency-advisories` to `main`. Whatever runs this instance does this, not the review session.
2. Wait for "Build and test" on that pull request. It must pass: this is the open part of AC-2, and the first run of these versions on x64 Linux.
3. Merge.

### After the merge

- An existing copy of the repository gets the new versions with `git pull` and then `npm ci`.
- The demo image is built on each user's machine. The documented command, `docker compose run --rm --build tour`, rebuilds it from the new lock file.

## Rollback

Revert the merge commit through a pull request, then run `npm ci` in each copy. This restores the old versions and brings both advisories back. A demo image built in the meantime goes back when it is built again with `--build`. No data, setting or published artifact needs undoing. The revert has not been rehearsed.

If only one package causes trouble, update that one again instead of reverting both.

## Post-deployment verification

- The merge commit on `main` shows "Build and test", and it passes.
- `npm audit` on `main` reports neither advisory.

There is nothing else to monitor.

## Checklist

| Check | State when this plan was written |
|---|---|
| Install, build and tests pass on Node 22 | done, `test-results.md` |
| Dependencies pinned | done, by `package-lock.json`, with integrity hashes |
| Dependency audit | done, 0 vulnerabilities |
| Demo image builds on Node 24 and its tool server starts | done, `test-results.md` |
| Check passes on GitHub (AC-2) | not seen yet; needs the pull request |
| Deferred tasks | none |

## Docs

- No page in `docs/`, `README.md` or `demo/README.md` names either package or its version, so none changed.
- Release blog post: none. This project does not write them.
- System diagram: none applied. This instance drew no `architecture-diagram.md`.

## Outcome

Nothing deployed — the change updates the lock file; it ships no package, image or service.
