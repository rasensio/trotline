# Design: stop the server launcher from running shell code in USER

Source: `requirements.md`.

## Summary

`bin/sec-tools-server.sh` gets one new function, `account_home`. It asks the system's account database for the home folder of the account named in `USER`: with `getent`, and when that is missing or does not know the account, with `/usr/bin/id -P`, which macOS ships. It replaces the `eval` and both fallbacks. New tests go into the existing launcher tests. Nothing else changes.

## Existing code this builds on

| What exists | What happens to it |
|---|---|
| `bin/sec-tools-server.sh:26-42`, the block that restores `HOME` | Lines 27-37 (the `eval`, the `getent` fallback and the `/Users/$USER` fallback) become one call to `account_home`. The condition on line 26, the folder check and both messages stay. |
| `bin/sec-tools-server.sh`, the search for Node.js | Unchanged. |
| `tools/src/__tests__/start-server.test.ts`, `describe("bin/sec-tools-server.sh")` | Gets the new tests. Its `launch` helper, `READY` pattern and `nodeOnly` folder are reused. Its existing tests do not change. |
| `README.md:251-252`, which describes the launcher | Unchanged; it stays correct. |

No existing code looks up an account in another way.

## Components

### 1. The lookup in `bin/sec-tools-server.sh` (AC-1, AC-2, AC-3, AC-5, AC-6)

The function goes before the comment that starts "Some MCP hosts spawn":

```bash
# Print the home folder of the account named $1, or nothing. The name comes from the
# environment, so it is only ever passed on as data. The lookup commands would read a
# leading "-" as an option and a number as a user ID, so those are not looked up.
account_home() {
  local record=""
  if [[ "$1" != -* && "$1" == *[!0-9+[:space:]-]* ]]; then
    # macOS has no getent of its own. Its id prints the same record with more fields.
    record="$(getent passwd "$1" 2>/dev/null || /usr/bin/id -P "$1" 2>/dev/null || true)"
  fi
  # The folder is the second field from the end. Counting from the start would go
  # wrong when the account's full name contains a colon.
  record="${record%:*}"
  printf '%s\n' "${record##*:}"
}
```

Lines 27-37 become:

```bash
  RESOLVED_HOME="$(account_home "${USER:-}")"
```

- **Input:** the value of `USER`, or an empty text when it is unset.
- **Output:** one line with the folder, or an empty line. It never fails, so `set -euo pipefail` cannot end the launcher here.
- The caller still checks that the folder exists before it sets `HOME`.
- The word `eval` appears nowhere in the file, comments included.
- The file stays executable (mode 755).

### 2. The tests in `start-server.test.ts` (AC-1, AC-2, AC-3, AC-5, AC-6)

All run the launcher through `launch`, with `PATH` set to `${nodeOnly}:/usr/bin:/bin`. Each name ends with its criterion, for example `(20261228-launcher-eval/AC-2)`.

| Criterion | Setup | Expected |
|---|---|---|
| AC-1 | Read the script as text. | No match for `/\beval\b/`. |
| AC-2 | No `HOME`. `USER` is, in turn: `<name>;touch <file>`, `$(touch <file>)`, `` `touch <file>` ``, `no-such-account`, `-x`, `<name>/..`, `Shared`, and the current user's numeric ID, also with a `+` or a space before it. Testing and review added more values. `<file>` is in the temporary copy. | `<file>` does not exist, the "could not be resolved" warning is printed, `READY` matches, exit code 0. |
| AC-3 | No `HOME`, `USER` is the current user. | `resolved to <userInfo().homedir>` as a whole line, `READY`, exit code 0. `userInfo()` reads the account database, not `HOME`. |
| AC-5 | As AC-3, with `HOME` set to a folder that does not exist. | As AC-3. |
| AC-3 | As above, with a stand-in for `getent` first in `PATH`: one prints a full name that contains colons, one does not know the account (macOS only). | As AC-3. |
| AC-6 | No `HOME`, `USER=root`. | `resolved to /var/root` on macOS, `/root` elsewhere, `READY`, exit code 0. |

