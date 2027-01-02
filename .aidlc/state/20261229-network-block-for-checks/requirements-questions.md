# Questions: requirements

## 1. Should the block also stop name lookups?

**What it is:** the block is a set of four rules that cuts off the internet while the tests run. Before a program connects to `example.org`, it asks for the address behind that name. With the four rules of the roadmap item, the connection is refused, but the question for the address still goes out and is answered. Leaving out the fourth rule, `(allow network-outbound (remote unix-socket))`, stops that too.

**Why it matters:** a record says "passes without a network". With four rules, a test that only looks up a name would pass and nobody would notice. No test is known to do this today.

**What the repo already says:**

- `roadmap-item.md`, AC-1 asks for the rules of the second row, which include the fourth rule. It does not mention lookups.
- Tried on 2027-01-01 (`requirements.md`, "What happens today"): with four rules a lookup works. With three it fails, and the build and all 4,027 tests still pass.
- `.aidlc/resources/rules/departures.md`, "Unattended": "build what was agreed, even when another option looks better".

**Options:**

1. **Keep the four rules and state the limit (recommended)** — `AGENTS.md` has the rules that the item asks for, and says that names can still be looked up.
2. **Leave out the fourth rule** — lookups fail too, so "without a network" is closer to the truth. A future test that uses a local socket file would fail under the block, and the rule would have to come back.

**Recommendation:** option 1, only because the item asks for these rules and an unattended run may not change that. On the evidence, option 2 is the stricter block and costs nothing today.

**If you say nothing:** option 1 is built, and the pull request waits for your answer. To switch, delete the fourth rule and the point about lookups in `AGENTS.md`, run its commands again, and amend AC-1 and AC-5.

[Answer]: 2. Leave out the fourth rule (Rodrigo, 2027-01-01; replaces the unattended default)
