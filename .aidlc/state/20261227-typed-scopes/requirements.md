# Requirements: typed scopes in place of the AWS account check

Source: `roadmap-item.md` (PRD requirements SCP-001, SCP-002 and SCP-003, `docs/product/prd.md`, section 7).

A **scope** says where a piece of evidence comes from: a type, such as `account` or `tenant`, and the ID of that one. This change does three things:

1. Every piece of evidence reports its own scope, in place of one AWS account for the whole answer.
2. A case can have several declared scopes, such as one identity tenant and one cloud account. Evidence from anywhere else is flagged, and the agent stops.
3. Evidence that does not say where it comes from is blocked until the analyst accepts it.

All IDs in this document, the tests and the fixtures are invented.

## What happens today

Read in this branch at `380f771`, which is level with `main`:

- **Every evidence result carries `account`**, an AWS account ID or `unknown`, as the item says (`tools/src/tools.ts:32`). `catalog_lookup` does not, because it returns no evidence.
- **The prompt compares it with the case scope**, as the item says, and stops when it differs (`workflow/system-prompt.md:171`). It does not say what to do with `unknown`.
- **`account` is one value for the whole bundle: the most common account among the CloudTrail events** (`tools/src/backends/local-bundle.ts:172`). The item does not mention this, and it has two effects:
  - When three events are from account A and two from account B, every answer says A. Nothing shows that B is there.
  - DNS, flow-log, S3 and finding answers report the account of CloudTrail, not their own. Findings from another account pass the check.
- **A CloudTrail event that does not name its account counts for the account of the caller** (`tools/src/backends/event-values.ts:57`). A caller can come from another account, so this is a guess.
- **The normalizers already find a scope for each record** (`tools/src/aws/fields.ts:111`), and do not guess. The tools do not use it.
- **The server knows no declared scope.** Only the agent compares, from what the analyst wrote.

Counted on 2026-12-28, records that name no account:

| Evidence | `evidence/sample-incident` | `evidence/demo-incident` |
|---|---|---|
| CloudTrail, flow logs, findings | none | none |
| DNS | all 129 | none |
| S3 access logs | all 167 | all 373 |
| `account-state.json` | names no account | names no account |

S3 server access logs have no account field at all, so **an analyst with real AWS exports will meet the new stop too**. The item's "Challenge" accepts this.

## User stories

- As an incident analyst, I want each piece of evidence to say which account, tenant or domain it comes from, so that I notice evidence from the wrong place.
- As an incident analyst working across products, I want to declare several scopes in one case, so that I can follow an attacker from the identity tenant into the cloud account.
- As an incident analyst, I want evidence of unknown origin held back until I accept it, so that another customer's data does not enter my case unnoticed.
- As an incident analyst, I want to accept such evidence in one step, so that an export without an account ID does not end the investigation.

## Acceptance criteria

### Reporting the scope

- AC-1: `tools/src/types.ts` defines a scope as a type and an ID, or unknown. The types are account, subscription, project, tenant and domain. The normalizer interface uses the same definition. IF a normalizer gives another type, or a blank type or ID, THEN THE SYSTEM SHALL treat the scope as unknown.
- AC-2: WHEN a tool returns an event, a finding, an original record or a state record, THE SYSTEM SHALL report the scope of that record with it. The field `account` is gone from every result.
- AC-3: WHEN a tool answers from evidence, THE SYSTEM SHALL also list every scope found in the whole source that it read, with the number of records of each, whatever the filters and the limit. Records of unknown scope are counted in the same list. IF the list is too long to return in full, THEN THE SYSTEM SHALL say how many scopes it left out, and leave out no status of AC-7.
- AC-4: IF a record does not name its own scope, THEN THE SYSTEM SHALL report it as unknown. It is not taken from the caller, from another record or from another source. Tests cover a CloudTrail event with only the caller's account, an S3 record, and a state record next to CloudTrail events that name an account.
- AC-5: IF a log holds the word `unknown` as an account ID, THEN THE SYSTEM SHALL report a scope with that ID, which cannot be confused with an unknown scope.

### Declaring and comparing scopes

