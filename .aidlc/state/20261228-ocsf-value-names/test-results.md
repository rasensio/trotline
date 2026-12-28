# Test results: official names for OCSF numbers

All criteria are covered and all tests pass. No defect was found, and no code or test changed in this phase.

"Name" means the official OCSF caption of a number. OCSF is the vendor-neutral format for security events.

## Test plan

- Run the build and all tests on macOS, and on Linux with Node 22.
- Change each kind of number on purpose, in the converter and the expected event together, and read the failure messages.
- Rebuild the schema copy from the pinned OCSF commit, and compare it with the copy on `main`.

The automated tests came with implementation; `code-complete.md` lists the files.

## Results

| Check | Result |
|---|---|
| macOS, Node 24.15.0: clean, build, `npm test` | 24 files, 747 tests passed |
| Linux (arm64 container, `node:22`, Node 22.24.0): `npm ci`, build, `npm test` | 24 files passed; 746 tests passed, 1 skipped (in `start-server.test.ts`, which this change does not touch) |
| `npm run ocsf:update` on a fresh clone at `2d209039` | `git status` showed no difference |
| New `schema.json` with `names` taken out, against `main` | the same, including the order; 1,869 of 1,915 values have a name; 401,044 bytes, was 336,363 |
| `git diff main...HEAD` for `package.json`, the lock file, `tools/src/ocsf/`, the validator and the type generator | empty |
| `npm audit` | 0 vulnerabilities |

### Numbers changed on purpose

In a temporary copy of the branch. The unchanged copy passes the 67 tests of the Okta file.

| Change | Failing tests | Expected name, then received name |
|---|---|---|
| Sign-in: activity 1 to 2 | 12 | `Logon`, `Logoff` |
| Single sign-on: activity 1 to 2 | 2 | `Logon`, `Logoff` |
| Sign-out: activity 2 to 1 | 1 | `Logoff`, `Logon` |
| Factor check: activity 99 to 1 | 3 | `Other`, `Logon` |
| Severity 1 to 2 | 16 | `Informational`, `Low` |
| Severity 99 to 3 | 4 | `Other`, `Medium` |
| Status 1 to 2 | 17 | `Success`, `Failure` |
| Status 2 to 1 | 1 | `Failure`, `Success` |
| Factor 7 to 8 | 1 | `OTP`, `Email` |

The type number of a changed activity was changed with it. The activity and class of the account lock were changed in implementation, with the messages read (`code-complete.md`). This closes both gaps listed there.

## Coverage

Criteria are those of `requirements.md`. AC-1, 2, 4, 5, 6, 7 and 8 are named in the tests. The others are claimed here:

```ac-coverage
AC-3: rebuild from the pinned commit left no difference (Results)
AC-9: validator code unchanged, schema without names identical to main, and the existing validator tests pass
AC-10: no difference in tools/src/ocsf/types.ts from main; the existing type tests pass
AC-11: ocsf-isolation.test.ts passes on macOS and Linux; no server code changed
```

## Security

The change adds no input to the server. The one new input is the caption text that the update reads from a local OCSF checkout: tests cover a missing, blank and non-text caption, and that a failed update writes nothing. No dependency was added.

## Not covered

- Linux on x86-64, which CI runs. The container here was arm64.
- A name is too short to show the full meaning, such as whether "Create" creates a user or a key. The requirements accept this.

No system diagram applies: the deployment phase handles it, and this instance drew none.
