# Requirements: say in the manual that Okta logs work today

Source: `roadmap-item.md`.

The manual says that only AWS logs work, and that the first source outside AWS is planned. Trotline has loaded exports of the Okta System Log since 2027-01-01. This change corrects the manual, and adds a test that keeps it from saying so again.

## What happens today

Read in this branch at `c772223`, the same as `main`. The manual was read in full. Its text is on a few very long lines, so the section is given too.

The three statements of the roadmap item are confirmed:

| Place in `docs/product/manual.html` | What it says | What is true |
|---|---|---|
| "What it is", row "Evidence" (`:29`) | Today: "AWS logs, from exported files". Planned: "Any source, starting with one non-AWS sign-in service" | `okta` and `ocsf` are registered sources (`tools/src/backends/sources.ts:28-29`). Both have no fixed file name, so only a manifest can name them (`:40`) |
| "If something goes wrong", `No cloudtrail-mgmt.jsonl` (`:33`) | "Check the folder path. That file is required" | The start script accepts a folder with `bundle-manifest.json` or `cloudtrail-mgmt.jsonl`, and its message names both (`adapters/claude-code/start.sh`) |
| "Decisions still open", D-5 (`:33`) | "Not decided" | Decided on 2026-12-27: `claude-opus-5-6` in Claude Code (`docs/product/prd.md`, section 10) |

Reading the whole manual found these too:

| Place | What it says | What is true |
|---|---|---|
| "Use your own evidence" (`:31`) | "Only `cloudtrail-mgmt.jsonl` is required" | Only in a folder without a manifest |
| "The six phases", phase 1 (`:31`); "Use your own evidence" (`:33`); "If something goes wrong", the account does not match (`:33`) | Evidence comes from an "account" | An Okta file comes from a tenant. `README.md`, "Evidence scope", has five types |
| "The plan", Stage 4 (`:33`) | "Adds a non-AWS source and an incident with no AWS data", with no word that both exist | The source is registered, and the incident is in `evidence/larkfield-incident/`. The gate of the stage also needs agent runs, and no result of one is published |
| "Decisions still open", D-2 (`:33`) | A suggestion: "Okta sign-in logs" | Decided: Okta System Log (`.aidlc/roadmap/done/20261227-okta-source.md`, "Decisions"). It works today |
| D-3 | A suggestion: "The SIEM the first real user already has" | Decided on 2026-12-27: Elastic (`prd.md`, section 10) |
| D-4 | A suggestion: "No" | Decided: no (`.aidlc/roadmap/done/20261227-neutral-tools.md`, "Decisions") |
| D-6 | A suggestion, with no date | Confirmed on 2026-12-27: decide after Stage 6 (`prd.md`, section 10) |

These statements about evidence, sources and decisions are still true and stay:

- D-1, and D-7 to D-10.
- The demo incident uses AWS formats and is no proof for Stage 4.
- `list_sources` gives advice for AWS logs only (`tools/src/guidance.ts:29`).

## User stories

- As a person who decides whether Trotline fits my company, I want the manual to say which logs work today, so that I do not turn it down because I use Okta.
- As an analyst with an Okta export, I want the manual to tell me that I need a manifest, so that the session starts.
- As a maintainer, I want a test to fail when the manual stops naming these sources, so that it does not go back to AWS only.

## Acceptance criteria

- AC-1: The row "Evidence" of the manual names the Okta System Log and files of OCSF events in the column for today, beside AWS logs, and says that these two need a manifest. The column for what is planned no longer says that a first source outside AWS is still to come.
- AC-2: The manual says that `cloudtrail-mgmt.jsonl` is required only in a folder without a `bundle-manifest.json`. This holds in "Use your own evidence" and in "If something goes wrong". The first of them links to `docs/bundle-manifest.md`.
- AC-3: The decision D-5 in the manual is `claude-opus-5-6` in Claude Code, decided on 2026-12-27.
- AC-4: The manual shows D-2 (Okta System Log), D-3 (Elastic) and D-4 (no) as decided, and says that D-6 is decided after Stage 6. The heading and the introduction of that section are true for decided and for open rows.
- AC-5: Where the manual tells the reader to name or check the account of the evidence, it also covers a tenant. These are phase 1, "Use your own evidence" and "If something goes wrong".
- AC-6: The plan says that the Okta source and the incident with no AWS data of Stage 4 exist. It does not say that the gate of Stage 4 is passed.
- AC-7: IF the column for today in the row "Evidence" does not name the Okta System Log or OCSF, or the server has no source for one of them, THEN a test in `tools/src/__tests__/` SHALL fail and name what is missing. A mention elsewhere in the manual is not enough, because the list of decisions and the list of words already name them.

### Unchanged behaviour

- AC-8: The manual keeps its sections, their order and the links to them. Every existing test that reads the manual passes without a change to that test.

## Non-functional requirements

- **Plain language:** the manual is for readers who do not know the code. New text uses short sentences, and explains "manifest" where it first appears.
- **Accessibility:** tables keep their header cells and the `data-l` labels that small screens show. Color is never the only sign that something works today or is decided.
- **Security:** nothing changes in the product. Examples use only made-up names and no secrets.

## Out of scope

- New sections or a new design for the manual, and a shorter manual that links to the README and the PRD. The item names the second only as a question.
- `docs/product/architecture.html`. Its introduction (`:29`) has the same outdated statement, and the item leaves this page out.
- `README.md:3` and `README.md:52-54`, and the description in `package.json:5`. They also speak only of AWS logs. The item covers only the manual. They are recorded here so that they can become an item of their own.
- The wording of D-2 and D-4 in the PRD, which still calls them proposals.
- A test that fails for each new source that the manual does not name. It would add a step to `docs/adding-a-source.md` and change the tests of that guide.
- The column "Planned name" in the list of tools. It is not about evidence, sources or decisions.

No `## Spec delta` section: the change alters a document and adds a test, not what the system does.

## Risks

- **The manual can become outdated again**, because it repeats the README and the PRD. AC-7 covers only the statement about sources.
- **Another branch can change the same long lines.** Git then reports a conflict for the whole line. No open item names the manual, so this is unlikely.

## Open decisions

Nothing open