The tests are written first. Against the unchanged launcher, AC-1 and the shell code cases of AC-2 must fail; AC-3, AC-5 and AC-6 must pass, because they protect what works today.

AC-4 is the full `npm test` run. CI runs it on Linux and the development machine on macOS, so both lookups are tested.

## Data flow

`USER` → `account_home` → one quoted argument of `getent`, then of `id` if needed → one record from the account database → its home folder field → folder check → `HOME` → the search for Node.js and the server.

## Design decisions

1. **Ask `getent`, or `id -P` on macOS.** `id -P` reads the same account database as `~name`, takes the name as a plain argument and prints one line. Rejected:
   - `dscl` and `dscacheutil`: also part of macOS, but their output has several lines in their own format, which needs more parsing.
   - Choosing one command by whether `getent` exists, as this design first did: a `getent` from a package manager on a Mac may not know the account (code-review F4).
   - Only `/Users/<name>`: wrong for `root`, so it fails AC-6.
   - Checking the characters of `USER` and keeping `eval`: AC-1 rules it out.
2. **`id` by its full path.** An `id` from GNU coreutils can come first in `PATH` on a Mac, and it has no `-P`.
3. **Refuse a leading `-` and numbers before the lookup.** Both commands take a number for a user ID, which is not an account name (AC-2). `--` is not used to stop options, because `getent` on Alpine Linux rejects it. Comparing the returned name with `USER` was rejected: macOS ignores upper and lower case in account names, so `RODRIGO` works today and would stop working. There is no list of allowed characters and no length limit, which `secure-defaults.md` asks for by default: account names from a directory service can contain spaces, `\` or `@`, and the value is only an argument, so a long or odd one is just an unknown name.
4. **Drop the `/Users/$USER` fallback.** The account lookup already finds every macOS account. What remains is wrong: `USER=Shared` gives `/Users/Shared`, although no such account exists, and AC-2 asks for the warning there.
5. **Read the folder from the end of the record.** It is the second field from the end in both formats. Counting from the start goes wrong when the account's full name contains a colon (code-review F3).

The lookup is recorded in the decision register as `launcher-account-lookup`.

## Checked before writing this

This was the first version of `account_home`, before the changes for code-review F3 and F4. `test-results.md` has the checks of the final one.

A copy of the launcher with this change ran next to the unchanged one, with a stand-in for Node.js and the server, on macOS (bash 3.2), in `node:22` (Debian) and in `postgres:17-alpine`. Each ran 24 values of `USER`.

- The current user and `root` gave the same folder before and after, on all three. So did a `HOME` that is not a folder.
- The three shell code values created the file before the change on all three systems, and never after it.
- With the change, every value started the server with exit code 0. Before it, unknown names stopped the launcher on both Linux systems.
- These values gave a folder before and give the warning now: `0`, `+0`, `+`, `<name>/..`, a name followed by a line break and more text, `Shared` on macOS, and numeric user IDs on Linux. None is an account name.

## Non-functional requirements

- **Security:** `USER` is only ever a quoted argument or the left side of a `[[ ]]` comparison, and bash executes neither. No permission, credential, stored data or external service is involved, so implementation needs no security confirmation.
- **Compatibility:** works with bash 3.2 and with `PATH=/usr/bin:/bin`. It no longer needs `cut`.
- **Performance and accessibility:** not affected.

## Risks

| Risk | Mitigation |
|---|---|
| A Linux system without `getent` no longer finds the folder. Today `eval` finds it there. | Debian and Alpine include `getent` in their base system. Without it the launcher warns and still starts, and only a Node.js in the home folder is missed. |
| A `getent` on `PATH` prints something that is not a record, or an account's folder or shell contains a colon. `HOME` could then become a relative folder (code-review F12). | Accepted: whoever controls `PATH` already chooses the `node` that runs, and `main` had the same exposure. |
| A later edit brings `eval` back or breaks one of the two lookups. | The AC-1 test, and the AC-3 and AC-6 tests on Linux in CI and on macOS during development. |

No diagram: no service, store, data flow between components or boundary changes.

Nothing open.
