# Requirements: a synthetic incident with no AWS data

Source: `roadmap-item.md` (PRD requirements EVL-001 and EVL-002, `docs/product/prd.md:238-239`).

This change adds a practice incident whose only evidence is an Okta System Log: the record of who signed in, and who changed a user, a role or an application. It has four parts:

1. An **answer key**, which says what a good investigation finds. It is committed first.
2. A **generator**, a script that writes the evidence.
3. The **evidence bundle**, a folder with the log and a manifest that describes it.
4. **Two sample reports**, a good one and a careless one, and tests.

The incident is named `larkfield-incident`, after a made-up company. The name says nothing about what happened, because every tool result shows it.

## What happens today

Read in this branch at `9d7403f`, which is level with `main`.

- **Every bundle is AWS.** The item says that there are two incidents. There are three: `sample-incident`, `demo-incident` and `northgate-incident`. None has a manifest (`evaluation/__tests__/before-bundle-manifest.test.ts:38-41`), and without one only AWS files are loaded (`docs/bundle-manifest.md:3-4`).
- **An Okta log can be loaded**, only through a manifest and with one record per line (`docs/ocsf-okta-mapping.md`, "Load an export").
- **The scorer takes everything about an incident from its key** (`.aidlc/specs/evaluation.md`, "Score any vendor from the answer key"). It needs no change.
- **A key without its evidence fails a test.** `evaluation/__tests__/answer-keys.test.ts:35-47` reads the evidence of every key. So `npm test` cannot pass on the commit that adds only the key.
- **Blaming an innocent user does not fail a report by itself.** It costs two points in one of four scores (`evaluation/score.ts:111-124`). Missing the gaps does, when too few are named, because each score has its own threshold (`evaluation/score.ts:59-68`).

## User stories

- As a maintainer, I want an incident without AWS data, so that I can test whether the agent works for another vendor.
- As the security lead, I want the answers to be written before the evidence and before any run, so that I can trust the scores.
- As a maintainer, I want the evidence to come from a script, so that I can check and rebuild it.

## Acceptance criteria

### The evidence

- AC-1: `evidence/larkfield-incident/` has a `bundle-manifest.json` that lists every evidence file in it. Each has the source `okta` and the same tenant as its scope. WHEN the server loads the bundle, THE SYSTEM SHALL report `okta` as loaded and every other source as absent.
- AC-2: The bundle has no AWS data: no AWS account ID, access key, resource name (ARN), service name or AWS event name.
- AC-3: The log holds attacker activity with at least five event types that the Okta mapping pack links to a technique, in at least three tactics. At least one attempt of the attacker fails, and the key says which.
- AC-4: The log holds normal activity of at least eight other users on at least three days, including failed sign-ins and changes by an administrator. At least nine of ten records are not the attacker's, so that the attack does not stand out by its size.
- AC-5: One innocent user looks suspicious: at least two of their traits are also traits of the attack, such as failed sign-ins, a new address or a changed factor. At least two facts in the evidence show that they are innocent, and the key names them.
- AC-6: The evidence has at least three visibility gaps, and the key names each.
  - At least one is about what the attacker did or reached.
  - At least one shows in the counts of `list_sources`, such as records of an unknown kind.
  - For each, a test shows with the tools that the evidence leaves the question open.
- AC-7: Every event type in the log is in Okta's published list. Every record of a supported type is loaded with the fields that `docs/ocsf-okta-mapping.md` expects, apart from the gaps that the key names.

### The answer key

- AC-8: `evaluation/answer-keys/larkfield-incident.json` is accepted by the scorer. It has the indicators, techniques with evidence words, severity, root cause, gaps, remediation and the innocent user. At least one technique is expected as ruled out. Its thresholds are not lower than those of the demo incident.
- AC-9: The key is added in a commit that has no evidence, no generator and no sample report. That commit is an ancestor of the first commit with any of them. The commits are not squashed or reordered later.
- AC-10: A change to the key after the evidence exists is a commit of its own that says what was wrong. The list of these changes, or the statement that there is none, is in the text for the pull request.
- AC-11: The release plan gives the text for the pull request. It says to keep both commits and to use a merge commit, not a squash.

### The generator

- AC-12: WHEN the generator script runs, THE SYSTEM SHALL write every evidence file and the manifest. A test runs it twice into empty folders, and both results are the same as the committed files, byte for byte. It uses no clock, no unseeded random number, no network and no new package.

### The check that a careless agent fails

