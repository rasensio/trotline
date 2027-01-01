# Requirements: write down a tested way to run the checks without a network

Source: `roadmap-item.md`.

"The checks" are `npm run build` and `npm test`. "The block" is a set of rules for `sandbox-exec`, the macOS program that runs a command with fewer rights. The block stops direct connections to other computers and allows connections to this one, which the tests need.

## What happens today

Read in this branch at `0d43caa`, and tried on macOS 27.2.1 with Node 24.15.0 on 2027-01-01.

- **No instructions exist.** `AGENTS.md`, "Build and test" gives the three commands and says nothing about a network. A search for `sandbox-exec` in the project found it only in the records of finished items, in this roadmap item, and in a lesson (`.aidlc/guidance/lessons.md:299`) that describes the open block and points to this item.
- **Two earlier runs did not count,** because their block let connections through: "Checks" in `.aidlc/state/20261227-mapping-packs/code-complete.md` and `.aidlc/state/20261227-current-tactics/code-complete.md`.
- **The table in the item is right.** The results, with two columns added:

| Rules after `(allow default)` | Node to `1.1.1.1:443` | `curl` to `https://1.1.1.1` | `curl` to `https://example.com` | Node to this computer |
|---|---|---|---|---|
| None (no block) | connects | not tried | not tried | connects |
| First row of the item | **connects** | **works** | fails, name not found | connects |
| Second row of the item | refused, `EPERM` | fails | fails | connects |

- **The checks pass under the second row:** the build, and 4,027 tests in 114 files.
- **The second row still lets names be looked up.** The item does not say this. Under it, Node got the address of `example.org`. The rule `(allow network-outbound (remote unix-socket))` allows it: macOS looks names up in another program, which is reached through a local socket and is not under the block. Without that rule the lookup fails, and the build and all 4,027 tests still pass.

## User stories

- As a maintainer, I want one block that works, so that "passes without a network" in a record is true.
- As an agent that builds a roadmap item, I want to see that the block works before the run, so that I do not have to repeat it.

## Acceptance criteria

- AC-1 (retired 2027-01-01, superseded by AC-8): `AGENTS.md` gives four rules, which still let names be looked up.
- AC-2: `AGENTS.md` gives a command that can be copied and that runs `npm run build` and `npm test` under these rules. It says that `npm ci` comes first, outside the block, because it downloads packages.
- AC-3: `AGENTS.md` gives a command that tries a connection to an address, not to a name, under the same rules. It says to run it before the checks, what a refusal by the block looks like, and that the run does not count when the connection succeeds.
- AC-4: `AGENTS.md` says that a failed connection to a name does not show that the network is blocked.
- AC-5 (retired 2027-01-01, superseded by AC-9): `AGENTS.md` states the limits of the block, and that names can still be looked up under it.
- AC-6: The commands were run on macOS exactly as `AGENTS.md` gives them, and the record of the implementation phase gives their output. The record also shows that the command of AC-3 reports a connection when it runs under the first row of the item.
- AC-8: `AGENTS.md` gives these three rules, and no rule that allows local sockets: `(allow default)`, `(deny network-outbound)` and `(allow network-outbound (remote ip "localhost:*"))`. Under them, looking up a name fails.
- AC-9: `AGENTS.md` says that the block is for macOS only, that looking up a name fails under it, that a test which uses a local socket file fails under it too, and that a program on this computer that passes traffic on can still be reached.

### Unchanged behaviour

- AC-7: No product code, package script, existing test or CI setting changes. The existing tests of the root `AGENTS.md` in `tools/src/__tests__/generated-prompts.test.ts` still pass.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1, AC-2 |
| AC-2 | AC-3, AC-4 |
| AC-3 | AC-6 |

AC-5 states limits of the block, so that a record does not claim too much. AC-7 is the item's "No product code changes" and "Out of scope".

## Non-functional requirements

- **Security:** the block only takes rights away. The commands need no administrator rights and no credentials. The check opens one connection to a public address and sends no data of the project.
- **Accessibility:** the commands are text in code blocks, not pictures.
- **Compatibility:** macOS only. Apple marks `sandbox-exec` as deprecated, so it could go away.

## Out of scope

- A block for Linux or CI.
- Changing what the tests do.
- A package script or a tool that sets up the block.
- Correcting the records of finished items.

## Risks

- **A later macOS could read the rules in another way.** The check of AC-3 runs before every such run and would show a connection.
- **A test that only looks up a name would pass under the block.** AC-5 says so. Question 1 could close this gap.
- **A test that goes through a local proxy would reach other computers under the block.** Found in review (`code-review.md.review.md`, F1). No test is known to do this. AC-5 says so, because the tests need connections to this computer.

No spec delta: the product behaves as before. Only instructions for the people and agents who build it change.

## Open decisions

One, in `requirements-questions.md`: whether the block should also stop name lookups. This document follows the roadmap item until a person answers.

## Amendment 1 — 2027-01-01, after the owner answered question 1
- **Retires:** AC-1, AC-5
- **Issues:** AC-8, AC-9
- **Reopens:** design
- **Reason:** Rodrigo decided on 2027-01-01 that the block must also stop name lookups. The rule `(allow network-outbound (remote unix-socket))` is left out. The commands in `AGENTS.md` have to be run again as AC-6 asks. Sections above that describe four rules record what was true before this amendment.
