# Code complete: find the techniques of an Okta event in the form the tool asks for

`catalog_lookup` and `npm run catalog:list` give the same techniques for `Okta:user.session.start` as for `user.session.start`, for all 21 linked Okta event types. No answer about an AWS event, a technique or a tactic changed.

## What was built

| Task | Main files | Criteria |
|---|---|---|
| T1 | `catalog/load.ts`, comments in `catalog/lookup.ts` and `catalog/types.ts`, `docs/ocsf-okta-mapping.md`, `okta-pack.test.ts`, `catalog-list.test.ts` | AC-1, AC-3, AC-4, AC-5, AC-6, AC-8, AC-12, AC-14 |
| T2 | `tools/src/tools.ts`, `okta-pack.test.ts` | AC-2, AC-13 |
| T3 | `workflow/README.md`, `catalog/README.md`, the knowledge entry `okta-pack`, `okta-pack.test.ts` | AC-7, AC-9 |
| T4 | The checks below | AC-10, AC-11 |

**Mode:** one session, the default in `.aidlc/resources/rules/task-agents.md`, because `task_agents` is not set. No separate agent reviewed the tasks.

**`aidlc cross-check`** before the first task: no gaps between `requirements.md`, `tasks.md` and `design.md`.

## The answers before and after (AC-10, AC-12)

A script outside the repository recorded 1,340 answers of the built code before the first change, and again after the last one. The two files are identical. They hold the answers for:

- every event of the AWS pack, as it is, without its service, and with `Okta:` before it
- every event type of the Okta pack, alone and with `iam:` before it
- every technique ID, also revoked, deprecated and AWS-only ones, and every tactic

## The stored answers (AC-11)

`git diff main` is empty for `evidence/`, `evaluation/reference-results/`, `evaluation/before-*`, `catalog/packs/`, `catalog/attack.json`, `catalog/ttc.json`, `package.json` and `package-lock.json`.

## The new tests find faults

Each fault was put into `catalog/load.ts`, and `okta-pack.test.ts` and `catalog-list.test.ts` were run. The file was then restored.

| Fault | Tests that fail |
|---|---|
| The service in `SERVICES` is `Okta System Log` and not `Okta` | 3, one of them the comparison with `evidence_search` |
| Events of CloudTrail are also found with `Okta:` before them | 1 |

## Files read in full (AC-9)

| File | Result |
|---|---|
| `docs/ocsf-okta-mapping.md` | Changed, in the two places that the design names. Changed again in review: the tie to `catalog/load.ts` under "Design faults" (code-review F11) |
| `workflow/README.md` | Changed: the sentence on the catalog, and "AWS links" in the diagram |
| `catalog/README.md` | Changed: the field `event`, the table of lookups, and "Adding a pack" |
| `catalog/load.ts`, `lookup.ts`, `types.ts` | Comments changed |
| `catalog/list.ts` | Not changed: its usage is still true |
| `.aidlc/knowledge/modules/okta-pack.yaml` | Changed |
| `.aidlc/knowledge/modules/technique-catalog.yaml` | Not changed: it does not say how an event is matched |
| `README.md`, `docs/ocsf-aws-mapping.md` | Not changed: they name no form |
| `docs/ARCHITECTURE.md` | Names no form. Changed in review: what a new source needs (code-review F6) |
| `docs/product/manual.html` | Read as text, without its markup. Not changed: it names no form |
| `workflow/guidance/aws.md` | Not changed: `service:Call` is the form for AWS, and the page is for AWS only |
| `adapters/claude-code/prompt.md` | Not changed: it names no form. It holds every line of `workflow/system-prompt.md` and `prompt-preamble.md`, which a script compared, so these were read with it |

`.aidlc/specs/technique-catalog.md` changes through the spec delta in `requirements.md`.

## Differences from the design

- **"Adding a pack" in `catalog/README.md`** said that nothing but the list of packs changes in the code. For a pack whose events have no service, both forms now need an entry in `SERVICES`, so the step says so. See entry 8 in `unattended-stops.md`.
- **The diagram in `workflow/README.md`** says "event links" in place of "AWS links".

## Checks

- **Full suite:** 4,842 tests passed in 122 files, on macOS, with all changes to code and documents in place.
- **Build and type check:** pass.
- **By hand:** `npm run catalog:list -- --event` was run for six events. Both Okta forms gave their techniques, and `Okta:iam:CreateUser` and `CreateUser` gave none.

## Not checked

- Whether an agent asks in the form with `Okta:`. The requirements leave it out.
