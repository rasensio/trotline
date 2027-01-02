# Requirements: say in the other pages that Okta logs work today

Source: `roadmap-item.md`.

Trotline reads exports of the Okta System Log since 2027-01-01, and the manual says so since 2027-01-02. The README, the architecture page and some other places still describe a tool for AWS logs only. This change corrects them, adds tests for the three places that people see first, and adds the manual to the guide for a new source.

## What happens today

Read in this branch at `3a3c0f6b`, the same as `main`. Pull request #56 was merged on 2027-01-02, so its text is included. Every statement in the table of the roadmap item is confirmed:

| Place | What it says | What is true |
|---|---|---|
| `README.md:3` | "triages suspected AWS security events" | `okta` and `ocsf` are registered sources (`tools/src/backends/sources.ts:28-29`) |
| `README.md:52-54` | "a folder of your own exported AWS logs" | The folder can also hold Okta or OCSF files |
| `README.md:186-200` | `cloudtrail-mgmt.jsonl` is required: "**Yes**", and "Only `cloudtrail-mgmt.jsonl` is required" | Only in a folder without a manifest, as `README.md:205-207` says |
| `package.json:5` | "AWS security investigation", "over exported AWS logs" | As for `README.md:3` |
| `adapters/claude-code/README.md:3` | "AWS security investigation" | The same |
| `AGENTS.md:5` | "an AWS incident response agent" | The same |
| `docs/product/architecture.html:29`, introduction | "Today it works with exported AWS logs" | The same |
| `docs/product/architecture.html`, heading of "Today" | "one analyst, ten tools, AWS evidence" | The same |
| `docs/product/prd.md:383` and `:385`, D-2 and D-4 | Proposals | The manual calls both decided, and adds that the PRD still lists them as proposals. The code follows both |
| `docs/adding-a-source.md`, step 9, second table | Five documents, without the manual | A new source makes the row "Evidence" of the manual outdated |

Looking for the same statement elsewhere found two more places, both in the PRD:

| Place | What it says | What is true |
|---|---|---|
| `docs/product/prd.md:10` and `:27` | "Today it can only do that for AWS"; "This agent can only see the AWS part" | True for the baseline in the head of the PRD (commit `82ba21a`), not for today |
| `docs/product/prd.md:233`, SRC-001 | "Proposed: Okta System Log (decision D-2)" | The same decision as D-2 |

The review found two more, which are corrected with the same words as the introduction (code-review F6). They belong to AC-1 and AC-2:

| Place | What it says | What is true |
|---|---|---|
| `README.md`, "Safety" | "so it has no path into an AWS account" | It has no path into any system that the logs come from |
| `adapters/claude-code/README.md`, safety list | "No access to AWS." | The same |

**The limit that the manual states:** the rules for Okta follow its public documentation, and no real export was tried. `docs/ocsf-okta-mapping.md:11` says the same. The README does not.

### Where the two decisions come from

D-2 (Okta System Log) and D-4 (no aliases for old tool names) are in the "Decisions" sections of the roadmap items `20261227-okta-source` and `20261227-neutral-tools`. Commit `a3af626a` added both on 2026-12-27 with the whole backlog, and an AI co-wrote that commit. The PRD marked D-3, D-5 and D-6 as decided on that day, but not these two. So no record shows that a person confirmed them: see "Open decisions".

### Places that stay

These name AWS and are still true, or are not about what evidence works today:

- `README.md`: the origin of the project, the catalog of AWS techniques, the sample incident, and "no AWS account needed".
- `README.md:242` and `demo/README.md`, "Your own logs": they tell the reader to name the account, and not a tenant. This is about scope, and "Evidence scope" in the README has all five types.
- `docs/product/architecture.html`: the sections after "Today", which describe plans, and the sentence that Trotline is still an AWS tool until an incident with no AWS data passes. That gate is not passed.
- `docs/product/prd.md:31-39` and `:229`: the table of the baseline, and the same gate.
- `docs/workflow-safeguards.md`: it quotes old words on purpose.
- `docs/ARCHITECTURE.md`, `docs/bundle-manifest.md`, `workflow/README.md`, `catalog/README.md` and the prompt: they already cover Okta, or name no vendor.
- Found in the review (code-review F12, F13). Each is still true or is not about evidence, and is listed in `deployment-record.md` for a new item: "no code path into an AWS account" in `docs/ARCHITECTURE.md`, "never add a call to AWS" in `AGENTS.md`, the column "Today" of the tools table in the PRD, and the comments at the top of `tools/src/index.ts` and `tools/src/backends/local-bundle.ts`.

