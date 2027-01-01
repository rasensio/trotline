# Test results: a tested way to run the checks without a network

All seven criteria hold. The code block of `AGENTS.md`, run as written on macOS, was refused the connection, then built the project and passed all 4,027 tests in 114 files.

## Test plan

The change is instructions, so the test is to run them and to try to make them mislead. No test file was added: design decision 4 rejects one, because a test of the real block needs macOS and an internet connection, CI runs on Linux, and a test of the wording would only repeat the text.

Run on 2027-01-01 with macOS 27.2.1 and Node 24.15.0, at commit `876a5d8`. The code block was copied by a script out of `AGENTS.md` into a file.

## Results

| Run | Output | Exit code |
|---|---|---|
| The block as written, `zsh` | `EPERM`, the build, 114 files and 4,027 tests pass | 0 |
| Rules of the first row of the roadmap item, `zsh` | `CONNECTED: the network is open`, checks did not start | 1 |
| The same in `bash` | the same | 1 |
| The same typed into an interactive `zsh` | `CONNECTED`, checks did not start | not recorded |
| The block inside another `sandbox-exec` | `sandbox_apply: Operation not permitted`, checks did not start | not recorded |
| `curl https://example.com` under the first row | `Could not resolve host`, although connections to addresses work | 6 |

Probes under the four rules of `AGENTS.md`:

| Probe | Result |
|---|---|
| TCP to `8.8.8.8:443` | `EPERM` |
| TCP to `2606:4700:4700::1111`, port 443 (IPv6) | `EPERM` |
| UDP to `1.1.1.1:53` | `EPERM` |
| TCP to a server on `127.0.0.1` | connected |
| `dns.resolve4("example.org")`, which asks a DNS server itself | `ECONNREFUSED` |
| `dns.lookup("example.org")`, which asks macOS | resolved, the limit that `AGENTS.md` states |

### Run again in review, on `2d24289`

The review changed the text around the code block, not the block itself. These runs use the block of the final `AGENTS.md` (`code-review.md.review.md`, F1 to F3). The two `curl` rows do not use the block: they ran just before, on `5326181`, with the same four rules.

| Run | Output | Exit code |
|---|---|---|
| The block as written, in a file run by `bash` 3.2 | `EPERM`, the build, 114 files and 4,027 tests pass | 0 |
| The block as written, pasted into an interactive `zsh` by a script, as a terminal pastes | the same, with `EPERM` as the first line | 0 |
| The block inside another `sandbox-exec` | `sandbox-exec: sandbox_apply: Operation not permitted`, checks did not start | 71 |
| Rules of the first row, in `zsh` and in `bash` | `CONNECTED: the network is open`, checks did not start | 1 each |
| `curl` to `https://1.1.1.1` under the four rules | could not connect | 7 |
| The same through a small forwarder on `127.0.0.1` that runs outside the rules | HTTP 301 from `1.1.1.1`, the second limit that `AGENTS.md` states | 0 |

Dependency audit: `npm audit` found 0 vulnerabilities. No dependency changed.

## Coverage

```ac-coverage
AC-1: AGENTS.md "Run the checks without a network" has the four rules; run as written, see Results
AC-2: the same block runs npm run build and npm test under the rules and passed; the text puts npm ci first, outside the block
AC-3: the block tries 1.1.1.1:443 first; EPERM started the checks and CONNECTED stopped them, and the text says such a run does not count
AC-4: AGENTS.md says not to use a name; curl to a name failed under the first row, as the text describes
AC-5: AGENTS.md says macOS only, that names can be looked up, and that a local proxy can be reached; both were seen under the rules
AC-6: code-complete.md "Checks" records both runs; repeated here with the same results
AC-7: git diff --stat main...HEAD shows only AGENTS.md (additions only) and files under .aidlc/; the existing AGENTS.md tests are among the 4,027 that pass
```

## Not covered

- Linux and CI: out of scope.
- The `ENETUNREACH` and `ETIMEDOUT` results were not caused. The code of the block exits with an error for any result but `EPERM`.

The template has no architecture diagram for this instance, so no system diagram changed.

## Open

Question 1 in `requirements-questions.md`, whether to block name lookups too, still waits for a person.
