# Test results: a tested way to run the checks without a network

All seven active criteria hold for the three rules of amendment 1. The code block of `AGENTS.md`, run as written on macOS, was refused the connection, then built the project and passed all 4,027 tests in 114 files.

## Test plan

The change is instructions, so the test is to run them and to try to make them mislead. No test file was added: design decision 4 rejects one, because a test of the real block needs macOS and an internet connection, CI runs on Linux, and a test of the wording would only repeat the text.

Run on 2027-01-01 with macOS 27.2.1 and Node 24.15.0, at commit `e9143a2`. The code block and its rules were copied by a script out of `AGENTS.md`. The runs with four rules, from before the amendment, are in the git history of this file.

## Results

| Run of the code block | Output | Exit code |
|---|---|---|
| As written, in a file run by `zsh` | `EPERM`, the build, 114 files and 4,027 tests pass | 0 |
| As written, in a file run by `bash` 3.2 | the same | 0 |
| As written, pasted into an interactive `zsh` by a script, as a terminal pastes | the same, with `EPERM` on its own line and no `command not found` | 0 |
| Rules of the first row of the roadmap item, in `zsh` and in `bash` | `CONNECTED: the network is open`, checks did not start | 1 each |
| Inside another `sandbox-exec` | `sandbox-exec: sandbox_apply: Operation not permitted`, checks did not start | 71 |

Single probes, under the three rules and with no block:

| Probe | Three rules | No block |
|---|---|---|
| TCP to `8.8.8.8:443` | `EPERM` | connected |
| TCP to `2606:4700:4700::1111`, port 443 (IPv6) | `EPERM` | `EHOSTUNREACH`: this computer had no IPv6 route |
| UDP to `1.1.1.1:53` | `EPERM` | sent |
| `dns.lookup("example.org")`, which asks macOS | `ENOTFOUND` | an address |
| `dns.resolve4("example.org")`, which asks a DNS server itself | `ECONNREFUSED` | addresses |
| `dscacheutil -q host`, another way to ask macOS, for four names | no answer | an answer |
| `dns.lookup("localhost")` | `::1` | `::1` |
| TCP to a server on this computer, by `127.0.0.1` and by `localhost` | connected | connected |
| A connection to a local socket file, with a server listening | `EPERM` | connected |

Under the three rules only:

| Probe | Result |
|---|---|
| `curl` to `https://1.1.1.1` | could not connect, exit 7 |
| `curl` to `https://example.com` | `Could not resolve host`, exit 6 |
| `dig example.org` | no servers could be reached, exit 9 |
| `curl` through a small forwarder on `127.0.0.1` that runs outside the rules and passes to `1.1.1.1:80` | HTTP 403 from the far side: the limit on local programs that `AGENTS.md` states |

The existing tests of `AGENTS.md` (`tools/src/__tests__/generated-prompts.test.ts`) also pass on their own: 7 of 7.

Security: the change runs commands under rules that only take rights away, and reads no input. Dependency audit: `npm audit` found 0 vulnerabilities. No dependency changed.

## Coverage

```ac-coverage
AC-2: the code block runs npm run build and npm test under the rules and passed; the text puts npm ci first, outside the block
AC-3: the block tries 1.1.1.1:443 first; EPERM started the checks and CONNECTED stopped them, and the text says such a run does not count
AC-4: AGENTS.md says not to use a name, and that connections to addresses can still work when a name fails
AC-6: code-complete.md "Checks" records both runs; repeated here with the same results
AC-7: git diff --stat main...HEAD shows outside .aidlc/ only AGENTS.md, additions only; the existing AGENTS.md tests pass
AC-8: AGENTS.md has the three rules and no rule for local sockets; name lookups failed under them and worked without them
AC-9: AGENTS.md says macOS only, that name lookups and local socket files fail, and that a local program can pass traffic on; all three were seen under the rules
```

AC-1 and AC-5 are retired by amendment 1.

## Not covered

- Linux and CI: out of scope.
- The `ENETUNREACH` and `ETIMEDOUT` results were not caused. The code of the block exits with an error for any result but `EPERM`.

The template has no architecture diagram for this instance, so no system diagram changed.

## Open

Nothing. Question 1 in `requirements-questions.md` is answered.