## User stories

- As a person with Okta logs, I want the README and the architecture page to say that these logs work, so that I do not turn Trotline down.
- As an analyst with my own files, I want the table of files to say when `cloudtrail-mgmt.jsonl` is required, so that I do not look for a file that I do not need.
- As a contributor who adds a source, I want the guide to name the manual, so that it does not become outdated again.
- As a maintainer, I want a test to fail when one of the first pages goes back to AWS only.

## Acceptance criteria

### What works today

- AC-1: The introduction of `README.md` (the text before its first `##` heading) and its point "Works from exported logs" name the Okta System Log beside AWS logs as evidence that works today. Neither describes the agent as one for AWS only.
- AC-2: The description in `package.json`, the first paragraph of `adapters/claude-code/README.md` and the description of the project in `AGENTS.md` do not describe the agent as one for AWS only. The description in `package.json` names the Okta System Log beside AWS logs.
- AC-3: In `docs/product/architecture.html`, the introduction names the Okta System Log beside AWS logs as working today, and the heading of "Today" does not limit the evidence to AWS.
- AC-4: No corrected page claims more than the manual. Each says "exported" logs or files and none speaks of a live connection to Okta. `README.md` says, where it tells how to load an Okta System Log, that no real export was tried yet.
- AC-5: Sections 1 and 2 of `docs/product/prd.md` say that "only AWS" describes the baseline of the plan, and that exports of the Okta System Log work today.

### When the CloudTrail file is required

- AC-6: In `README.md`, the row of `cloudtrail-mgmt.jsonl` in the table of files and the text below the table both say that the file is required only in a folder without a `bundle-manifest.json`.

### The guide for a new source

- AC-7: In step 9 of `docs/adding-a-source.md`, the table of documents that no test asks for has a row for `docs/product/manual.html` that names the row "Evidence".
- AC-8: The statements of AC-1 to AC-3 stay true when another source is added, because they give examples and not a complete list. So the sentence in step 9 that tells contributors to leave every other place that names Okta as it is stays true.

### Tests

- AC-9: IF the introduction of `README.md`, the description in `package.json` or the "Today" part of `docs/product/architecture.html` (its introduction and the section "Today") does not name a source outside AWS, THEN `tools/src/__tests__/guides.test.ts` SHALL fail and name the place. A mention elsewhere in the same file is not enough.

### The decisions D-2 and D-4

- AC-10: `docs/product/prd.md` and `docs/product/manual.html` both give D-2 as decided, Okta System Log, and D-4 as decided, no aliases. SRC-001 in the PRD no longer calls Okta a proposal. The manual no longer says that the PRD lists the two as proposals. Neither page gives a date or a person for these decisions that no record shows.

### Unchanged behaviour

- AC-11: Apart from its two rows for D-2 and D-4, `docs/product/manual.html` does not change. Every existing test of the README, the manual, the PRD and the guide for a new source passes without a weaker check.

## Non-functional requirements

- **Plain language:** short sentences. OCSF is explained where a corrected text newly names it.
- **Accessibility:** headings, table headers and the labels for small screens stay. The new heading in `architecture.html` is real text.
- **Security:** the product does not change. Examples hold no real names and no secrets.

## Out of scope

- The name of the package.
- New sections or a new design for any page.
- The manual, except its two sentences about D-2 and D-4.
- One page that lists the sources, with links from the others. The roadmap item names it only as a challenge. AC-8 lowers the need: only the manual and the technical documents of step 9 keep a full list.
- Everything under "Places that stay".

No `## Spec delta` section: the change alters documents and tests, not what the system does.

## Risks

- **A page can become outdated again in words that no test knows.** AC-9 covers three places. The others are read in full in the review, as `.aidlc/guidance/changing-or-removing-a-feature.md` asks.
- **The manual is written on very long lines,** so another branch that changes it causes a conflict. No open roadmap item names the manual.

## Open decisions

One: a person has to confirm D-2 and D-4 before the merge (AC-10). It is question 1 in `requirements-questions.md`. The recommended answer is used until then.
