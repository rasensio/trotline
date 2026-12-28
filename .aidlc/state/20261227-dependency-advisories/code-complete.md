# Code complete: update the two packages with known security advisories

## What changed

| Task | Result | Criteria |
|---|---|---|
| T1 | `package-lock.json` updated, commit `fc31704` | AC-1, AC-3 |
| T2 | Install, build and tests run on Node 22; no file changed | AC-2 |

`vite` moved from 8.3.5 to 8.3.8 and `hono` from 4.13.21 to 4.13.28. The lock file holds one copy of each. Code, tests, `package.json` and the pull request check did not change.

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `.aidlc/config.yaml` does not set `task_agents`. No separate agent reviewed the tasks.

## What was checked

**Lock file, on this machine (Node 24.15.0, npm 12.2.2):**

- The changed packages are those listed in `design.md`: 19 updated, 6 new, none removed. Commit `fc31704` also moved `@rolldown/pluginutils` to 1.1.2; review put it back to 1.0.1 (code-review F9).
- Each changed entry has an `https://registry.npmjs.org/` address and a SHA-512 integrity hash.
- `npm audit` found 0 vulnerabilities, so it reports neither advisory.
- `git diff main -- package.json` prints nothing.

**Node 22, on the files of commit `fc31704`:** run in a new `node:22-bookworm-slim` container (Node 22.24.0, npm 10.9.9). Each exit code was read directly.

| Command | Exit code | Result |
|---|---|---|
| `npm ci` | 0 | 173 packages installed |
| `npm run build` | 0 | no errors |
| `npm test` | 0 | 9 test files, 158 tests passed |
| `npm audit` | 0 | 0 vulnerabilities |

## Not shown yet

The pull request check, part of AC-2, runs only once the pull request is open. This run may not open one.

## Cross-check

`aidlc cross-check` found no gaps between `requirements.md`, `design.md` and `tasks.md`.