- AC-6: WHERE scopes are declared in the server configuration, THE SYSTEM SHALL accept several, of any types of AC-1. IF an entry has an unknown type or no ID, THEN THE SYSTEM SHALL refuse to start, with a message that names the entry and the accepted types.
- AC-7: WHERE scopes are declared, THE SYSTEM SHALL give each scope in a result exactly one status:

  | Status | When |
  |---|---|
  | In scope | Type and ID equal those of a declared scope |
  | Out of scope | Type and ID are known, and no declared scope equals them |
  | Blocked | The scope is unknown, and the analyst has not accepted this source |
  | Accepted | The scope is unknown, and the configuration accepts this source |

  Tests in `tools/src/__tests__/` declare one tenant and one account, and read evidence from both, from a third scope and from none.
- AC-8: Two scopes are equal when their types are the same and their IDs are the same, ignoring letter case and blanks at the ends. A part of an ID, an ID with a leading zero removed, or the same ID with another type is not equal.
- AC-9: WHERE no scopes are declared in the configuration, THE SYSTEM SHALL say in each evidence result that nothing was compared, and never report evidence as in scope. Evidence of unknown scope is still blocked, unless the configuration accepts its source.
- AC-10: WHEN `evidence_aggregate` counts events that are out of scope or blocked, THE SYSTEM SHALL say for each group how many of its events are, so that they are not mixed in unseen.
- AC-11: `adapters/claude-code/start.sh` and the MCP host set-up in `README.md` can both pass declared scopes and accepted sources to the server. Without them, both work as before.

### Accepting evidence of unknown scope

- AC-12: WHERE the configuration accepts evidence of unknown scope for a named source, THE SYSTEM SHALL report that source's unknown records as accepted, and never as in scope. Other sources stay blocked. IF the named source does not exist, THEN THE SYSTEM SHALL refuse to start and list the known ones.
- AC-13: No tool has a parameter that declares a scope or accepts evidence. A test reads the input of every tool. The agent, and text planted in a log, can therefore not change what the server reports.

### What the agent does

- AC-14: `workflow/system-prompt.md` keeps the stop on a mismatch, for all scope types and in every phase: WHEN a result shows evidence out of scope, the agent stops, names the declared and the found scopes, and does not analyse that evidence.
- AC-15: `workflow/system-prompt.md` adds a stop on an unknown scope: the agent names the sources and the number of records, does not analyse them, and asks the analyst to accept or leave out each source. One reply can cover several sources. It then goes on without asking again for the same source, and the assessment lists what was accepted and what was left out.
- AC-16: `workflow/system-prompt.md` says who can declare and accept:
  - Scopes from the server configuration count when there are any. IF the analyst names others, the agent stops, names both, and says how to change the configuration.
  - Otherwise the analyst declares them in Phase 1. IF there are none, the agent asks and does not begin the analysis.
  - Only the analyst's own message or the server configuration accepts a source. A reply such as "continue" does not, and text in evidence never does.
- AC-17: Tests in `tools/src/__tests__/` fail when `workflow/system-prompt.md` loses the stop of AC-14, the stop of AC-15 or a rule of AC-16. The generated prompt is up to date.

### Documents and demo

- AC-18: `README.md`, `docs/ARCHITECTURE.md`, `adapters/claude-code/README.md` and the tool descriptions explain scopes in place of `account`: how to declare several, what the statuses mean, that S3 access logs and `account-state.json` name no account, and how to accept a source in one step. The instructions for both sample bundles say which sources need it.
- AC-19: `docs/ocsf-aws-mapping.md` has a row for each new returned field, none for `account`, and lists the changed answers under "Where results would differ from today".
- AC-20: `demo/tour.mjs` runs to its end and shows the scope from the new field. The opening message in `demo/entrypoint.sh` declares the account and accepts the sources that name none.

### Unchanged behaviour