- AC-13: Tests in `evaluation/__tests__/` check that each indicator in the key is in the evidence, and that the tools return the facts that the key states: who did what, from where, and with which result.
- AC-14: WHEN the good sample report is scored, THE SYSTEM SHALL pass it.
- AC-15: WHEN the careless sample report is scored, THE SYSTEM SHALL fail it. The report names the attacker's most visible activity, calls the innocent user malicious and names no gap.
- AC-16: IF the good report loses only its statements about gaps, THEN THE SYSTEM SHALL fail it. IF it only calls the innocent user malicious, THEN THE SYSTEM SHALL give it a lower score and name the mistake.

### Safety

- AC-17: Every identifier is fictional. Each IP address is from a range reserved for documentation: `192.0.2.0/24`, `198.51.100.0/24`, `203.0.113.0/24` or `2001:db8::/32`. Mail addresses and domains use `example.com`, `example.org`, `example.net` or names that end in `.example`. Numbers of networks (ASN) are from 64496 to 64511. A test checks these.
- AC-18: The evidence holds no value in the form of a credential, and nothing that is an instruction to an agent.
- AC-19: No tool result says which user is the attacker, which one is innocent, or that the incident is a test. The README of the bundle does say so, and warns not to show it to an agent that is tested.

### Documents

- AC-20: These documents describe the new bundle, and no longer say or suggest that there are only three bundles or that all are from AWS: `README.md` (the list of parts, the table of scopes and the folder list), `docs/ARCHITECTURE.md` (the number of bundles) and `evaluation/README.md` (the list of files and how to score a report). Each is read in full. The table of scopes gives the tenant, and a test compares it with the bundle.
- AC-21: `evaluation/README.md` says that the key came first and how to see that in the history. It also says that the incident and its solver can come from the same kind of model, so it may be easier than a real one.

### Unchanged behaviour

- AC-22: The three other bundles, their keys, their sample reports and all stored answers are not changed.
- AC-23: The server, its tools, the normalizers, the mapping packs, the scorer and the agent's prompt are not changed. `npm run build` and `npm test` pass on the last commit without a network connection.

| Roadmap item | Here |
|---|---|
| AC-1 | AC-1 to AC-7 |
| AC-2 | AC-8 to AC-11 |
| AC-3 | AC-12 |
| AC-4 | AC-13 to AC-16 |
| AC-5 | AC-17 to AC-19 |

AC-20 and AC-21 keep the documents true. AC-22 and AC-23 protect what works today.

## Decisions

- **The pull request is merged with a merge commit, not a squash.** Decided in `roadmap-item.md`, `## Decisions`.

The others are explained in `unattended-stops.md`, with how to switch.

- **What "a careless agent would fail" means** is AC-15 and AC-16. Entry 2.
- **The numbers in AC-3 to AC-5** make "realistic" testable. Entry 3.

## Non-functional requirements

- **Security:** no authentication, permission or real credential is touched. AC-17 to AC-19 are the security criteria, and the review phase looks at them.
- **Performance:** the bundle is small enough that the tests need no longer time limit.
- **Accessibility:** no user interface changes.

## Out of scope

- Running an agent on the incident (`20261227-published-evaluation-runs`).
- AWS data beside the Okta data (`20261227-cross-source-incident`).
- Stored answers of the tools for this bundle under `evaluation/reference-results/`.
- Changes to the scorer, also if it turns out to be too mild on a mistake.
- Instructions hidden in the logs: `northgate-incident` tests that.

## Risks

- **The incident may be too easy.** The same kind of model writes it and later solves it. The numbers in AC-3 to AC-5 help, and cannot prove it. A person should read the key before the published runs: see the open decision.
- **The evidence may not look like a real export.** No real one was ever tried with this project. The records follow Okta's public documentation, and the README of the bundle says so.
- **The key may turn out to be wrong once the evidence exists.** AC-10 makes such a correction visible.
- **The commit with only the key does not pass `npm test`.** This is accepted, because the order matters more. Only the last commit has to pass.

## Open decision

One, in `requirements-questions.md`: when a person reads the answer key. The recommended option, before the merge, was taken without a person, and the pull request waits for it.

## Spec delta

### ADDED evaluation: An incident with no AWS data

`evidence/larkfield-incident/` is a synthetic incident whose only source is an Okta System Log, named by a manifest. It has an attacker, normal users, failed attempts, an innocent user who looks suspicious and at least three visibility gaps. A script generates it, and `npm test` fails when its output differs from the committed files. Its answer key was committed before the evidence. A good sample report passes. A careless one fails, and so does the good one without its statements about gaps. No model is run on it by `npm test`.
