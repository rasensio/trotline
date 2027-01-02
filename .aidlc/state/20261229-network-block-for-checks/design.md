# Design: a tested way to run the checks without a network

Source: `requirements.md`. "The checks", "the block" and the "first" and "second row" mean the same as there.

Changed on 2027-01-01 for amendment 1: the block also stops name lookups. The fourth rule, `(allow network-outbound (remote unix-socket))`, is gone, and so is the sentence that names can still be looked up.

## Summary

`AGENTS.md` has one section, "Run the checks without a network", with one code block to copy. The code block tries a connection first, and runs the build and the tests only if the block refused it. No other file of the project changes. The section was built with four rules; this design takes one rule out and corrects the limits.

## Existing files this builds on

| What exists | What happens to it |
|---|---|
| `AGENTS.md`, "Run the checks without a network" | Built before the amendment. The last rule goes, and the list of limits at its end is replaced. The rest stays word for word. |
| `AGENTS.md`, "Build and test" | Unchanged. The section comes right after it and uses its three commands. |
| `tools/src/__tests__/generated-prompts.test.ts`, "root AGENTS.md" | Unchanged. It limits the wording: for example, the text may not contain "you are running". |
| `.aidlc/specs/agent-instructions.md` | Unchanged. It already says that `AGENTS.md` explains how to build and test. |

Nothing in the project blocks the network today, so there is no code to extend.

## The section (AC-2, AC-3, AC-4, AC-8, AC-9)

It stays between "Build and test" and "Code conventions", and reads in full:

````markdown
## Run the checks without a network

This works on macOS only. Run `npm ci` first, because it downloads packages. Then copy this
whole block. It tries a connection to an address, and runs the checks only if it was refused:

```bash
rules='(version 1)
(allow default)
(deny network-outbound)
(allow network-outbound (remote ip "localhost:*"))'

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

What to expect under these rules:

- Looking up a name fails too, so a test that only looks up a name fails.
- A test that connects to a local socket file fails, although it needs no network.
- A program on this computer that passes traffic on, such as a proxy, can still be reached. A
  test that goes through one reaches other computers, although the first line says `EPERM`.
````

| Criterion | Where |
|---|---|
| AC-2 | The last command, and the sentence about `npm ci` |
| AC-3 | The first `sandbox-exec` command, and the four results |
| AC-4 | The paragraph about names such as `example.com` |
| AC-8 | The three rules in `rules`. `(version 1)` is the header that `sandbox-exec` requires. |
| AC-9 | The first sentence, and the three points at the end |

## Tried on 2027-01-01

macOS 27.2.1, Node 24.15.0, in this branch, with the code block in a file run by `zsh`:

| Rules | Output | Exit code |
|---|---|---|
| As above, three rules | `EPERM`, then the build, then 114 files and 4,027 tests pass | 0 |
| First row of the item | `CONNECTED: the network is open`; the checks did not start | 1 |
| Empty | `sandbox-exec: no version specified` | 65 |
| Inside another `sandbox-exec` | `sandbox_apply: Operation not permitted` | 71 |

Only the run with three rules is new since the amendment. The other three are from before it, and do not depend on the rule that went.

Single probes with Node, with the three rules and with none:

| Probe | Three rules | No block |
|---|---|---|
| `dns.lookup("example.org")`, which asks macOS | `ENOTFOUND` | an address |
| `dns.resolve4("example.org")`, which asks a DNS server | `ECONNREFUSED` | addresses |
| `dns.lookup("localhost")` | `::1` | `::1` |
| TCP to a server on this computer, by `127.0.0.1` and by `localhost` | connected | connected |
| A connection to a local socket file | `EPERM` | connected |

These runs do not replace AC-6. Implementation runs the text as it stands in `AGENTS.md`.

## How AC-6 to AC-9 are checked

- **AC-8:** implementation runs `dns.lookup("example.org")` with Node under the rules of the finished `AGENTS.md`, and once without them. The first must fail and the second must give an address, so that a failure comes from the rules and not from a computer that is offline.
- **AC-9:** implementation connects to a local socket file under the same rules, and records the refusal. The point about programs that pass traffic on was tried in review (`test-results.md`), and the rule it depends on is the same.
- **AC-6:** implementation copies the code block out of the finished `AGENTS.md`, runs it, and puts the output in `code-complete.md`. It then runs the block again with only the rules replaced by those of the first row, and records `CONNECTED` and the exit code.
- **AC-7:** the full test run above includes the existing tests of `AGENTS.md`. `git diff --stat main...HEAD` shows `AGENTS.md` and files under `.aidlc/` only.

## Interfaces and data flow

No interface, store or data flow changes, so no diagram is drawn. The check opens one connection to `1.1.1.1`, port 443, and sends nothing over it.

## Decisions

1. **One code block, with the check joined to the checks by `&&`.** An open network then stops the run, instead of relying on the reader to notice. It also works for agents whose shell forgets variables between calls. *Rejected:* two separate code blocks, because the second would have to repeat the rules or depend on a variable that may be gone. Recorded as `network-block-check-first`.
2. **Only `EPERM` counts as blocked.** On a computer that is offline anyway, the connection fails for another reason, which says nothing about the rules. *Rejected:* accepting any error.
3. **Node makes the connection, not `curl`.** The project needs Node already, and Node names the cause. *Rejected:* `curl`, which the item showed to be misleading with a name.
4. **No new automated test.** The code block checks itself each time it is used. A test of the real block would need macOS and an internet connection, and CI runs on Linux. A test of the wording would only repeat the text. *Rejected:* both.
5. **The fourth rule is left out.** Rodrigo chose this (`requirements-questions.md`, question 1). macOS looks names up through a local socket, so the rule that allowed those sockets also allowed lookups. The cost is that a test that uses a socket file fails under the block; none does today. *Rejected by that answer:* keeping the rule and stating the limit.
6. **The code block does not also try a lookup.** The connection to an address already shows that the rules apply, and a failed lookup proves little, because it also fails on a computer that is offline. AC-8 is checked once, in implementation. *Rejected:* a second probe in the block.

None is project-wide. The only entry in the decision register, about reading YAML, is not touched, and there is no constitution. Decision 5 differs from the roadmap item, which asks for the fourth rule; the owner decided it, and amendment 1 of the requirements records it. No other decision departs from either.

## Non-functional requirements

- **Security:** the rules only take rights away. No credentials, administrator rights or product code are involved, so implementation needs no security confirmation.
- **Accessibility:** commands and results are text, and no meaning depends on color.
- **Compatibility:** macOS only. Apple marks `sandbox-exec` as deprecated.

## Risks

| Risk | How it is handled |
|---|---|
| A later macOS reads the rules in another way | The code block prints `CONNECTED` and stops before the checks. |
| `sandbox-exec` is removed, or is used inside another sandbox | The first command fails, so the checks do not start. |
| A later test uses a local socket file and fails under the block | The section says so, so the reader does not look for a network problem. |

## Open decisions

Question 1 in `requirements-questions.md` is answered, and this design follows the answer.

Nothing open