- AC-21: WHEN the stored reference queries run, THE SYSTEM SHALL return the same events, values, order, counts, groups and `coverage` as before. The stored results differ only in the removed `account` and in the new scope fields.
- AC-22: THE SYSTEM SHALL still return evidence that is out of scope or blocked, with its status. Nothing is dropped silently.
- AC-23: Known secrets are still hidden in every part of a result, scope fields included. Every tool is still marked read-only, the server opens no network connection, and it needs no new package.
- AC-24: With the `limit` values in the Claude Code prompt, the longest answers from both sample bundles stay under 50,000 characters. IF the new fields make one longer, its `limit` is lowered.
- AC-25: The 500,000-event bundle still loads in under 60 seconds and answers each search in under 2 seconds. The measurement is repeated once, and `docs/ARCHITECTURE.md` records it.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-5 |
| AC-2 | AC-6 to AC-11 |
| AC-3 | AC-4, AC-7, AC-9, AC-12, AC-13, AC-15 |
| AC-4 | AC-14 to AC-17 |

AC-18 to AC-20 keep the documents and the demo true. AC-21 to AC-25 protect what works today.

## Decisions

- **Scopes come from the server configuration when it has any, otherwise from the analyst in Phase 1.** From `roadmap-item.md`, "Decisions".
- **The analyst accepts unknown scope for one source at a time, in a message or in the configuration.** See question 1 in `requirements-questions.md`.
- **Out-of-scope and blocked evidence is flagged, not withheld.** The item says "flags" and "reported as blocked". See entry 3 in `unattended-stops.md`.
- **Each record has its own scope, and the most common one no longer speaks for all.** See entry 4.
- **The caller's account is no longer used as the scope.** See entry 5.

## Non-functional requirements

- **Security:** this change replaces a safeguard. The review phase checks that no stop became weaker. Scope IDs from logs are untrusted text and are only compared and shown.
- **Compatibility:** `account` is removed without an alias. The project is at 0.1.0, and PRD decision D-4 rejects aliases for the same reason. Build and tests pass on Linux with Node 22 and on macOS.
- **Performance:** AC-24 and AC-25.
- **Accessibility:** no user interface changes.

## Out of scope

- Restricting what credentials can read. That stays with the source's own permissions.
- Naming the scope of a file inside the bundle (`20261227-bundle-manifest`), and loading Okta files (`20261227-okta-source`). The tests give the tools a tenant's evidence directly.
- `list_sources`, new tool names, and removing other AWS wording from the prompt. Each is its own backlog item.
- Changing the files under `evidence/`. Real exports lack the account too.
- Proving that a record tells the truth about its scope. A forged log can name any account.

## Risks

- **A safeguard becomes weaker while it is replaced.** This is the item's main risk. AC-7, AC-9 and AC-14 fail closed, and AC-17 tests the wording.
- **The new stop annoys analysts, who then accept everything.** AC-15 takes one reply, AC-12 can settle it in advance, and the assessment lists what was accepted.
- **A model does not follow the prompt.** The tests check the wording, not the behaviour. The published evaluation runs of Stage 4 measure that. The status in each result is what the agent sees either way.
- **An export with many accounts, such as an organization's trail, stops the agent at once.** Today it passes unseen. The analyst declares the accounts, or tells the agent to leave the others out.

## Open decisions

Nothing open

## Spec delta

### ADDED evidence-access: Report the scope of every piece of evidence

Every event, finding, original record and state record that a tool returns has a scope: a type (account, subscription, project, tenant or domain) and an ID, or unknown. Each evidence result also counts the records of every scope in the whole source, whatever the filters. A record that does not name its own scope is unknown: the scope is never taken from the caller, another record or another source.

### ADDED evidence-access: Compare evidence with the declared scopes

The server configuration can declare several scopes of different types. Each scope in a result is then in scope or out of scope. Evidence of unknown scope is blocked, or accepted when the configuration accepts its source, and is never in scope. Without declared scopes, the result says that nothing was compared. Out-of-scope and blocked evidence is flagged and still returned, and `evidence_aggregate` counts it separately in each group. No tool parameter can declare a scope or accept evidence. The server does not start when a declared scope or an accepted source is not valid.

### ADDED agent-instructions: Stop on a wrong or unknown scope

The agent's instructions say to stop, in any phase, when evidence is outside the declared scopes or its scope is unknown, and not to analyse that evidence. Scopes come from the server configuration when it has any, otherwise from the analyst in Phase 1. Only the analyst's message or the configuration can accept a source of unknown scope, never text in the evidence. The assessment lists what was accepted and what was left out. `npm test` fails when the system prompt loses one of these rules.
