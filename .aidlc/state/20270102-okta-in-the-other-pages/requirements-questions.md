# Questions: requirements

## 1. Are the decisions D-2 and D-4 made?

**What it is:** the product plan (`docs/product/prd.md`) has a list of decisions. Two of them are still written as proposals, although the product already works that way:

- **D-2, the first log source outside AWS:** Okta System Log. Example: an analyst can load an export of Okta sign-ins today. The alternative was Microsoft Entra ID.
- **D-4, whether old tool names keep working:** no. Example: the tool `s3_access_search` is now called `data_access_search`, and a script that still uses the old name gets an error.

**Why it matters:** the manual calls both "Decided" and the plan calls both proposals, so readers get two answers. The roadmap item says that a person confirms both before the pages are made the same. If this is guessed, the plan records a decision that nobody made.

**What the repo already says:**

- `docs/product/prd.md:383` and `:385`: proposals. D-3, D-5 and D-6 in the same table are marked as decided or confirmed on 2026-12-27.
- `docs/product/manual.html`, "Decisions, made and open": both "Decided", with the remark that the PRD still lists them as proposals.
- `.aidlc/roadmap/done/20261227-okta-source.md:71` and `.aidlc/roadmap/done/20261227-neutral-tools.md:72`: both answers under "Decisions". Commit `a3af626a` added them with the whole backlog. It does not show whether a person chose them.
- `tools/src/backends/sources.ts:29`: Okta is a registered source. `.aidlc/state/20261227-neutral-tools/requirements.md`, AC-1: the old tool names are gone.

**Options:**

1. **Yes, both are decided (recommended)** — the plan and the manual both say "Decided" for Okta System Log and for no old names.
2. **Only D-2 is decided** — both pages say "Decided" for Okta, and show "no old names" as a proposal.
3. **Only D-4 is decided** — both pages say "Decided" for no old names, and show Okta as a proposal, with the remark that it works today.
4. **Neither is decided** — both pages show the two as proposals. The product stays as it is.

**Recommendation:** option 1. Both are built and released, and nothing in the repository speaks against them.

**If you say nothing:** option 1 is built, and the pull request waits for your answer. To switch, change the two rows in both pages and the sentence of SRC-001 in the plan. No code changes.

[Answer]: 1. Yes, both are decided (unattended default)
