# Design: a tested way to run the checks without a network

Source: `requirements.md`. "The checks", "the block" and the "first" and "second row" mean the same as there.

## Summary

`AGENTS.md` gets one new section with one code block to copy. The code block tries a connection first, and runs the build and the tests only if the block refused it. No other file of the project changes.

## Existing files this builds on

| What exists | What happens to it |
|---|---|
| `AGENTS.md`, "Build and test" | Unchanged. The new section comes right after it and uses its three commands. |
| `tools/src/__tests__/generated-prompts.test.ts`, "root AGENTS.md" | Unchanged. It limits the wording: for example, the text may not contain "you are running". |
| `.aidlc/specs/agent-instructions.md` | Unchanged. It already says that `AGENTS.md` explains how to build and test. |

Nothing in the project blocks the network today, so there is no code to extend.

## The new section (AC-1 to AC-5)

It goes between "Build and test" and "Code conventions":

````markdown
## Run the checks without a network

This works on macOS only. Run `npm ci` first, because it downloads packages. Then copy this
whole block:

```bash
rules='(version 1)
(allow default)
(deny network-outbound)
(allow network-outbound (remote ip "localhost:*"))
(allow network-outbound (remote unix-socket))'

# 1. Try a connection to an address. 2. Only if it was refused, run the checks.
sandbox-exec -p "$rules" node -e '
  require("node:net").connect(443, "1.1.1.1")
    .on("connect", () => { console.log("CONNECTED: the network is open"); process.exit(1); })
    .on("error", (error) => { console.log(error.code); process.exit(error.code === "EPERM" ? 0 : 1); });
' && sandbox-exec -p "$rules" sh -c 'npm run build && npm test'
```

- `EPERM` on the first line means that the rules refused the connection, and the checks start.
- `CONNECTED` means that the network is open. The checks do not start, and a run under these
  rules does not count.
- `sandbox_apply: Operation not permitted` means that this shell is already inside a sandbox.
  The checks do not start. Run the block from a shell outside it.
- Any other result, such as `ENETUNREACH` or `ETIMEDOUT`, does not show that the rules work.
  The checks do not start.

Do not use a name such as `example.com` for this check. A connection to a name can fail only
because the name was not found, while connections to addresses still work.

These rules stop only direct connections to other computers:

- Names can still be looked up, so a test that only looks up a name passes.
- A program on this computer that passes traffic on, such as a proxy, can still be reached. A
  test that goes through one reaches other computers, although the first line says `EPERM`.
````

| Criterion | Where |
|---|---|
| AC-1 | The four rules in `rules`. `(version 1)` is the header that `sandbox-exec` requires. |
| AC-2 | The last command, and the sentence about `npm ci` |
| AC-3 | The first `sandbox-exec` command, and the three results |
| AC-4 | The paragraph about names such as `example.com` |
| AC-5 | The first sentence, and the two limits at the end |

## Tried on 2027-01-01

macOS, Node 24.15.0, in this branch, with the code block in a file run by `zsh`:

| Rules | Output | Exit code |
|---|---|---|
| As above | `EPERM`, then the build, then 114 files and 4,027 tests pass | 0 |
| First row of the item | `CONNECTED: the network is open`; the checks did not start | 1 |
| Empty | `sandbox-exec: no version specified` | 65 |
| Inside another `sandbox-exec` | `sandbox_apply: Operation not permitted` | 71 |

These runs do not replace AC-6. Implementation runs the text as it stands in `AGENTS.md`.

## How AC-6 and AC-7 are checked

- **AC-6:** implementation copies the code block out of the finished `AGENTS.md`, runs it, and puts the output in `code-complete.md`. It then runs the block again with only the rules replaced by those of the first row, and records `CONNECTED` and the exit code.
- **AC-7:** the full test run above includes the existing tests of `AGENTS.md`. `git diff --stat main...HEAD` shows `AGENTS.md` and files under `.aidlc/` only.

## Interfaces and data flow

No interface, store or data flow changes, so no diagram is drawn. The check opens one connection to `1.1.1.1`, port 443, and sends nothing over it.

## Decisions

1. **One code block, with the check joined to the checks by `&&`.** An open network then stops the run, instead of relying on the reader to notice. It also works for agents whose shell forgets variables between calls. *Rejected:* two separate code blocks, because the second would have to repeat the rules or depend on a variable that may be gone. Recorded as `network-block-check-first`.
2. **Only `EPERM` counts as blocked.** On a computer that is offline anyway, the connection fails for another reason, which says nothing about the rules. *Rejected:* accepting any error.
3. **Node makes the connection, not `curl`.** The project needs Node already, and Node names the cause. *Rejected:* `curl`, which the item showed to be misleading with a name.
4. **No new automated test.** The code block checks itself each time it is used. A test of the real block would need macOS and an internet connection, and CI runs on Linux. A test of the wording would only repeat the text. *Rejected:* both.

None is project-wide. The only entry in the decision register, about reading YAML, is not touched, and there is no constitution. None departs from the requirements or the roadmap item.

## Non-functional requirements

- **Security:** the rules only take rights away. No credentials, administrator rights or product code are involved, so implementation needs no security confirmation.
- **Accessibility:** commands and results are text, and no meaning depends on color.
- **Compatibility:** macOS only. Apple marks `sandbox-exec` as deprecated.

## Risks

| Risk | How it is handled |
|---|---|
| A later macOS reads the rules in another way | The code block prints `CONNECTED` and stops before the checks. |
| `sandbox-exec` is removed, or is used inside another sandbox | The first command fails, so the checks do not start. |
| A test only looks up a name | The section states this limit. Question 1 in `requirements-questions.md` could close it. |

## Open decisions

Design adds none. Question 1 in `requirements-questions.md`, whether to block name lookups too, still waits for a person. If the answer is to block them, the last rule and the point about lookups go, and AC-1 and AC-5 are amended.
