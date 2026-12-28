# Design: update the two packages with known security advisories

Source: `requirements.md`. The **lock file** is `package-lock.json`: it records the exact version of every installed package.

## Summary

Only the lock file changes. `vite` moves from 8.3.5 to 8.3.8 and `hono` from 4.13.21 to 4.13.28, with the packages the new `vite` requires. `package.json`, the code, the tests and the pull request check stay as they are.

This change, with `@rolldown/pluginutils` still at 1.1.2, was tried on 2026-12-28 on a copy outside the repository. On Node 22.24.0 in a container, `npm ci` and `npm run build` succeeded, all 158 tests passed, and `npm audit` found nothing. Implementation and testing must still repeat this on the branch.

## Existing code this builds on

| What exists | How it is used |
|---|---|
| `vite` entry, `package-lock.json:2694` | Updated. `vitest` accepts any 8.x version, so no range changes |
| `hono` entry, `package-lock.json:1640` | Updated. The override `^4.13.16` in `package.json:42` allows the new version |
| `.github/workflows/ci.yml` | Already runs the install, build and tests on Node 22. Unchanged |
| `evaluation/__tests__/reference-results.test.ts` | Already compares what an MCP client receives with stored answers, so it would show a change in tool output |

No new component, interface or test is needed. An audit in the pull request check is out of scope.

## The change

### Versions (AC-1)

| Package | From | To | Fixed since |
|---|---|---|---|
| `vite` | 8.3.5 | 8.3.8 | 8.3.7 |
| `hono` | 4.13.21 | 4.13.28 | 4.13.26 |

The lock file holds one copy of each. These entries change with `vite`:

- `rolldown`, its bundler, and the `@rolldown/binding-*` packages: 1.2.15 to 1.2.19.
- `@oxc-project/types`: 0.155.0 to 0.156.0.
- Six new entries, for a WebAssembly build of `rolldown`: `@rolldown/binding-wasm32-wasi`, `@emnapi/core`, `@emnapi/runtime`, `@emnapi/wasi-threads`, `@napi-rs/wasm-runtime` and `@tybys/wasm-util`.

`@rolldown/pluginutils` stays at 1.0.1. The commands below move it to 1.1.2, but `rolldown` accepts 1.0.1, so `requirements.md` puts that update out of scope. Its entry is put back to the one on `main` (code-review F3 and F9).

Any other changed package is unexpected and must be explained before the commit.

### Commands (AC-1, AC-3)

Run in the repository root, with a clean `package.json`:

```sh
npm install --package-lock-only --save-dev vite@8.3.8   # adds vite to package.json for now
git restore package.json                                # takes that addition out again
npm install --package-lock-only                         # matches the lock file to package.json
npm update hono --package-lock-only
```

The first command is a detour: `npm update vite` would go to the newest 8.x version. After the third, the lock file keeps 8.3.8, because it is already there and the range allows it. The newest 4.x `hono` was 4.13.28 on 2026-12-28. If the last command picks a later 4.x version, keep it if the checks pass, and record it.

### Interfaces and data flow

No interface or data flow changes. `npm ci` reads the lock file, downloads each package from the npm registry and checks it against its integrity hash.

## Checks

| Criterion | Check |
|---|---|
| AC-1 | Every `vite` and `hono` entry in the lock file is at a fixed version. Each changed entry has an `https://registry.npmjs.org/` address and an integrity hash. `npm audit` reports neither advisory |
| AC-2 | On Node 22: `npm ci`, `npm run build` and `npm test` each exit with 0. The pull request check is green |
| AC-3 | `git diff main -- package.json` prints nothing |

**Node 22 on this machine:** use the container image `node:22-bookworm-slim`, which is already here. Copy the committed files into the container and run there, so that Linux packages never land in this folder's `node_modules`. Check each command's own exit code; piping the output through `tail` hides a failure.

**Pull request check:** it runs only after the pull request is open. Until then, `test-results.md` says that part of AC-2 is waiting.

## Design decisions

### 1. `vite` 8.3.8, not 8.4.6

8.3.8 is the last fix release of the version line already in use, and has been out since 2026-11-11. `npm audit fix` would pick 8.4.6, released four days ago, with `rolldown` 1.6.0, released five days ago. Both passed the same trial, so this is about caution: the smaller step brings no new features and has had more time for problems to surface. Vite's release policy still gives the previous minor line security patches.

- **8.3.7**, the first fixed version: rejected, because 8.3.8 adds only small fixes to it.
- **8.4.6**: rejected for now. A later update can take it without changing `package.json`.

### 2. `hono` 4.13.28, not 4.13.26

4.13.26 already fixes the advisory in scope. 4.13.27 and 4.13.28 are security releases too, and fix further problems in the same package. This project uses none of the affected parts, but stopping at 4.13.26 would leave known problems in place. It is six days old, which is accepted for that reason.

### 3. Leave `package.json` alone

AC-3 allows a change only where a range blocks a fixed version, and none does. Raising the `hono` override to `^4.13.26`, or adding one for `vite`, would stop a rebuilt lock file from choosing an affected version. It is rejected because AC-3 rules it out, and `npm ci` installs what the lock file says.

None of these is project-wide, so none goes to a decision register: no direct dependency or service is added, and restoring the lock file undoes the change.

## Non-functional concerns

- **Security:** no sign-in, permission, credential, stored data or infrastructure changes, so implementation needs no security confirmation. Exact versions and integrity hashes stay in the lock file.
- **Compatibility:** `vite` 8.3.8 needs Node 20.19 or later, or 22.12 or later, the same as 8.3.5. `hono` needs 16.9 or later.
- **Performance and accessibility:** not affected.

## Risks

| Risk | What limits it |
|---|---|
| A new version breaks the build or tests | The Node 22 run before the pull request, then the pull request check |
| The lock file changes more than intended | The changed packages are compared with the list above |
| A new advisory appears before the merge | Reported, not fixed here, as `requirements.md` says |

No architecture diagram: the system's shape does not change.

Nothing open
